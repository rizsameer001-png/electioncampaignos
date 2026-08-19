import React from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  LayoutDashboard,
  Gauge,
  Briefcase,
  MapPin,
  Sparkles,
  Users,
  BarChart3,
  Building,
  Settings,
  DollarSign,
  Calendar,
  X,
  Sliders,
  Compass,
  ShieldCheck
} from 'lucide-react';

export const Sidebar = ({
  activeView,
  setActiveView,
  isMobileMenuOpen,
  closeMobileMenu
}) => {
  const { currentUser, role, hasPermission } = useAuth();

  const getNavItems = () => {
    let rawItems = [];
    switch (role) {
      case 'public':
        rawItems = [
          { id: 'public-landing', label: 'Public Home Page', icon: LayoutDashboard, perm: 'public_interface_view' },
          { id: 'public-services', label: 'Services Catalog', icon: Briefcase, perm: 'public_interface_view' },
          { id: 'constituency-intel', label: 'Constituency Intel', icon: MapPin, perm: 'public_interface_view' },
          { id: 'ai-hub', label: 'AI Strategy Demo', icon: Sparkles, perm: 'ai_tools_access' }
        ];
        break;
      case 'super_admin':
        rawItems = [
          { id: 'dashboard', label: 'Live Command Center', icon: LayoutDashboard, perm: 'own_campaign_dashboard' },
          { id: 'user-management', label: 'Campaign Admin Management', icon: ShieldCheck, perm: 'user_management' },
          { id: 'campaign-planner', label: 'AI Campaign Planner', icon: Calendar, perm: 'own_campaign_dashboard' },
          { id: 'readiness', label: 'Readiness Score Engine', icon: Gauge, perm: 'own_campaign_dashboard' },
          { id: 'ai-hub', label: 'AI Tools Hub (AIH)', icon: Sparkles, perm: 'ai_tools_access' },
          { id: 'fundraising', label: 'Fundraising & Budget Progress', icon: DollarSign, perm: 'export_reports' },
          { id: 'volunteers', label: 'Volunteer Directory', icon: Users, perm: 'volunteer_assignment' },
          { id: 'constituency-intel', label: 'Constituency Intel', icon: MapPin, perm: 'constituency_crud' },
          { id: 'crm', label: 'Candidate Approvals & CRM', icon: Building, perm: 'candidate_approval' },
          { id: 'system-settings', label: 'System Settings', icon: Settings, perm: 'system_settings' },
          { id: 'public-landing', label: 'Preview Public Site', icon: Briefcase, perm: 'public_interface_view' }
        ];
        break;
      case 'admin':
        rawItems = [
          { id: 'dashboard', label: 'Live Command Center', icon: LayoutDashboard, perm: 'own_campaign_dashboard' },
          { id: 'user-management', label: 'Campaign Admin Management', icon: ShieldCheck, perm: 'admin_management' },
          { id: 'campaign-planner', label: 'AI Campaign Planner', icon: Calendar, perm: 'own_campaign_dashboard' },
          { id: 'readiness', label: 'Readiness Score Engine', icon: Gauge, perm: 'own_campaign_dashboard' },
          { id: 'ai-hub', label: 'AI Tools Hub (AIH)', icon: Sparkles, perm: 'ai_tools_access' },
          { id: 'fundraising', label: 'Fundraising & Budget Progress', icon: DollarSign, perm: 'export_reports' },
          { id: 'volunteers', label: 'Volunteer Directory', icon: Users, perm: 'volunteer_assignment' },
          { id: 'constituency-intel', label: 'Constituency Intel', icon: MapPin, perm: 'constituency_crud' },
          { id: 'crm', label: 'CRM & Candidate Profiles', icon: Building, perm: 'candidate_approval' },
          { id: 'system-settings', label: 'System Settings', icon: Sliders, perm: 'system_settings' },
          { id: 'settings', label: 'Campaign Settings', icon: Settings, perm: 'system_settings' }
        ];
        break;
      case 'volunteer':
        rawItems = [
          { id: 'dashboard', label: 'My Ground Tasks', icon: LayoutDashboard, perm: 'task_management' },
          { id: 'volunteers', label: 'Log Activity Hours & Roster', icon: Users, perm: 'task_management' },
          { id: 'constituency-intel', label: 'Booth Map & Intel', icon: MapPin, perm: 'booth_reporting' },
          { id: 'ai-hub', label: 'AI Speech & Script Help', icon: Sparkles, perm: 'ai_tools_access' }
        ];
        break;
      case 'candidate':
      default:
        rawItems = [
          { id: 'dashboard', label: 'Live Command Center', icon: LayoutDashboard, perm: 'own_campaign_dashboard' },
          { id: 'campaign-planner', label: 'AI Campaign Planner', icon: Calendar, perm: 'own_campaign_dashboard' },
          { id: 'readiness', label: 'Readiness Score Engine', icon: Gauge, perm: 'own_campaign_dashboard' },
          { id: 'ai-hub', label: 'AI Tools Hub (AIH)', icon: Sparkles, perm: 'ai_tools_access' },
          { id: 'fundraising', label: 'Fundraising & Budget Progress', icon: DollarSign, perm: 'export_reports' },
          { id: 'volunteers', label: 'Volunteer Directory', icon: Users, perm: 'volunteer_assignment' },
          { id: 'constituency-intel', label: 'Constituency Intel', icon: MapPin, perm: 'constituency_crud' },
          { id: 'public-landing', label: 'Public Landing Page', icon: Briefcase, perm: 'public_interface_view' }
        ];
        break;
    }

    // Filter by configured Role Access Control matrix
    return rawItems.filter(item => {
      if (role === 'super_admin') return true;
      if (!item.perm) return true;
      return hasPermission(item.perm);
    });
  };

  const navItems = getNavItems();

  const handleNavClick = (viewId) => {
    setActiveView(viewId);
    if (closeMobileMenu) closeMobileMenu();
  };

  return (
    <>
      {isMobileMenuOpen && (
        <div
          onClick={closeMobileMenu}
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white text-slate-700 flex flex-col justify-between border-r border-slate-200 transition-transform duration-200 ease-in-out ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 overflow-y-auto">
          <div className="flex items-center justify-between mb-4 lg:hidden">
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
          <div className="mb-6 p-3.5 bg-slate-50 rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                {role.replace('_', ' ')} OPERATIONAL MODE
              </span>
            </div>
            <p className="text-xs font-bold text-slate-900 mt-1 truncate">
              {currentUser?.name || 'Campaign Lead'}
            </p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {currentUser?.constituencyName ? `${currentUser.constituencyName} Constituency` : 'National Operations'}
            </p>
          </div>

          {/* Navigation Links Group */}
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Main Navigation
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`relative w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-blue-600 text-white font-bold shadow-xs shadow-blue-500/20 translate-x-0.5'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 active:scale-[0.99]'
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-600'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 animate-pulse ml-2" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Campaign Status */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/50">
          <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
            <span className="font-medium">Election Countdown</span>
            <span className="font-bold text-blue-600">42 Days Left</span>
          </div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <div className="bg-blue-600 h-full w-[65%]" />
          </div>
          <p className="text-[10px] text-slate-400 mt-2 text-center">
            ECI Assembly Schedule 2026
          </p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
