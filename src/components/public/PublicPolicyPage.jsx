import React, { useState, useEffect } from 'react';
import { ShieldCheck, ArrowLeft, FileText, Layers, Building2, Mail, Phone, MapPin, ArrowRight } from 'lucide-react';
import { fetchPoliciesApi, getStoredPolicies } from '../../services/cmsService.js';
import { normalizePolicySlug } from '../../config/publicRoutes.js';

function findPolicyMatch(policiesList, requestedSlug) {
  if (!Array.isArray(policiesList) || policiesList.length === 0) return null;
  const activeOnly = policiesList.filter(p => p && p.isActive !== false);
  const pool = activeOnly.length > 0 ? activeOnly : policiesList;
  const raw = String(requestedSlug || '').trim().toLowerCase();
  const normalized = normalizePolicySlug(raw);

  // 1. Exact slug or id match
  let match = pool.find(
    p => String(p.slug || '').toLowerCase() === raw || String(p.id || '').toLowerCase() === raw
  );
  if (match) return match;

  // 2. Canonical slug alias match
  if (normalized === 'privacy-policy') {
    match = pool.find(p =>
      ['privacy-policy', 'privacy', 'policy-privacy'].includes(String(p.slug || p.id || '').toLowerCase()) ||
      String(p.id || '').toLowerCase() === 'policy-privacy'
    );
    if (match) return match;
  }

  if (normalized === 'cookies-policy') {
    match = pool.find(p =>
      ['cookies-policy', 'cookies'].includes(String(p.slug || '').toLowerCase()) ||
      ['cookies', 'cookies-policy'].includes(String(p.id || '').toLowerCase())
    );
    if (match) return match;
  }

  if (normalized === 'terms-and-conditions') {
    const candidates = ['terms-and-conditions', 'terms-conditions', 'terms', 'terms-of-service', 'policy-terms'];
    for (const candidate of candidates) {
      match = pool.find(
        p => String(p.slug || '').toLowerCase() === candidate || String(p.id || '').toLowerCase() === candidate
      );
      if (match) return match;
    }
  }

  return null;
}

function getCanonicalHrefForPolicy(pol) {
  const norm = normalizePolicySlug(pol?.slug || pol?.id);
  if (norm === 'privacy-policy') return '/privacy-policy';
  if (norm === 'cookies-policy') return '/cookies-policy';
  if (norm === 'terms-and-conditions') return '/terms-and-conditions';
  return pol?.slug ? `/${pol.slug}` : '/policies';
}

