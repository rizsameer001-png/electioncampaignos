/**
 * Production XML Sitemap, Robots.txt & Dynamic Canonical SEO Service for Voterise
 * Domain: https://voterise.in (Apex Canonical Domain)
 * Standard: Sitemaps XML Protocol 0.9 (https://www.sitemaps.org/schemas/sitemap/0.9)
 */

export const CANONICAL_BASE_URL = 'https://voterise.in';

/**
 * Escape XML special characters to maintain strict XML validity.
 */
export function escapeXml(unsafeStr) {
  if (!unsafeStr) return '';
  return String(unsafeStr)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Escape HTML attribute special characters to prevent injection.
 */
export function escapeHtmlAttr(unsafeStr) {
  if (!unsafeStr) return '';
  return String(unsafeStr)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Format a Date object or ISO timestamp to YYYY-MM-DD
 */
export function formatDate(dateInput) {
  try {
    const d = dateInput ? new Date(dateInput) : new Date();
    if (isNaN(d.getTime())) return new Date().toISOString().split('T')[0];
    return d.toISOString().split('T')[0];
  } catch (_) {
    return new Date().toISOString().split('T')[0];
  }
}

/**
 * Static metadata registry for primary public pages.
 */
const STATIC_PUBLIC_ROUTES = {
  '/': {
    title: 'Voterise – AI Election Campaign OS',
    description: 'Comprehensive AI Election Campaign Operating System with Universal Electoral Data Hub, statutory party candidate lifecycle, field telemetry analytics, and booth intelligence.',
    changefreq: 'daily',
    priority: '1.0',
    cmsKey: 'home'
  },
  '/about': {
    title: 'About Us – Voterise | AI Election Campaign OS',
    description: 'Learn about Voterise, the AI Election Campaign OS empowering democratic candidates with real-time ground telemetry, predictive voter modeling, and grassroots mobilization.',
    changefreq: 'monthly',
    priority: '0.8',
    cmsKey: 'about'
  },
  '/services': {
    title: 'Political & Election Campaign Services – Voterise | AI Campaign OS',
    description: 'Explore our professional campaign services including booth-level micro-targeting, AI speech synthesis, booth war rooms, and real-time voter analytics.',
    changefreq: 'weekly',
    priority: '0.9',
    cmsKey: 'services'
  },
  '/blogs': {
    title: 'Electoral Intelligence & Strategy Blog – Voterise | AI Campaign OS',
    description: 'Expert analysis on booth management, micro-targeting, ECI rules, and modern election technology.',
    changefreq: 'daily',
    priority: '0.9',
    cmsKey: 'blog'
  },
  '/contact': {
    title: 'Contact War Room HQ – Voterise | AI Election Campaign OS',
    description: 'Connect with Voterise political technology strategists for constituency election planning, booth analytics, and war room deployment.',
    changefreq: 'monthly',
    priority: '0.7',
    cmsKey: 'contact'
  },
  '/privacy-policy': {
    title: 'Privacy Policy – Voterise | AI Election Campaign OS',
    description: 'Official statutory data privacy and DPDP Act 2023 compliance policy for Voterise Election Campaign OS.',
    changefreq: 'monthly',
    priority: '0.5',
    policySlug: 'privacy-policy'
  },
  '/cookies-policy': {
    title: 'Cookies Policy – Voterise | AI Election Campaign OS',
    description: 'Official cookies policy and session governance disclosure for Voterise Election Campaign OS.',
    changefreq: 'monthly',
    priority: '0.4',
    policySlug: 'cookies-policy'
  },
  '/terms-and-conditions': {
    title: 'Terms & Conditions – Voterise | AI Election Campaign OS',
    description: 'Official statutory terms and conditions for accessing and utilizing the Voterise platform.',
    changefreq: 'monthly',
    priority: '0.5',
    policySlug: 'terms-conditions'
  },
  '/policies': {
    title: 'Policies & Statutory Compliance – Voterise | AI Election Campaign OS',
    description: 'Comprehensive data governance protocols, DPDP Act 2023 adherence, and ECI Model Code of Conduct standards.',
    changefreq: 'monthly',
    priority: '0.5'
  },
  '/faq': {
    title: 'Frequently Asked Questions – Voterise | AI Election Campaign OS',
    description: 'Clear answers regarding platform capabilities, onboarding procedures, booth intelligence, and voter data security.',
    changefreq: 'monthly',
    priority: '0.6'
  }
};

const ROUTE_CANONICAL_ALIASES = {
  '/home': '/',
  '/contacts': '/contact',
  '/terms-conditions': '/terms-and-conditions',
  '/terms-of-service': '/terms-and-conditions',
  '/terms': '/terms-and-conditions',
  '/privacy': '/privacy-policy',
  '/cookies': '/cookies-policy',
  '/faqs': '/faq'
};

/**
 * Normalize an incoming pathname:
 * - Strips query strings and hash fragments
 * - Strips trailing slashes (except root '/')
 * - Lowercases path for consistent lookup
 */
export function normalizePathname(pathname) {
  if (!pathname || typeof pathname !== 'string') return '/';
  const clean = pathname.split('?')[0].split('#')[0].trim();
  if (!clean || clean === '/') return '/';
  return clean.replace(/\/+$/, '').toLowerCase();
}

/**
 * Resolves full route SEO parameters against static declarations and PostgreSQL database.
 * Returns { isIndexable, canonicalUrl, title, description, imageUrl, ogType }.
 */
export async function resolveRouteSeo(rawPathname, pool) {
  const rawNormPath = normalizePathname(rawPathname);
  const normPath = ROUTE_CANONICAL_ALIASES[rawNormPath] || rawNormPath;

  // 1. Check verified static public routes (enriched from PostgreSQL CMS when available)
  if (STATIC_PUBLIC_ROUTES[normPath]) {
    const meta = STATIC_PUBLIC_ROUTES[normPath];
    let title = meta.title;
    let description = meta.description;

    if (pool) {
      try {
        if (meta.cmsKey) {
          const pageRes = await pool.query(
            'SELECT meta_title, meta_description FROM cms_public_pages_config WHERE key = $1 AND status = $2 LIMIT 1;',
            [meta.cmsKey, 'active']
          );
          if (pageRes.rows && pageRes.rows.length > 0) {
            const row = pageRes.rows[0];
            if (row.meta_title && row.meta_title.trim()) {
              title = row.meta_title.includes('Voterise') ? row.meta_title.trim() : `${row.meta_title.trim()} – Voterise`;
            }
            if (row.meta_description && row.meta_description.trim()) {
              description = row.meta_description.trim();
            }
          }
        } else if (meta.policySlug) {
          const altSlug = normPath === '/terms-and-conditions' ? 'terms-of-service' : meta.policySlug;
          const polRes = await pool.query(
            'SELECT title, subtitle FROM cms_policy_pages WHERE (slug = $1 OR slug = $2 OR slug = $3) AND is_active = true ORDER BY CASE WHEN slug = $1 THEN 0 WHEN slug = $2 THEN 1 ELSE 2 END, updated_at DESC LIMIT 1;',
            [meta.policySlug, normPath.slice(1), altSlug]
          );
          if (polRes.rows && polRes.rows.length > 0) {
            const row = polRes.rows[0];
            if (row.title && row.title.trim()) {
              title = `${row.title.trim()} – Voterise | AI Election Campaign OS`;
            }
            if (row.subtitle && row.subtitle.trim()) {
              description = row.subtitle.trim();
            }
          }
        }
      } catch (err) {
        console.warn('[SEO Resolver] CMS metadata lookup notice:', err.message);
      }
    }

    return {
      isIndexable: true,
      canonicalUrl: normPath === '/' ? `${CANONICAL_BASE_URL}/` : `${CANONICAL_BASE_URL}${normPath}`,
      title,
      description,
      ogType: 'website'
    };
  }

  // 2. Check dynamic published CMS Services (/services/:slug)
  if (normPath.startsWith('/services/')) {
    const slug = normPath.slice('/services/'.length).trim();
    if (slug) {
      try {
        if (pool) {
          const res = await pool.query(
            'SELECT id, title, slug, description, image_url FROM cms_services WHERE slug = $1 AND is_published = true LIMIT 1;',
            [slug]
          );
          if (res.rows && res.rows.length > 0) {
            const srv = res.rows[0];
            return {
              isIndexable: true,
              canonicalUrl: `${CANONICAL_BASE_URL}/services/${srv.slug.trim()}`,
              title: `${srv.title} – Election Campaign Service | Voterise`,
              description: srv.description || 'Specialized election campaign intelligence service.',
              imageUrl: srv.image_url || '',
              ogType: 'website'
            };
          }
        }
      } catch (err) {
        console.warn('[SEO Resolver] Service lookup notice:', err.message);
      }
    }
    // Unpublished, non-existent, or invalid slug
    return {
      isIndexable: false,
      canonicalUrl: null
    };
  }

  // 3. Check dynamic published CMS Blogs (/blogs/:slug)
  if (normPath.startsWith('/blogs/')) {
    const slug = normPath.slice('/blogs/'.length).trim();
    if (slug) {
      try {
        if (pool) {
          const res = await pool.query(
            'SELECT id, title, slug, excerpt, content, seo_title, seo_description, image_url FROM cms_blogs WHERE slug = $1 AND is_published = true LIMIT 1;',
            [slug]
          );
          if (res.rows && res.rows.length > 0) {
            const blog = res.rows[0];
            return {
              isIndexable: true,
              canonicalUrl: `${CANONICAL_BASE_URL}/blogs/${blog.slug.trim()}`,
              title: `${blog.seo_title || blog.title} – Voterise`,
              description: blog.seo_description || blog.excerpt || 'Electoral analysis and strategic campaign insights.',
              imageUrl: blog.image_url || '',
              ogType: 'article'
            };
          }
        }
      } catch (err) {
        console.warn('[SEO Resolver] Blog lookup notice:', err.message);
      }
    }
    // Unpublished, non-existent, or invalid slug
    return {
      isIndexable: false,
      canonicalUrl: null
    };
  }

  // 4. Private workspaces, dashboard views, auth routes, and arbitrary non-public paths
  return {
    isIndexable: false,
    canonicalUrl: null
  };
}

/**
 * Dynamically injects route-aware canonical tags, OpenGraph URLs, titles, descriptions,
 * Twitter cards, or noindex meta tags into the raw HTML response.
 *
 * @param {string} htmlTemplate - Raw or Vite-transformed index.html
 * @param {string} pathname - Request URL pathname
 * @param {import('pg').Pool} pool - Active PostgreSQL connection pool
 * @returns {Promise<string>} Injected HTML ready for HTTP delivery
 */
export async function injectSeoMetadata(htmlTemplate, pathname, pool) {
  const seo = await resolveRouteSeo(pathname, pool);
  let html = htmlTemplate;

  // 1. Remove existing canonical link, og:url, og:type, og:image, and robots meta
  html = html.replace(/<link[^>]*rel=["']canonical["'][^>]*>\s*/gi, '');
  html = html.replace(/<meta[^>]*property=["']og:url["'][^>]*>\s*/gi, '');
  html = html.replace(/<meta[^>]*property=["']og:type["'][^>]*>\s*/gi, '');
  html = html.replace(/<meta[^>]*property=["']og:image["'][^>]*>\s*/gi, '');
  html = html.replace(/<meta[^>]*name=["']robots["'][^>]*>\s*/gi, '');

  if (seo.isIndexable && seo.canonicalUrl) {
    const escapedCanonical = escapeHtmlAttr(seo.canonicalUrl);
    const ogType = escapeHtmlAttr(seo.ogType || 'website');
    let injectedTags = `    <meta property="og:type" content="${ogType}" />\n    <meta property="og:url" content="${escapedCanonical}" />\n    <link rel="canonical" href="${escapedCanonical}" />\n`;
    if (seo.imageUrl) {
      const escapedImage = escapeHtmlAttr(seo.imageUrl);
      injectedTags += `    <meta property="og:image" content="${escapedImage}" />\n    <meta name="twitter:image" content="${escapedImage}" />\n`;
    }

    if (html.includes('</head>')) {
      html = html.replace('</head>', `${injectedTags}  </head>`);
    } else {
      html = injectedTags + html;
    }

    if (seo.title) {
      const escapedTitle = escapeHtmlAttr(seo.title);
      html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapedTitle}</title>`);
      html = html.replace(/<meta[^>]*property=["']og:title["'][^>]*content=["'][^"']*["'][^>]*>/i, `<meta property="og:title" content="${escapedTitle}" />`);
      html = html.replace(/<meta[^>]*name=["']twitter:title["'][^>]*content=["'][^"']*["'][^>]*>/i, `<meta name="twitter:title" content="${escapedTitle}" />`);
    }

    if (seo.description) {
      const escapedDesc = escapeHtmlAttr(seo.description);
      html = html.replace(/<meta[^>]*name=["']description["'][^>]*content=["'][^"']*["'][^>]*>/i, `<meta name="description" content="${escapedDesc}" />`);
      html = html.replace(/<meta[^>]*property=["']og:description["'][^>]*content=["'][^"']*["'][^>]*>/i, `<meta property="og:description" content="${escapedDesc}" />`);
      html = html.replace(/<meta[^>]*name=["']twitter:description["'][^>]*content=["'][^"']*["'][^>]*>/i, `<meta name="twitter:description" content="${escapedDesc}" />`);
    }
  } else {
    // Non-indexable: private dashboard, administrative console, auth gate, or unknown route
    const noindexTag = `    <meta name="robots" content="noindex, nofollow" />\n`;
    if (html.includes('</head>')) {
      html = html.replace('</head>', `${noindexTag}  </head>`);
    } else {
      html = noindexTag + html;
    }
  }

  return html;
}

/**
 * Generates the complete, dynamic sitemap.xml content.
 * Queries PostgreSQL for live published blogs and services with fallback to CMS defaults.
 *
 * @param {import('pg').Pool} pool
 * @returns {Promise<string>} Valid XML string conforming to Sitemaps XML Protocol 0.9
 */
export async function generateSitemapXml(pool) {
  const today = new Date().toISOString().split('T')[0];
  const urlEntries = [];

  // Helper to add URL while preventing duplicates
  const seenUrls = new Set();
  const addUrl = (loc, lastmod, changefreq = 'weekly', priority = '0.8') => {
    const cleanLoc = loc.replace(/\/+$/, '') || CANONICAL_BASE_URL;
    const finalLoc = cleanLoc === CANONICAL_BASE_URL ? `${CANONICAL_BASE_URL}/` : cleanLoc;
    if (seenUrls.has(finalLoc)) return;
    seenUrls.add(finalLoc);
    urlEntries.push({
      loc: finalLoc,
      lastmod: formatDate(lastmod),
      changefreq,
      priority
    });
  };

  // 1. Core Primary Public Marketing & Landing Pages
  addUrl(`${CANONICAL_BASE_URL}/`, today, 'daily', '1.0');
  addUrl(`${CANONICAL_BASE_URL}/about`, today, 'monthly', '0.8');
  addUrl(`${CANONICAL_BASE_URL}/services`, today, 'weekly', '0.9');
  addUrl(`${CANONICAL_BASE_URL}/blogs`, today, 'daily', '0.9');
  addUrl(`${CANONICAL_BASE_URL}/contact`, today, 'monthly', '0.7');

  // 2. Public Statutory Legal, Compliance & Policy Pages
  addUrl(`${CANONICAL_BASE_URL}/privacy-policy`, '2026-08-01', 'monthly', '0.5');
  addUrl(`${CANONICAL_BASE_URL}/cookies-policy`, '2026-08-01', 'monthly', '0.4');
  addUrl(`${CANONICAL_BASE_URL}/terms-and-conditions`, '2026-08-01', 'monthly', '0.5');

  // 3. Dynamically Fetch Published Blogs from PostgreSQL
  try {
    if (pool) {
      const blogsRes = await pool.query(
        'SELECT slug, updated_at, created_at FROM cms_blogs WHERE is_published = true ORDER BY created_at DESC;'
      );
      if (blogsRes.rows && blogsRes.rows.length > 0) {
        for (const blog of blogsRes.rows) {
          if (blog.slug && typeof blog.slug === 'string' && blog.slug.trim()) {
            const lastmod = blog.updated_at || blog.created_at || today;
            addUrl(`${CANONICAL_BASE_URL}/blogs/${blog.slug.trim()}`, lastmod, 'monthly', '0.7');
          }
        }
      }
    }
  } catch (err) {
    console.warn('[Sitemap Generator] Notice reading blogs from PostgreSQL:', err.message);
  }

  // 4. Dynamically Fetch Published Services from PostgreSQL
  try {
    if (pool) {
      const servicesRes = await pool.query(
        'SELECT slug, updated_at, created_at FROM cms_services WHERE is_published = true ORDER BY display_order ASC;'
      );
      if (servicesRes.rows && servicesRes.rows.length > 0) {
        for (const srv of servicesRes.rows) {
          if (srv.slug && typeof srv.slug === 'string' && srv.slug.trim()) {
            const lastmod = srv.updated_at || srv.created_at || today;
            addUrl(`${CANONICAL_BASE_URL}/services/${srv.slug.trim()}`, lastmod, 'monthly', '0.8');
          }
        }
      }
    }
  } catch (err) {
    console.warn('[Sitemap Generator] Notice reading services from PostgreSQL:', err.message);
  }

  // Build XML output
  const xmlNodes = urlEntries.map(entry => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${escapeXml(entry.changefreq)}</changefreq>
    <priority>${escapeXml(entry.priority)}</priority>
  </url>`).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlNodes}
</urlset>
`;
}

/**
 * Generates the robots.txt content adhering to standard crawler specifications.
 * Allows indexing of all public marketing, policy, blog, and service pages.
 * Strictly disallows indexing of private operational routes, dashboard endpoints, and APIs.
 *
 * @returns {string} Plain text robots.txt content
 */
export function generateRobotsTxt() {
  return `# Robots.txt for Voterise — AI Election Campaign OS
# Canonical Domain: ${CANONICAL_BASE_URL}

User-agent: *
Allow: /
Allow: /about
Allow: /services
Allow: /services/
Allow: /blogs
Allow: /blogs/
Allow: /contact
Allow: /privacy-policy
Allow: /cookies-policy
Allow: /terms-and-conditions
Allow: /policies
Allow: /faq

# Disallow Private Dashboards & Operational Workspaces
Disallow: /login
Disallow: /register
Disallow: /admin
Disallow: /admin/
Disallow: /super-admin
Disallow: /super-admin/
Disallow: /candidate-dashboard
Disallow: /candidate-dashboard/
Disallow: /campaign-manager
Disallow: /campaign-manager/
Disallow: /volunteer
Disallow: /volunteer/
Disallow: /dashboard
Disallow: /dashboard/

# Disallow Backend API Routes & Private Telemetry
Disallow: /api/
Disallow: /api/*

# Canonical Sitemap Declaration
Sitemap: ${CANONICAL_BASE_URL}/sitemap.xml
`;
}
