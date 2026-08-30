import React, { useMemo, useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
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
  X,
  Sliders,
  ShieldCheck,
  Vote,
  CheckSquare,
  Radio,
  Flame,
  Navigation,
  ShieldAlert,
  ChevronRight,
  ArrowUp,
  Target,
  ClipboardList,
  AlertTriangle,
  User,
  Globe,
  MessageSquare,
  Mail,
  Footprints
} from 'lucide-react';

// Master list of all navigable items with metadata, icon, category, and permission requirements
const NAVIGATION_REGISTRY = [
  // Core Command & Ground
  {
    id: 'campaign-admin',
    label: 'Campaign Admin Dashboard',
    icon: LayoutDashboard,
    category: 'Core Operations',
    perm: 'campaign_manager_access',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    badge: 'Admin'
  },
  {
    id: 'campaign-manager',
    label: 'Campaign Manager Hub',
    icon: ShieldCheck,
    category: 'Core Operations',
    perm: 'campaign_manager_access',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    badge: 'OS'
  },
  {
    id: 'dashboard',
    label: (role) => (role === 'volunteer' ? 'My Ground Tasks' : 'Live Command Center'),
    icon: LayoutDashboard,
    category: 'Core Operations',
    perm: (role) => (role === 'volunteer' ? 'task_management' : 'own_campaign_dashboard'),
    roles: ['super_admin', 'admin', 'candidate', 'volunteer']
  },
  {
    id: 'public-landing',
    label: (role) => (role === 'public' ? 'Public Home Page' : 'Preview Public Site'),
    icon: Briefcase,
    category: 'Field Operations & Voters',
    perm: 'preview_public_site',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer', 'public']
  },

  // Geospatial & Telemetry Intelligence
  // Electoral Data Hub & Party Lifecycle Architecture
  {
    id: 'electoral-data-hub',
    label: 'Electoral Data Hub',
    icon: Globe,
    category: 'Geospatial & Field Intelligence',
    perm: 'campaign_manager_access',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    badge: 'ECI'
  },
  {
    id: 'party-lifecycle',
    label: 'Party & Candidate Lifecycle',
    icon: ShieldCheck,
    category: 'Geospatial & Field Intelligence',
    perm: 'campaign_manager_access',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    badge: 'Pipeline'
  },
  {
    id: 'electoral-import',
    label: 'Roll Ingestion Center',
    icon: ClipboardList,
    category: 'Geospatial & Field Intelligence',
    perm: 'campaign_manager_access',
    roles: ['super_admin', 'admin', 'candidate'],
    badge: 'Bulk'
  },
  {
    id: 'constituency-intel',
    label: 'Booth Map & Intel',
    icon: MapPin,
    category: 'Geospatial & Field Intelligence',
    perm: 'booth_map_intel',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    badge: 'GIS'
  },
  {
    id: 'electoral-heatmap',
    label: 'Electoral Heatmap (D3)',
    icon: Flame,
    category: 'Geospatial & Field Intelligence',
    perm: 'electoral_heatmap',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    badge: 'D3'
  },
  {
    id: 'gps-tracking',
    label: 'Volunteer GPS Tracking',
    icon: Navigation,
    category: 'Geospatial & Field Intelligence',
    perm: 'gps_tracking',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    badge: 'Live'
  },
  {
    id: 'field-telemetry',
    label: 'Field Telemetry & Heatmap',
    icon: Radio,
    category: 'Geospatial & Field Intelligence',
    perm: 'field_telemetry',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer', 'public']
  },
  {
    id: 'booth-canvassing',
    label: 'Booth Canvassing & Forecast',
    icon: Footprints,
    category: 'Geospatial & Field Intelligence',
    perm: 'booth_map_intel',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    badge: 'Turnout'
  },

  // Campaign Strategy & AI
  {
    id: 'campaign-planner',
    label: 'AI Campaign Planner',
    icon: Calendar,
    category: 'Strategy & AI Operations',
    perm: 'own_campaign_dashboard',
    roles: ['super_admin', 'admin', 'candidate']
  },
  {
    id: 'readiness',
    label: 'Readiness Score Engine',
    icon: Gauge,
    category: 'Strategy & AI Operations',
    perm: 'own_campaign_dashboard',
    roles: ['super_admin', 'admin', 'candidate']
  },
  {
    id: 'ai-hub',
    label: (role) => (role === 'volunteer' ? 'AI Speech & Script Help' : role === 'public' ? 'AI Strategy Demo' : 'AI Tools Hub (AIH)'),
    icon: Sparkles,
    category: 'Strategy & AI Operations',
    perm: 'ai_tools_access',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer', 'public'],
    badge: 'AI'
  },
  {
    id: 'financial-dashboard',
    label: 'Campaign Financials (Recharts)',
    icon: DollarSign,
    category: 'Strategy & AI Operations',
    perm: 'financial_dashboard',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer', 'public']
  },
  {
    id: 'fundraising',
    label: 'Fundraising & Budget Progress',
    icon: DollarSign,
    category: 'Strategy & AI Operations',
    perm: 'financial_dashboard',
    roles: ['super_admin', 'admin', 'candidate']
  },

  // Operations & Ground Outreach
  {
    id: 'volunteer-tasks',
    label: 'Action & Task Assignments',
    icon: CheckSquare,
    category: 'Field Operations & Voters',
    perm: 'action_task_assignments',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer']
  },
  {
    id: 'voters',
    label: (role) => (role === 'volunteer' ? 'Voter Canvassing & Status' : 'Voter Database & Tags'),
    icon: Vote,
    category: 'Field Operations & Voters',
    perm: 'voter_canvassing',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer']
  },
  {
    id: 'campaign-roadmap',
    label: 'Electoral Roadmap & Timeline',
    icon: Calendar,
    category: 'Field Operations & Voters',
    perm: 'campaign_roadmap',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer']
  },
  {
    id: 'volunteers',
    label: (role) => (role === 'volunteer' ? 'Log Activity Hours & Roster' : 'Volunteer Directory'),
    icon: Users,
    category: 'Field Operations & Voters',
    perm: 'volunteer_roster',
    roles: ['super_admin', 'admin', 'candidate', 'volunteer']
  },
  {
    id: 'crm',
    label: (role) => (role === 'super_admin' ? 'Candidate Approvals & CRM' : 'CRM & Candidate Profiles'),
    icon: Building,
    category: 'Field Operations & Voters',
    perm: 'candidate_approval',
    roles: ['super_admin', 'admin']
  },
  {
    id: 'public-services',
    label: 'Services Catalog',
    icon: Briefcase,
    category: 'Field Operations & Voters',
    perm: 'public_interface_view',
    roles: ['public']
  },

  // Administration & Security Governance
  {
    id: 'contact-messages',
    label: 'Contact Messages & Inquiries',
    icon: MessageSquare,
    category: 'Administration & Governance',
    perm: 'cms_management',
    roles: ['super_admin', 'admin'],
    badge: 'Inbox'
  },
  {
    id: 'subscribers',
    label: 'Newsletter Subscribers',
    icon: Mail,
    category: 'Administration & Governance',
    perm: 'cms_management',
    roles: ['super_admin', 'admin'],
    badge: 'Subscribers'
  },
  {
    id: 'cms',
    label: 'Public Pages & CMS',
    icon: Globe,
    category: 'Administration & Governance',
    perm: 'cms_management',
    roles: ['super_admin', 'admin'],
    badge: 'CMS'
  },
  {
    id: 'user-management',
    label: 'Campaign Admin Management',
    icon: ShieldCheck,
    category: 'Administration & Governance',
    perm: (role) => (role === 'super_admin' ? 'user_management' : 'admin_management'),
    roles: ['super_admin', 'admin']
  },
  {
    id: 'system-settings',
    label: 'System Settings',
    icon: Settings,
    category: 'Administration & Governance',
    perm: 'system_settings',
    roles: ['super_admin', 'admin']
  },
  {
    id: 'settings',
    label: 'Campaign Settings',
    icon: Sliders,
    category: 'Administration & Governance',
    perm: 'system_settings',
    roles: ['admin']
  }
];

