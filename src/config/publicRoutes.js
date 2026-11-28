/**
 * Canonical Public CMS Routes & SEO Configuration for Voterise (https://voterise.in)
 * Single source of truth for client-side route resolution, public view detection,
 * canonical path construction, and permission isolation.
 */

export const CANONICAL_BASE_URL = 'https://voterise.in';

export const PUBLIC_WEBSITE_VIEWS = new Set([
  'public-landing',
  'public-about',
  'public-services',
  'public-service-detail',
  'public-blogs',
  'public-blog-detail',
  'public-contact',
  'public-policies',
  'public-faq',
  'privacy-policy',
  'cookies-policy',
  'terms-and-conditions',
  'public-readiness',
  'public-planner',
  'public-case-studies',
  'public-citizen',
  'public-election-calendar',
  'public-pricing'
]);

export const PUBLIC_VIEW_TO_TAB = {
  'public-landing': 'home',
  'public-about': 'about',
  'public-services': 'services',
  'public-service-detail': 'service-detail',
  'public-blogs': 'blog',
  'public-blog-detail': 'blog-detail',
  'public-contact': 'contact',
  'public-policies': 'policies',
  'public-faq': 'faq',
  'privacy-policy': 'privacy-policy',
  'cookies-policy': 'cookies-policy',
  'terms-and-conditions': 'terms-and-conditions',
  'public-readiness': 'readiness',
  'public-planner': 'planner',
  'public-case-studies': 'case-studies',
  'public-citizen': 'citizen',
  'public-election-calendar': 'election-calendar',
  'public-pricing': 'pricing'
};

export const PUBLIC_TAB_TO_VIEW = {
  home: 'public-landing',
  about: 'public-about',
  services: 'public-services',
  'service-detail': 'public-service-detail',
  blog: 'public-blogs',
  blogs: 'public-blogs',
  'blog-detail': 'public-blog-detail',
  contact: 'public-contact',
  contacts: 'public-contact',
  policies: 'public-policies',
  faq: 'public-faq',
  faqs: 'public-faq',
  'privacy-policy': 'privacy-policy',
  privacy: 'privacy-policy',
  'cookies-policy': 'cookies-policy',
  cookies: 'cookies-policy',
  'terms-and-conditions': 'terms-and-conditions',
  'terms-conditions': 'terms-and-conditions',
  'terms-of-service': 'terms-and-conditions',
  terms: 'terms-and-conditions',
  readiness: 'public-readiness',
  planner: 'public-planner',
  'case-studies': 'public-case-studies',
  citizen: 'public-citizen',
  'election-calendar': 'public-election-calendar',
  calendar: 'public-election-calendar',
  pricing: 'public-pricing'
};

export function isPublicWebsiteView(viewId) {
  return Boolean(viewId && PUBLIC_WEBSITE_VIEWS.has(viewId));
}

export function normalizePublicPath(pathname) {
  if (!pathname || typeof pathname !== 'string') return '';
  return pathname.split('?')[0].split('#')[0].replace(/^\/+|\/+$/g, '').toLowerCase();
}

export function normalizePolicySlug(slugOrId) {
  const val = String(slugOrId || '').trim().toLowerCase();
  if (!val) return null;
  if (val === 'privacy' || val === 'privacy-policy' || val === 'policy-privacy') return 'privacy-policy';
  if (val === 'cookies' || val === 'cookies-policy') return 'cookies-policy';
  if (
    val === 'terms' ||
    val === 'terms-conditions' ||
    val === 'terms-and-conditions' ||
    val === 'terms-of-service' ||
    val === 'policy-terms'
  ) {
    return 'terms-and-conditions';
  }
  return val;
}

/**
 * Resolves a browser URL pathname to a public website route descriptor, or null if not a public route.
 */
