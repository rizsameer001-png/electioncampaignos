/**
 * faviconManager.js
 * Utility for dynamically updating and managing browser favicons across the application.
 * Supports custom Super Admin uploaded URLs (Cloudinary, PNG, SVG, ICO, WebP),
 * dynamic SVG vector favicons matching brand colors, and built-in election theme presets.
 */

// Generate a high-resolution SVG favicon Data URI based on icon type and brand color
export function generateSvgFavicon(iconType = 'Vote', primaryColor = '#2563eb', brandName = 'AI Campaign') {
  const color = primaryColor || '#2563eb';
  let iconSvgContent = '';

  switch (iconType) {
    case 'Vote':
    default:
      iconSvgContent = `
        <rect x="8" y="22" width="48" height="34" rx="8" fill="white" fill-opacity="0.2"/>
        <path d="M14 26 L32 44 L50 26" fill="none" stroke="white" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="32" cy="18" r="8" fill="#F59E0B"/>
        <path d="M26 34 L30 38 L38 30" fill="none" stroke="#10B981" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      `;
      break;
    case 'Sparkles':
      iconSvgContent = `
        <path d="M32 10 L35 24 L49 27 L35 30 L32 44 L29 30 L15 27 L29 24 Z" fill="white"/>
        <circle cx="46" cy="16" r="4" fill="#F59E0B"/>
        <circle cx="18" cy="46" r="3" fill="#38BDF8"/>
      `;
      break;
    case 'Shield':
      iconSvgContent = `
        <path d="M32 10 L50 18 C50 34 32 50 32 50 C32 50 14 34 14 18 Z" fill="white" fill-opacity="0.25" stroke="white" stroke-width="4" stroke-linejoin="round"/>
        <path d="M24 30 L30 36 L40 24" fill="none" stroke="#10B981" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      `;
      break;
    case 'Flag':
      iconSvgContent = `
        <path d="M18 12 L18 52" stroke="white" stroke-width="5" stroke-linecap="round"/>
        <path d="M18 14 L46 22 L18 32 Z" fill="#F59E0B" stroke="white" stroke-width="2"/>
        <circle cx="18" cy="12" r="3" fill="white"/>
      `;
      break;
    case 'Award':
      iconSvgContent = `
        <circle cx="32" cy="24" r="14" fill="white" fill-opacity="0.2" stroke="white" stroke-width="4"/>
        <path d="M22 34 L16 52 L32 44 L48 52 L42 34" fill="#F59E0B" stroke="white" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="32" cy="24" r="6" fill="#F59E0B"/>
      `;
      break;
    case 'Crown':
      iconSvgContent = `
        <path d="M14 42 L18 20 L28 30 L32 14 L36 30 L46 20 L50 42 Z" fill="#F59E0B" stroke="white" stroke-width="3" stroke-linejoin="round"/>
        <rect x="14" y="44" width="36" height="6" rx="3" fill="white"/>
      `;
      break;
    case 'Target':
      iconSvgContent = `
        <circle cx="32" cy="32" r="22" fill="none" stroke="white" stroke-width="4"/>
        <circle cx="32" cy="32" r="14" fill="none" stroke="#F59E0B" stroke-width="4"/>
        <circle cx="32" cy="32" r="6" fill="white"/>
      `;
      break;
    case 'Zap':
      iconSvgContent = `
        <path d="M34 10 L18 32 L30 32 L26 54 L46 28 L34 28 Z" fill="#F59E0B" stroke="white" stroke-width="3" stroke-linejoin="round"/>
      `;
      break;
    case 'Tricolor':
      iconSvgContent = `
        <rect x="8" y="12" width="48" height="12" rx="3" fill="#FF9933"/>
        <rect x="8" y="26" width="48" height="12" rx="1" fill="#FFFFFF"/>
        <rect x="8" y="40" width="48" height="12" rx="3" fill="#138808"/>
        <circle cx="32" cy="32" r="5" fill="none" stroke="#000080" stroke-width="1.5"/>
        <circle cx="32" cy="32" r="1.5" fill="#000080"/>
      `;
      break;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="favBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${color}" />
        <stop offset="100%" stop-color="${adjustBrightness(color, -25)}" />
      </linearGradient>
      <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.3"/>
      </filter>
    </defs>
    <rect width="64" height="64" rx="16" fill="url(#favBg)" />
    <g filter="url(#shadow)">
      ${iconSvgContent}
    </g>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Helper to adjust color brightness for gradient
function adjustBrightness(hex, percent) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return '#1d4ed8';
  let num = parseInt(hex.replace('#', ''), 16);
  let r = (num >> 16) + percent;
  let g = ((num >> 8) & 0x00ff) + percent;
  let b = (num & 0x0000ff) + percent;
  r = Math.min(255, Math.max(0, r));
  g = Math.min(255, Math.max(0, g));
  b = Math.min(255, Math.max(0, b));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// Built-in Favicon Presets available for 1-click Super Admin activation
export const FAVICON_PRESETS = [
  { id: 'vote_box', name: 'Democratic Vote Box', icon: 'Vote', color: '#2563eb', description: 'Official ballot box with verified green vote mark' },
  { id: 'tricolor', name: 'Indian Tricolor & Chakra', icon: 'Tricolor', color: '#1e293b', description: 'Saffron, White & Green with Ashoka Blue motif' },
  { id: 'sparkles', name: 'AI Intelligence Sparkle', icon: 'Sparkles', color: '#7c3aed', description: 'Deep purple gradient with golden AI sparkle' },
  { id: 'shield', name: 'Constitutional Shield', icon: 'Shield', color: '#0f766e', description: 'Emerald secure defense and legal compliance' },
  { id: 'flag', name: 'Victory Campaign Flag', icon: 'Flag', color: '#ea580c', description: 'Saffron victory rally flag on mast' },
  { id: 'crown', name: 'Democratic Leadership Crown', icon: 'Crown', color: '#b45309', description: 'Golden crown representing sovereign elected office' },
  { id: 'target', name: 'Constituency Target', icon: 'Target', color: '#e11d48', description: 'High-precision voter targeting radar' },
  { id: 'zap', name: 'War Room Zap Engine', icon: 'Zap', color: '#4338ca', description: 'Ultra-fast election telemetry lightning' }
];

/**
 * Apply favicon to browser tab head elements in real-time
 * @param {string} faviconUrl - Image URL (Cloudinary / external / Data URI)
 * @param {Object} options - Fallback options { icon, color, brandName }
 */
export function applyFavicon(faviconUrl, options = {}) {
  if (typeof document === 'undefined') return;

  const {
    icon = 'Vote',
    color = '#2563eb',
    brandName = 'AI Election Campaign OS'
  } = options;

  const finalHref = faviconUrl && faviconUrl.trim() !== ''
    ? faviconUrl.trim()
    : generateSvgFavicon(icon, color, brandName);

  const isSvg = finalHref.startsWith('data:image/svg+xml') || finalHref.endsWith('.svg');
  const mimeType = isSvg ? 'image/svg+xml' : finalHref.endsWith('.png') ? 'image/png' : finalHref.endsWith('.ico') ? 'image/x-icon' : 'image/png';

  // 1. Standard rel="icon"
  let iconLink = document.querySelector("link[rel~='icon']");
  if (!iconLink) {
    iconLink = document.createElement('link');
    iconLink.rel = 'icon';
    document.head.appendChild(iconLink);
  }
  iconLink.type = mimeType;
  iconLink.href = finalHref;

  // 2. Shortcut icon for legacy browsers
  let shortcutLink = document.querySelector("link[rel='shortcut icon']");
  if (!shortcutLink) {
    shortcutLink = document.createElement('link');
    shortcutLink.rel = 'shortcut icon';
    document.head.appendChild(shortcutLink);
  }
  shortcutLink.type = mimeType;
  shortcutLink.href = finalHref;

  // 3. Apple touch icon for iOS / Safari home screen
  let appleLink = document.querySelector("link[rel='apple-touch-icon']");
  if (!appleLink) {
    appleLink = document.createElement('link');
    appleLink.rel = 'apple-touch-icon';
    document.head.appendChild(appleLink);
  }
  appleLink.href = finalHref;
}