export const Sidebar = ({
  activeView,
  setActiveView,
  isMobileMenuOpen,
  closeMobileMenu
}) => {
  const { currentUser, role, hasPermission, accessMatrix } = useAuth();
  const scrollContainerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  // Dynamic RBAC evaluation: Filter out unauthorized items so NO corresponding DOM node is rendered
  const visibleCategories = useMemo(() => {
    // Dedicated 8-item navigation constraint for Volunteer role
    if (role === 'volunteer') {
      return [
        {
          categoryName: 'Volunteer Operations',
          items: [
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'volunteer-tasks', label: 'My Tasks', icon: Target },
            { id: 'volunteer-surveys', label: 'My Surveys', icon: ClipboardList },
            { id: 'volunteer-events', label: 'My Events', icon: Calendar },
            { id: 'volunteer-booth', label: 'My Booth', icon: MapPin },
            { id: 'volunteer-activity', label: 'Field Activity', icon: Navigation },
            { id: 'volunteer-reports', label: 'My Reports', icon: AlertTriangle },
            { id: 'volunteer-profile', label: 'Profile', icon: User }
          ]
        }
      ];
    }

    // 1. Filter items strictly allowed for this role and permitted in the RBAC matrix
    const allowedItems = NAVIGATION_REGISTRY.filter((item) => {
      // Role scope check
      if (item.roles && !item.roles.includes(role)) {
        return false;
      }

      // Super admin has full access to all declared items
      if (role === 'super_admin') {
        return true;
      }

      // Determine required permission key
      const requiredPermKey = typeof item.perm === 'function' ? item.perm(role) : item.perm;

      if (!requiredPermKey) return true;

      // Evaluate against dynamic RBAC configuration
      return hasPermission(requiredPermKey);
    });

    // 2. Group permitted items by category. Any category with 0 permitted items is omitted entirely.
    const grouped = {};
    allowedItems.forEach((item) => {
      const category = item.category || 'General';
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push({
        id: item.id,
        label: typeof item.label === 'function' ? item.label(role) : item.label,
        icon: item.icon,
        badge: item.badge
      });
    });

    return Object.entries(grouped).map(([categoryName, items]) => ({
      categoryName,
      items
    }));
  }, [role, hasPermission, accessMatrix]);

  // Monitor scroll position to render top/bottom scroll depth shadows & indicators
  const checkScrollPosition = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const currentScrollTop = el.scrollTop;
    const maxScrollTop = el.scrollHeight - el.clientHeight;
    setScrollTop(currentScrollTop);
    setCanScrollUp(currentScrollTop > 10);
    setCanScrollDown(maxScrollTop - currentScrollTop > 15);
  };

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    checkScrollPosition();
    el.addEventListener('scroll', checkScrollPosition, { passive: true });
    window.addEventListener('resize', checkScrollPosition);
    return () => {
      el.removeEventListener('scroll', checkScrollPosition);
      window.removeEventListener('resize', checkScrollPosition);
    };
  }, [visibleCategories]);

  const scrollToTop = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNavClick = (viewId) => {
    setActiveView(viewId);
    if (closeMobileMenu) closeMobileMenu();
  };

  // Role-specific aesthetic palette for vertical premium scrolling & accent styling
  const roleThemes = {
    super_admin: {
      scrollbarClass: 'role-scrollbar-super_admin',
      accentColor: 'text-purple-700',
      pulseBg: 'bg-purple-600',
      cardBg: 'bg-purple-50/70 border-purple-200/80',
      activeBtn: 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xs shadow-purple-500/25',
      badgeBg: 'bg-purple-100 text-purple-800 border-purple-200',
      tagText: 'SUPER ADMIN HQ',
      progressColor: 'bg-gradient-to-r from-purple-600 to-indigo-600',
      scrollGlow: 'from-purple-500/10'
    },
    admin: {
      scrollbarClass: 'role-scrollbar-admin',
      accentColor: 'text-blue-700',
      pulseBg: 'bg-blue-600',
      cardBg: 'bg-blue-50/70 border-blue-200/80',
      activeBtn: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs shadow-blue-500/25',
      badgeBg: 'bg-blue-100 text-blue-800 border-blue-200',
      tagText: 'CAMPAIGN MANAGER',
      progressColor: 'bg-gradient-to-r from-blue-600 to-indigo-600',
      scrollGlow: 'from-blue-500/10'
    },
    candidate: {
      scrollbarClass: 'role-scrollbar-candidate',
      accentColor: 'text-emerald-700',
      pulseBg: 'bg-emerald-600',
      cardBg: 'bg-emerald-50/70 border-emerald-200/80',
      activeBtn: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs shadow-emerald-500/25',
      badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      tagText: 'CANDIDATE NOMINEE',
      progressColor: 'bg-gradient-to-r from-emerald-600 to-teal-600',
      scrollGlow: 'from-emerald-500/10'
    },
    volunteer: {
      scrollbarClass: 'role-scrollbar-volunteer',
      accentColor: 'text-amber-700',
      pulseBg: 'bg-amber-600',
      cardBg: 'bg-amber-50/70 border-amber-200/80',
      activeBtn: 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-xs shadow-amber-500/25',
      badgeBg: 'bg-amber-100 text-amber-800 border-amber-200',
      tagText: 'FIELD VOLUNTEER',
      progressColor: 'bg-amber-600',
      scrollGlow: 'from-amber-500/10'
    },
    public: {
      scrollbarClass: 'role-scrollbar-public custom-scrollbar',
      accentColor: 'text-slate-700',
      pulseBg: 'bg-slate-600',
      cardBg: 'bg-slate-50 border-slate-200',
      activeBtn: 'bg-slate-800 text-white shadow-xs',
      badgeBg: 'bg-slate-100 text-slate-700 border-slate-200',
      tagText: 'PUBLIC VISITOR',
      progressColor: 'bg-slate-700',
      scrollGlow: 'from-slate-500/10'
    }
  };

  const currentTheme = roleThemes[role] || roleThemes.public;

  return (
    <>
      {isMobileMenuOpen && (
        <div
          onClick={closeMobileMenu}
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        id="app-dynamic-rbac-sidebar"
        className={`fixed lg:sticky lg:top-[68px] inset-y-0 left-0 z-40 w-64 bg-white text-slate-700 flex flex-col justify-between border-r border-slate-200 shadow-2xs transition-transform duration-200 ease-in-out lg:h-[calc(100vh-68px)] ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Scroll Indicator Shadow */}
        <div
          className={`absolute top-0 left-0 right-0 h-4 z-20 pointer-events-none transition-opacity duration-200 bg-gradient-to-b ${currentTheme.scrollGlow} to-transparent ${
            canScrollUp ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Scrollable Container with Vertical Premium Scrolling Bar */}
        <div
          ref={scrollContainerRef}
          className={`p-3.5 overflow-y-auto flex-1 ${currentTheme.scrollbarClass} overscroll-contain relative`}
        >
          <div className="flex items-center justify-between mb-3 lg:hidden">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Menu Navigation
            </span>
            <button
              onClick={closeMobileMenu}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Active Context Card */}
          <div className={`mb-4 p-3 rounded-xl border ${currentTheme.cardBg} shadow-2xs transition-colors`}>
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${currentTheme.pulseBg} animate-pulse`} />
              <span className={`text-[10px] font-extrabold uppercase tracking-wider ${currentTheme.accentColor}`}>
                {role === 'volunteer' ? 'FIELD VOLUNTEER' : currentTheme.tagText}
              </span>
            </div>
            <p className="text-xs font-black text-slate-900 mt-1 truncate">
              {currentUser?.name || (role === 'volunteer' ? 'Rahul Kumar' : 'Campaign Lead')}
            </p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5 font-medium">
              {role === 'volunteer'
                ? `${currentUser?.designation || 'Booth Field Volunteer & Canvasser'}`
                : role === 'campaign_manager'
                ? `Campaign Manager • ${currentUser?.constituencyName || 'Constituency Operations'}`
                : role === 'candidate'
                ? `${currentUser?.party ? `${currentUser.party} Candidate` : 'Candidate'} • ${currentUser?.constituencyName || 'Constituency'}`
                : role === 'super_admin'
                ? 'National Strategy Command • Platform HQ'
                : currentUser?.constituencyName
                ? `${currentUser.constituencyName} Constituency`
                : 'Central Operations Command'}
            </p>
            {role === 'volunteer' && (
              <p className="text-[10px] text-blue-600 font-bold truncate mt-0.5">
                {currentUser?.ward || 'Ward 188'} • {currentUser?.booth || 'Booth 128'} ({currentUser?.constituencyName || 'Okhla AC'})
              </p>
            )}
          </div>

          {/* Categorized Navigation Groups - Only rendered if permitted */}
          <div className="space-y-3.5 pb-2">
            {visibleCategories.map((group) => (
              <div key={group.categoryName} className="space-y-1">
                <div className="flex items-center justify-between px-3 mb-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    {group.categoryName}
                  </p>
                  <span className="text-[9px] font-medium text-slate-300">
                    {group.items.length}
                  </span>
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      id={`sidebar-nav-${item.id}`}
                      onClick={() => handleNavClick(item.id)}
                      className={`relative w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group cursor-pointer ${
                        isActive
                          ? `${currentTheme.activeBtn} font-bold translate-x-0.5`
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 active:scale-[0.99]'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-700'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </div>
                      <div className="flex items-center space-x-1.5 shrink-0 ml-1.5">
                        {item.badge && (
                          <span
                            className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                        {isActive && (
                          <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 animate-pulse" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}

            {visibleCategories.length === 0 && (
              <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <ShieldAlert className="w-6 h-6 mx-auto mb-1 text-slate-300" />
                No accessible modules configured for role "{role}".
              </div>
            )}
          </div>

          {/* Floating Scroll-to-Top Action */}
          {canScrollUp && (
            <button
              onClick={scrollToTop}
              className="sticky bottom-2 ml-auto mr-1 p-1.5 bg-white/90 hover:bg-white text-slate-600 hover:text-slate-900 rounded-full shadow-md border border-slate-200 backdrop-blur-xs flex items-center justify-center transition-all cursor-pointer z-30"
              title="Scroll to Top"
              aria-label="Scroll to top of navigation"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Bottom Scroll Overflow Indicator */}
        <div
          className={`absolute bottom-[72px] left-0 right-0 h-6 z-20 pointer-events-none transition-opacity duration-200 bg-gradient-to-t ${currentTheme.scrollGlow} to-transparent flex items-center justify-center ${
            canScrollDown ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span className="text-[9px] font-bold text-slate-400/80 bg-white/80 px-2 py-0.5 rounded-full border border-slate-100 shadow-2xs backdrop-blur-xs">
            Scroll for more
          </span>
        </div>

        {/* Bottom Campaign Status Bar */}
        <div className="p-3.5 border-t border-slate-200 bg-slate-50/80 shrink-0">
          <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
            <span className="font-medium">Election Countdown</span>
            <span className={`font-bold ${currentTheme.accentColor}`}>42 Days Left</span>
          </div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <div className={`h-full w-[65%] ${currentTheme.progressColor}`} />
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5 text-center font-medium">
            ECI General Election 2026
          </p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

