import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  isPublicWebsiteView,
  resolvePublicRouteFromPath,
  getPathForPublicView,
  normalizePublicPath
} from '../config/publicRoutes.js';
import {
  LayoutDashboard,
  Gauge,
  Briefcase,
  MapPin,
  Sparkles,
  Users,
  Building,
  Settings,
  DollarSign,
  Calendar,
  Sliders,
  BarChart3,
  Shield,
  Clock,
  Vote,
  CheckSquare,
  Navigation,
  Flame,
  Radio
} from 'lucide-react';

// Comprehensive catalog of all main navigation dashboard sections
export const DASHBOARD_SECTIONS_CATALOG = {
  'dashboard': {
    id: 'dashboard',
    label: 'Live Command Center',
    shortLabel: 'Command Center',
    icon: LayoutDashboard,
    category: 'Core Telemetry',
    description: 'Real-time campaign telemetry, war-room alert feed, and key metrics dashboard.'
  },
  'gps-tracking': {
    id: 'gps-tracking',
    label: 'Volunteer GPS Tracking',
    shortLabel: 'GPS Tracking',
    icon: Navigation,
    category: 'Field Operations',
    description: 'Real-time volunteer GPS coordinates, active movement paths, booth check-ins, and ground telemetry logs.'
  },
  'electoral-heatmap': {
    id: 'electoral-heatmap',
    label: 'Electoral District Heatmap',
    shortLabel: 'Electoral Heatmap',
    icon: Flame,
    category: 'Analytics',
    description: 'Interactive D3 geospatial voting margin density, turn-out simulations, and booth swing heatmaps.'
  },
  'financial-dashboard': {
    id: 'financial-dashboard',
    label: 'Campaign Financial Dashboard',
    shortLabel: 'Financials',
    icon: DollarSign,
    category: 'Finance',
    description: 'Comprehensive campaign expenditure ledgers, donor inflow breakdown, statutory compliance, and budget projections.'
  },
  'field-telemetry': {
    id: 'field-telemetry',
    label: 'Field Telemetry & Heatmap',
    shortLabel: 'Field Telemetry',
    icon: Radio,
    category: 'Field Operations',
    description: 'Interactive field worker deployment map, booth attendance telemetry, and live area coverage.'
  },
  'volunteer-tasks': {
    id: 'volunteer-tasks',
    label: 'Action & Task Assignments',
    shortLabel: 'Task Management',
    icon: CheckSquare,
    category: 'Field Operations',
    description: 'Assign specific campaign actions (door knocking, phone banking, rally logistics) to individual volunteers and track completion metrics.'
  },
  'voters': {
    id: 'voters',
    label: 'Voter Database & Categorization',
    shortLabel: 'Voter Database',
    icon: Vote,
    category: 'Field Operations',
    description: 'Categorize constituents by geography hierarchy (State, Ward, Booth) and key issue interests with status tags.'
  },
  'campaign-roadmap': {
    id: 'campaign-roadmap',
    label: 'Electoral Roadmap & Timeline',
    shortLabel: 'Roadmap Timeline',
    icon: Calendar,
    category: 'Strategy & AI',
    description: 'Interactive visual timeline for statutory filing deadlines, candidate debates, and key campaign milestones.'
  },
  'campaign-planner': {
    id: 'campaign-planner',
    label: 'AI Campaign Planner',
    shortLabel: 'Campaign Planner',
    icon: Calendar,
    category: 'Strategy & AI',
    description: 'AI-driven campaign roadmap, multi-week event scheduler, and milestone tracker.'
  },
  'readiness': {
    id: 'readiness',
    label: 'Readiness Score Engine',
    shortLabel: 'Readiness Engine',
    icon: Gauge,
    category: 'Analytics',
    description: 'Constituency polling readiness, booth preparedness score, and gap diagnostics.'
  },
  'ai-hub': {
    id: 'ai-hub',
    label: 'AI Tools Hub (AIH)',
    shortLabel: 'AI Tools Hub',
    icon: Sparkles,
    category: 'Strategy & AI',
    description: 'Speechwriter, manifesto synthesizer, opposition response AI, and speech generator.'
  },
  'fundraising': {
    id: 'fundraising',
    label: 'Fundraising & Budget Progress',
    shortLabel: 'Fundraising',
    icon: DollarSign,
    category: 'Finance',
    description: 'Campaign donation trackers, expenditure ledgers, and donor tier management.'
  },
  'volunteers': {
    id: 'volunteers',
    label: 'Volunteer Directory',
    shortLabel: 'Volunteers',
    icon: Users,
    category: 'Field Operations',
    description: 'Ground volunteer roster, booth attendance logs, and task assignment engine.'
  },
  'constituency-intel': {
    id: 'constituency-intel',
    label: 'Booth Map & Intel',
    shortLabel: 'Booth & Intel',
    icon: MapPin,
    category: 'Demographics & Intel',
    description: 'Voter demographic breakdowns, swing booth maps, and sentiment heatmaps.'
  },
  'booth-map-intel': {
    id: 'booth-map-intel',
    label: 'Booth Map & Intel',
    shortLabel: 'Booth & Intel',
    icon: MapPin,
    category: 'Demographics & Intel',
    description: 'Precinct booth GIS mapping, voter demographics, swing booth indicators, and coverage logs.'
  },
  'user-management': {
    id: 'user-management',
    label: 'Campaign Admin Management',
    shortLabel: 'Admin Mgmt',
    icon: Shield,
    category: 'Core Administration',
    description: 'Superadmin account management: Provision, edit, delete, bulk import CSV, and activate/suspend campaign admins.'
  },
  'crm': {
    id: 'crm',
    label: 'CRM & Candidate Approvals',
    shortLabel: 'CRM & Candidates',
    icon: Building,
    category: 'Core Administration',
    description: 'Candidate profile approvals, campaign credentials, and CRM voter database.'
  },
  'system-settings': {
    id: 'system-settings',
    label: 'System Settings',
    shortLabel: 'System Settings',
    icon: Settings,
    category: 'Core Administration',
    description: 'Platform branding, access control matrix, database backup & restore utility.'
  },
  'settings': {
    id: 'settings',
    label: 'Campaign Settings',
    shortLabel: 'Settings',
    icon: Sliders,
    category: 'Core Administration',
    description: 'Candidate profile options, notification preferences, and API integrations.'
  },
  'analytics': {
    id: 'analytics',
    label: 'Analytics & Reports',
    shortLabel: 'Analytics',
    icon: BarChart3,
    category: 'Analytics',
    description: 'Detailed campaign performance charts, exportable PDF/CSV reports.'
  },
  'volunteer-dashboard': {
    id: 'volunteer-dashboard',
    label: 'Volunteer Command Center',
    shortLabel: 'Volunteer Home',
    icon: LayoutDashboard,
    category: 'Volunteer Operations',
    description: 'Field volunteer command overview, assigned scope, and daily execution summary.'
  },
  'volunteer-surveys': {
    id: 'volunteer-surveys',
    label: 'My Surveys',
    shortLabel: 'Surveys',
    icon: Vote,
    category: 'Volunteer Operations',
    description: 'Assigned voter sentiment and household surveys.'
  },
  'volunteer-events': {
    id: 'volunteer-events',
    label: 'My Events',
    shortLabel: 'Events',
    icon: Calendar,
    category: 'Volunteer Operations',
    description: 'Booth meetings, rallies, and campaign event schedule.'
  },
  'volunteer-booth': {
    id: 'volunteer-booth',
    label: 'My Booth',
    shortLabel: 'My Booth',
    icon: MapPin,
    category: 'Volunteer Operations',
    description: 'Assigned polling booth details and cadre roster.'
  },
  'volunteer-activity': {
    id: 'volunteer-activity',
    label: 'Field Activity',
    shortLabel: 'Field Activity',
    icon: Navigation,
    category: 'Volunteer Operations',
    description: 'Record ground field activities with verified GPS coordinates and evidence uploads.'
  },
  'field-activity': {
    id: 'field-activity',
    label: 'Field Activity',
    shortLabel: 'Field Activity',
    icon: Navigation,
    category: 'Volunteer Operations',
    description: 'Record ground field activities with verified GPS coordinates and evidence uploads.'
  },
  'volunteer-reports': {
    id: 'volunteer-reports',
    label: 'My Reports',
    shortLabel: 'Reports',
    icon: BarChart3,
    category: 'Volunteer Operations',
    description: 'Personal execution history, task submissions, and issue reports.'
  },
  'volunteer-profile': {
    id: 'volunteer-profile',
    label: 'My Profile',
    shortLabel: 'Profile',
    icon: Users,
    category: 'Volunteer Operations',
    description: 'Volunteer profile, reporting hierarchy, and scope assignment.'
  },
  'public-landing': {
    id: 'public-landing',
    label: 'Public Landing Page',
    shortLabel: 'Public Home',
    icon: Briefcase,
    category: 'Public View',
    description: 'Public-facing candidate portal, manifesto showcase, and volunteer sign-ups.'
  }
};

