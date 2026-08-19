import { useState, useEffect, useCallback, useMemo } from 'react';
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
  Clock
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
    label: 'Constituency Intel',
    shortLabel: 'Constituency Intel',
    icon: MapPin,
    category: 'Demographics & Intel',
    description: 'Voter demographic breakdowns, swing booth maps, and sentiment heatmaps.'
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
  'public-landing': {
    id: 'public-landing',
    label: 'Public Landing Page',
    shortLabel: 'Public Home',
    icon: Briefcase,
    category: 'Public View',
    description: 'Public-facing candidate portal, manifesto showcase, and volunteer sign-ups.'
  },
  'public-services': {
    id: 'public-services',
    label: 'Services Catalog',
    shortLabel: 'Public Services',
    icon: Shield,
    category: 'Public View',
    description: 'Public civic services directory and citizen issue reporting portal.'
  }
};

/**
 * Custom hook to handle active menu item highlighting, smooth view switching,
 * navigation history, and section metadata.
 */
export function useNavigationState(initialView = 'dashboard', userRole = 'super_admin') {
  // Initialize view from sessionStorage or fallback to initialView
  const [activeView, setActiveViewInternal] = useState(() => {
    try {
      const stored = sessionStorage.getItem('campaign_os_active_view');
      return stored || initialView;
    } catch (e) {
      return initialView;
    }
  });

  const [isTransitioning, setIsTransitioning] = useState(false);
  const [historyStack, setHistoryStack] = useState([activeView]);

  // Sync to sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem('campaign_os_active_view', activeView);
    } catch (e) {
      // ignore
    }
  }, [activeView]);

  // Navigate to a new section with smooth transition effect
  const navigateTo = useCallback((newViewId) => {
    if (!newViewId || newViewId === activeView) return;

    setIsTransitioning(true);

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