export function resolvePublicRouteFromPath(pathname, customAboutSlug = 'about') {
  const path = normalizePublicPath(pathname);
  const cleanAboutSlug = String(customAboutSlug || 'about').replace(/^\/+|\/+$/g, '').toLowerCase();

  if (!path || path === 'home') {
    return { view: 'public-landing', tab: 'home', slug: null, canonicalPath: '/' };
  }
  if (path === 'about' || (cleanAboutSlug && path === cleanAboutSlug)) {
    return {
      view: 'public-about',
      tab: 'about',
      slug: null,
      canonicalPath: `/${cleanAboutSlug || 'about'}`
    };
  }
  if (path === 'services') {
    return { view: 'public-services', tab: 'services', slug: null, canonicalPath: '/services' };
  }
  if (path.startsWith('services/')) {
    const slug = path.slice('services/'.length).trim();
    if (slug) {
      return {
        view: 'public-service-detail',
        tab: 'service-detail',
        slug,
        canonicalPath: `/services/${slug}`
      };
    }
    return { view: 'public-services', tab: 'services', slug: null, canonicalPath: '/services' };
  }
  if (path === 'blogs') {
    return { view: 'public-blogs', tab: 'blog', slug: null, canonicalPath: '/blogs' };
  }
  if (path.startsWith('blogs/')) {
    const slug = path.slice('blogs/'.length).trim();
    if (slug) {
      return {
        view: 'public-blog-detail',
        tab: 'blog-detail',
        slug,
        canonicalPath: `/blogs/${slug}`
      };
    }
    return { view: 'public-blogs', tab: 'blog', slug: null, canonicalPath: '/blogs' };
  }
  if (path === 'contact' || path === 'contacts') {
    return { view: 'public-contact', tab: 'contact', slug: null, canonicalPath: '/contacts' };
  }
  if (path === 'privacy-policy' || path === 'privacy') {
    return {
      view: 'privacy-policy',
      tab: 'privacy-policy',
      slug: 'privacy-policy',
      canonicalPath: '/privacy-policy'
    };
  }
  if (path === 'cookies-policy' || path === 'cookies') {
    return {
      view: 'cookies-policy',
      tab: 'cookies-policy',
      slug: 'cookies-policy',
      canonicalPath: '/cookies-policy'
    };
  }
  if (
    path === 'terms-and-conditions' ||
    path === 'terms-conditions' ||
    path === 'terms' ||
    path === 'terms-of-service'
  ) {
    return {
      view: 'terms-and-conditions',
      tab: 'terms-and-conditions',
      slug: 'terms-and-conditions',
      canonicalPath: '/terms-and-conditions'
    };
  }
  if (path === 'policies') {
    return { view: 'public-policies', tab: 'policies', slug: null, canonicalPath: '/policies' };
  }
  if (path === 'faq' || path === 'faqs') {
    return { view: 'public-faq', tab: 'faq', slug: null, canonicalPath: '/faq' };
  }
  if (path === 'readiness-calculator') {
    return { view: 'public-readiness', tab: 'readiness', slug: null, canonicalPath: '/readiness-calculator' };
  }
  if (path === 'ai-planner') {
    return { view: 'public-planner', tab: 'planner', slug: null, canonicalPath: '/ai-planner' };
  }
  if (path === 'success-stories') {
    return { view: 'public-case-studies', tab: 'case-studies', slug: null, canonicalPath: '/success-stories' };
  }
  if (path === 'citizen-portal') {
    return { view: 'public-citizen', tab: 'citizen', slug: null, canonicalPath: '/citizen-portal' };
  }
  if (path === 'election-calendar') {
    return { view: 'public-election-calendar', tab: 'election-calendar', slug: null, canonicalPath: '/election-calendar' };
  }
  if (path === 'pricing') {
    return { view: 'public-pricing', tab: 'pricing', slug: null, canonicalPath: '/pricing' };
  }

  return null;
}

export function getPathForPublicTab(tab, slug = null, customAboutSlug = 'about') {
  const cleanAboutSlug = String(customAboutSlug || 'about').replace(/^\/+|\/+$/g, '').toLowerCase() || 'about';
  switch (tab) {
    case 'home':
      return '/';
    case 'about':
      return `/${cleanAboutSlug}`;
    case 'services':
      return '/services';
    case 'service-detail':
      return slug ? `/services/${slug}` : '/services';
    case 'blog':
    case 'blogs':
      return '/blogs';
    case 'blog-detail':
      return slug ? `/blogs/${slug}` : '/blogs';
    case 'contact':
    case 'contacts':
      return '/contacts';
    case 'privacy-policy':
    case 'privacy':
      return '/privacy-policy';
    case 'cookies-policy':
    case 'cookies':
      return '/cookies-policy';
    case 'terms-and-conditions':
    case 'terms-conditions':
    case 'terms-of-service':
    case 'terms':
      return '/terms-and-conditions';
    case 'policies':
      return '/policies';
    case 'faq':
    case 'faqs':
      return '/faq';
    case 'readiness':
      return '/readiness-calculator';
    case 'planner':
      return '/ai-planner';
    case 'case-studies':
      return '/success-stories';
    case 'citizen':
      return '/citizen-portal';
    case 'election-calendar':
    case 'calendar':
      return '/election-calendar';
    case 'pricing':
      return '/pricing';
    default:
      return '/';
  }
}

export function getPathForPublicView(viewId, currentPathname = '/', customAboutSlug = 'about') {
  if (viewId === 'public-service-detail') {
    const norm = normalizePublicPath(currentPathname);
    if (norm.startsWith('services/') && norm.length > 'services/'.length) {
      return `/${norm}`;
    }
    return '/services';
  }
  if (viewId === 'public-blog-detail') {
    const norm = normalizePublicPath(currentPathname);
    if (norm.startsWith('blogs/') && norm.length > 'blogs/'.length) {
      return `/${norm}`;
    }
    return '/blogs';
  }
  const tab = PUBLIC_VIEW_TO_TAB[viewId];
  if (tab) {
    return getPathForPublicTab(tab, null, customAboutSlug);
  }
  return '/';
}