const KNOWN_PATH_VIEW_ALIASES = new Set([
  'dashboard',
  'volunteer-dashboard',
  'volunteer-tasks',
  'volunteer-surveys',
  'volunteer-events',
  'volunteer-booth',
  'volunteer-activity',
  'field-activity',
  'volunteer-reports',
  'volunteer-profile',
  'gps-tracking',
  'electoral-heatmap',
  'financial-dashboard',
  'field-telemetry',
  'voters',
  'campaign-roadmap',
  'campaign-planner',
  'readiness',
  'ai-hub',
  'fundraising',
  'volunteers',
  'constituency-intel',
  'booth-map-intel',
  'booth-canvassing',
  'user-management',
  'crm',
  'system-settings',
  'settings',
  'analytics',
  'campaign-manager',
  'campaign-manager-hub',
  'campaign-admin',
  'user-manual'
]);

function resolveViewFromPathname(pathname) {
  const publicRoute = resolvePublicRouteFromPath(pathname);
  if (publicRoute) return publicRoute.view;
  const path = normalizePublicPath(pathname);
  if (path === 'field-activity') return 'volunteer-activity';
  if (KNOWN_PATH_VIEW_ALIASES.has(path) || DASHBOARD_SECTIONS_CATALOG[path]) {
    return path;
  }
  return null;
}