export const PublicPolicyPage = ({
  slug,
  policies: externalPolicies,
  branding,
  embedded = false,
  onNavigateHome,
  onNavigatePolicy,
  onNavigateContact,
  onNavigatePoliciesHub
}) => {
  const [policies, setPolicies] = useState(() =>
    Array.isArray(externalPolicies) && externalPolicies.length > 0 ? externalPolicies : getStoredPolicies()
  );
  const [loading, setLoading] = useState(() => !(Array.isArray(externalPolicies) && externalPolicies.length > 0));

  useEffect(() => {
    if (Array.isArray(externalPolicies) && externalPolicies.length > 0) {
      setPolicies(externalPolicies);
      setLoading(false);
    }
  }, [externalPolicies]);

  useEffect(() => {
    let mounted = true;
    fetchPoliciesApi()
      .then((data) => {
        if (mounted && Array.isArray(data) && data.length > 0) {
          setPolicies(data);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const handlePoliciesUpdated = (e) => {
      if (Array.isArray(e.detail) && e.detail.length > 0) {
        setPolicies(e.detail);
      } else {
        setPolicies(getStoredPolicies());
      }
    };
    window.addEventListener('campaign_os_policies_updated', handlePoliciesUpdated);
    return () => {
      mounted = false;
      window.removeEventListener('campaign_os_policies_updated', handlePoliciesUpdated);
    };
  }, [slug]);

  const currentPolicy = findPolicyMatch(policies, slug);
  const officerEmail = currentPolicy?.officerInfo?.email || branding?.email || 'privacy@aielection.in';
  const officerPhone = currentPolicy?.officerInfo?.phone || branding?.phone || '+91 (800) 246-8800';
  const officerAddress = currentPolicy?.officerInfo?.address || branding?.address || '12th Floor, Express Towers, Nariman Point, Mumbai - 400021, India';
  const officerName = currentPolicy?.officerInfo?.dpoName || currentPolicy?.officerInfo?.name || 'Chief Privacy & Compliance Officer';

  const legalLinks = [
    { slug: 'privacy-policy', href: '/privacy-policy', label: 'Privacy Policy', icon: ShieldCheck },
    { slug: 'cookies-policy', href: '/cookies-policy', label: 'Cookies Policy', icon: Layers },
    { slug: 'terms-and-conditions', href: '/terms-and-conditions', label: 'Terms & Conditions', icon: FileText }
  ];

  const handleLinkClick = (e, targetSlug, href) => {
    if (onNavigatePolicy) {
      e.preventDefault();
      onNavigatePolicy(targetSlug, href);
    }
  };

  const handleHomeClick = (e) => {
    if (onNavigateHome) {
      e.preventDefault();
      onNavigateHome();
    }
  };

  const handlePoliciesHubClick = (e) => {
    if (onNavigatePoliciesHub) {
      e.preventDefault();
      onNavigatePoliciesHub();
    }
  };

  const handleContactClick = (e) => {
    if (onNavigateContact) {
      e.preventDefault();
      onNavigateContact();
    }
  };

  const innerContent = (
    <div className="py-10 sm:py-14 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 space-y-6 animate-in fade-in duration-300">
      {/* Breadcrumb & Quick Policy Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <a
            href="/"
            onClick={handleHomeClick}
            className="inline-flex items-center space-x-1.5 text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </a>
          <a
            href="/policies"
            onClick={handlePoliciesHubClick}
            className="inline-flex items-center space-x-1.5 text-slate-700 hover:text-blue-700 bg-white border border-slate-200 hover:border-blue-300 px-3.5 py-2 rounded-xl transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            <span>All Policies</span>
          </a>
        </div>

        <nav aria-label="Legal Policy Navigation" className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
          {legalLinks.map((item) => {
            const Icon = item.icon;
            const isActive = normalizePolicySlug(slug) === item.slug;
            return (
              <a
                key={item.slug}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.slug, item.href)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl border transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:text-blue-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-16 text-center space-y-3 shadow-xs">
          <div className="w-9 h-9 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-600">Loading official policy document...</p>
        </div>
      ) : !currentPolicy ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 text-center space-y-4 shadow-sm">
          <FileText className="w-12 h-12 text-amber-500 mx-auto" />
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Policy Document Not Found</h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
            The requested legal document or policy slug ("{slug}") could not be located or is currently unpublished.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <a
              href="/policies"
              onClick={handlePoliciesHubClick}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-colors"
            >
              View Policies Hub
            </a>
            <a
              href="/"
              onClick={handleHomeClick}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-colors"
            >
              Return to Landing Page
            </a>
          </div>
        </div>
      ) : (
        <article className="bg-white border border-slate-200 rounded-3xl shadow-xl overflow-hidden">
          {/* Policy Header */}
          <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-6 sm:p-10 space-y-4 border-b border-slate-800">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/30 uppercase tracking-wider">
                {currentPolicy.badge || 'Official Legal Document'}
              </span>
              <span className="text-xs text-slate-300 font-semibold">
                Last Updated: {currentPolicy.lastUpdated || 'August 2026'} • DPDP Act 2023 &amp; ECI Compliant
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              {currentPolicy.title}
            </h1>

            {currentPolicy.subtitle && (
              <p className="text-sm sm:text-base text-blue-100/90 font-medium leading-relaxed max-w-3xl">
                {currentPolicy.subtitle}
              </p>
            )}
          </div>

          {/* Policy Sections */}
          <div className="p-6 sm:p-10 space-y-6 text-slate-700 text-sm sm:text-base leading-relaxed">
            {Array.isArray(currentPolicy.sections) && currentPolicy.sections.length > 0 ? (
              currentPolicy.sections.map((sec, idx) => {
                const secHeading = sec.heading || sec.title || `Section ${idx + 1}`;
                const secBody = sec.body || sec.content || '';
                return (
                  <section
                    key={sec.id || idx}
                    className="space-y-2.5 bg-slate-50/90 p-5 sm:p-6 rounded-2xl border border-slate-200/80"
                  >
                    <h2 className="font-extrabold text-slate-900 text-base sm:text-lg flex items-start space-x-2">
                      <span className="text-blue-600 font-black">§</span>
                      <span>{secHeading}</span>
                    </h2>
                    {secBody && (
                      <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed pl-4 border-l-2 border-blue-600">
                        {secBody}
                      </p>
                    )}
                  </section>
                );
              })
            ) : (
              <div className="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 p-6 rounded-2xl border border-slate-200">
                {currentPolicy.content || 'Official statutory policy guidelines published via Voterise CMS.'}
              </div>
            )}

            {/* Officer & Contact Box */}
            <section className="p-6 bg-blue-50/60 border border-blue-200/80 rounded-2xl text-xs sm:text-sm space-y-3 text-slate-700">
              <div className="flex items-center space-x-2 text-blue-800 font-extrabold">
                <Building2 className="w-4 h-4 shrink-0" />
                <h2>Official Data Privacy Officer &amp; Compliance Desk ({officerName})</h2>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm">
                <span className="inline-flex items-center space-x-1.5">
                  <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <a href={`mailto:${officerEmail}`} className="text-blue-700 hover:underline font-bold">
                    {officerEmail}
                  </a>
                </span>
                <span className="inline-flex items-center space-x-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <a href={`tel:${officerPhone}`} className="text-slate-900 font-bold hover:text-blue-700">
                    {officerPhone}
                  </a>
                </span>
              </div>
              <p className="text-slate-600 text-xs flex items-start space-x-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                <span>Headquarters: {officerAddress}</span>
              </p>
            </section>

            {/* Footer Cross-Links */}
            <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200">
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-600">
                {policies
                  .filter(p => p && p.isActive !== false && p.id !== currentPolicy.id)
                  .map((otherPol) => {
                    const href = getCanonicalHrefForPolicy(otherPol);
                    return (
                      <a
                        key={otherPol.id}
                        href={href}
                        onClick={(e) => handleLinkClick(e, otherPol.slug || otherPol.id, href)}
                        className="text-blue-600 hover:text-blue-800 hover:underline inline-flex items-center space-x-1"
                      >
                        <span>{otherPol.title}</span>
                        <ArrowRight className="w-3 h-3" />
                      </a>
                    );
                  })}
              </div>
              <a
                href="/contact"
                onClick={handleContactClick}
                className="inline-flex items-center justify-center space-x-1.5 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-colors shrink-0"
              >
                <span>Contact Compliance Team</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </article>
      )}
    </div>
  );

  if (embedded) {
    return innerContent;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 px-4 sm:px-8 py-4 flex items-center justify-between">
        <a
          href="/"
          onClick={handleHomeClick}
          className="flex items-center space-x-2 text-blue-600 hover:text-blue-700 font-bold text-xs sm:text-sm transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </a>
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-5 h-5 text-blue-600" />
          <span className="font-black text-sm sm:text-base text-slate-900">
            {branding?.brandName || 'Voterise'} — AI Election Campaign OS
          </span>
        </div>
      </header>
      <main className="flex-1">{innerContent}</main>
    </div>
  );
};