const CANONICAL_ALIAS_REPLACEMENTS = new Set([
  '/home',
  '/contact',
  '/contacts',
  '/terms-conditions',
  '/terms-of-service',
  '/terms',
  '/privacy',
  '/cookies',
  '/faqs'
]);

/**
 * Custom hook to handle active menu item highlighting, smooth view switching,
 * navigation history, and section metadata.
 */
export function useNavigationState(initialView = 'dashboard', userRole = 'super_admin') {
  const normRole = (userRole || 'public').toLowerCase();
  const pendingPathRef = useRef(null);

  // Initialize view strictly from pathname for public routes; never leak protected sessionStorage views to public role
  const [activeView, setActiveViewInternal] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const path = normalizePublicPath(window.location.pathname);
        const resolved = resolveViewFromPathname(window.location.pathname);
        if (resolved && path !== '' && path !== 'home') {
          return resolved;
        }
        if (path === '' || path === 'home') {
          if (normRole === 'public') {
            sessionStorage.removeItem('campaign_os_active_view');
            return 'public-landing';
          }
          const stored = sessionStorage.getItem('campaign_os_active_view');
          if (stored && stored !== 'public-landing') return stored;
          return 'public-landing';
        }
      }
      if (normRole === 'public') {
        sessionStorage.removeItem('campaign_os_active_view');
        return 'public-landing';
      }
      const stored = sessionStorage.getItem('campaign_os_active_view');
      return stored || initialView;
    } catch (e) {
      return normRole === 'public' ? 'public-landing' : initialView;
    }
  });

  const [isTransitioning, setIsTransitioning] = useState(false);
  const [historyStack, setHistoryStack] = useState([activeView]);

  // If auth role drops back to 'public', purge any stale protected view and reset to resolved public view
  useEffect(() => {
    if (normRole === 'public') {
      try {
        const stored = sessionStorage.getItem('campaign_os_active_view');
        if (stored && !isPublicWebsiteView(stored)) {
          sessionStorage.removeItem('campaign_os_active_view');
        }
      } catch (e) {}
      setActiveViewInternal((prev) => {
        if (isPublicWebsiteView(prev)) return prev;
        if (typeof window !== 'undefined') {
          const publicRoute = resolvePublicRouteFromPath(window.location.pathname);
          if (publicRoute) return publicRoute.view;
        }
        return 'public-landing';
      });
    }
  }, [normRole]);

  // Sync to sessionStorage and URL pathname
  useEffect(() => {
    try {
      if (normRole !== 'public' || isPublicWebsiteView(activeView)) {
        sessionStorage.setItem('campaign_os_active_view', activeView);
      } else {
        sessionStorage.removeItem('campaign_os_active_view');
      }

      if (typeof window !== 'undefined') {
        const rawPathname = window.location.pathname || '/';
        const currentCleanPath = rawPathname.replace(/\/+$/, '').toLowerCase() || '/';

        let targetPath = '/';
        if (pendingPathRef.current) {
          targetPath = pendingPathRef.current;
          pendingPathRef.current = null;
        } else if (isPublicWebsiteView(activeView)) {
          if (activeView === 'public-about' && currentCleanPath !== '/' && currentCleanPath !== '') {
            targetPath = rawPathname.replace(/\/+$/, '') || '/about';
          } else {
            targetPath = getPathForPublicView(activeView, rawPathname);
          }
        } else if (activeView !== 'dashboard') {
          targetPath = `/${activeView}`;
        }

        const normalizedCurrent = rawPathname === '/' ? '/' : rawPathname.replace(/\/+$/, '');
        if (normalizedCurrent !== targetPath) {
          if (CANONICAL_ALIAS_REPLACEMENTS.has(currentCleanPath)) {
            window.history.replaceState({ view: activeView }, '', targetPath);
          } else {
            window.history.pushState({ view: activeView }, '', targetPath);
          }
        }
      }
    } catch (e) {
      // ignore
    }
  }, [activeView, normRole]);

  // Listen to popstate for browser back/forward
  useEffect(() => {
    const handlePopState = (event) => {
      if (typeof window !== 'undefined') {
        const resolved = resolveViewFromPathname(window.location.pathname);
        if (resolved) {
          setActiveViewInternal(resolved);
          return;
        }
        if (event?.state?.view && (normRole !== 'public' || isPublicWebsiteView(event.state.view))) {
          setActiveViewInternal(event.state.view);
          return;
        }
        if (normRole === 'public') {
          setActiveViewInternal('public-landing');
          return;
        }
        const stored = sessionStorage.getItem('campaign_os_active_view');
        if (stored) setActiveViewInternal(stored);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [normRole]);

  // Navigate to a new section with smooth transition effect (and optional explicit URL path for dynamic slugs)
  const navigateTo = useCallback((newViewId, explicitPath = null) => {
    if (!newViewId) return;
    const sameView = newViewId === activeView;
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';
    if (sameView && (!explicitPath || explicitPath === currentPath)) return;

    setIsTransitioning(true);

    if (explicitPath && typeof window !== 'undefined') {
      pendingPathRef.current = explicitPath;
      if (sameView && currentPath !== explicitPath) {
        window.history.pushState({ view: newViewId }, '', explicitPath);
        pendingPathRef.current = null;
      }
    }

    // Smooth scroll to top when changing section
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Set view & append to history stack
    setActiveViewInternal(newViewId);
    setHistoryStack((prev) => {
      if (prev[prev.length - 1] === newViewId) return prev;
      return [...prev.slice(-15), newViewId]; // Keep last 15 steps
    });

    // End transition pulse after 180ms
    const timer = setTimeout(() => {
      setIsTransitioning(false);
    }, 180);

    return () => clearTimeout(timer);
  }, [activeView]);

  // Navigate back to previous view in history
  const goBack = useCallback(() => {
    if (historyStack.length > 1) {
      const prevStack = [...historyStack];
      prevStack.pop(); // Remove current
      const previousView = prevStack[prevStack.length - 1];
      setHistoryStack(prevStack);
      setIsTransitioning(true);
      setActiveViewInternal(previousView);

      setTimeout(() => setIsTransitioning(false), 180);
    }
  }, [historyStack]);

  // Check if section is currently active
  const isSectionActive = useCallback((sectionId) => {
    return activeView === sectionId;
  }, [activeView]);

  // Retrieve rich metadata for a given view ID
  const getSectionMetadata = useCallback((sectionId) => {
    return DASHBOARD_SECTIONS_CATALOG[sectionId] || {
      id: sectionId,
      label: sectionId.replace('-', ' ').toUpperCase(),
      shortLabel: sectionId,
      icon: LayoutDashboard,
      category: 'Dashboard Section',
      description: 'Campaign OS functional module.'
    };
  }, []);

  // Compute active section metadata
  const currentSectionMetadata = useMemo(() => {
    return getSectionMetadata(activeView);
  }, [activeView, getSectionMetadata]);

  return {
    activeView,
    activeSection: activeView, // alias
    setActiveView: navigateTo,
    navigateTo,
    goBack,
    canGoBack: historyStack.length > 1,
    isTransitioning,
    historyStack,
    isSectionActive,
    getSectionMetadata,
    currentSectionMetadata,
    catalog: DASHBOARD_SECTIONS_CATALOG
  };
}

export default useNavigationState;
