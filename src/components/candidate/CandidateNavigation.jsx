import React, { useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  User,
  Building,
  Calendar,
  Users,
  CheckSquare,
  BarChart3,
  Bell,
  Sparkles,
  Radio,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export const CANDIDATE_TABS = [
  { id: 'overview', label: 'Live Command Center', icon: LayoutDashboard },
  { id: 'tasks', label: 'Tasks & Assignments', icon: CheckSquare },
  { id: 'team', label: 'Campaign Team', icon: Users },
  { id: 'campaign', label: 'Campaign Activities', icon: Calendar },
  { id: 'telemetry', label: 'Field Telemetry', icon: Radio },
  { id: 'review', label: 'Reports & Review', icon: Sparkles },
  { id: 'kpis', label: 'Performance', icon: BarChart3 },
  { id: 'constituency', label: 'Constituency', icon: Building },
  { id: 'profile', label: 'My Profile', icon: User }
];

export const CandidateNavigation = ({
  activeTab,
  onSelectTab,
  pendingReviewsCount = 0,
  unreadAlertsCount = 0,
  onOpenAlerts
}) => {
  const scrollContainerRef = useRef(null);
  const activeTabRef = useRef(null);

  useEffect(() => {
    if (activeTabRef.current && scrollContainerRef.current) {
      activeTabRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'nearest',
        block: 'nearest'
      });
    }
  }, [activeTab]);

  const scrollByAmount = (offset) => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  return (
    <div className="relative flex items-center bg-white rounded-2xl border border-slate-200/90 p-1.5 shadow-2xs">
      <button
        onClick={() => scrollByAmount(-200)}
        className="hidden md:flex items-center justify-center w-7 h-7 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-500 border border-slate-200 shrink-0 mr-1 cursor-pointer transition-colors"
        title="Scroll left"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div
        ref={scrollContainerRef}
        className="flex items-center space-x-1.5 overflow-x-auto scroll-smooth whitespace-nowrap scrollbar-thin scrollbar-thumb-slate-200 flex-1 py-0.5"
      >
        {CANDIDATE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={isActive ? activeTabRef : null}
              onClick={() => onSelectTab(tab.id)}
              className={`relative px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center space-x-2 shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-slate-50 text-slate-900 shadow-2xs font-black'
                  : 'text-slate-600 hover:bg-slate-50/80 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 transition-colors ${isActive ? 'text-blue-600' : 'text-slate-500'}`} />
              <span>{tab.label}</span>

              {tab.id === 'tasks' && pendingReviewsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-amber-500 text-white animate-pulse">
                  {pendingReviewsCount} Review
                </span>
              )}

              {isActive && (
                <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-blue-600 rounded-full shadow-2xs transition-all duration-200" />
              )}
            </button>
          );
        })}

        {/* Notifications & Live Alerts Trigger */}
        <button
          onClick={onOpenAlerts}
          className="relative px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center space-x-1.5 cursor-pointer bg-slate-50 hover:bg-amber-50 hover:text-amber-900 text-slate-700 border border-slate-200/80 shrink-0"
        >
          <Bell className="w-3.5 h-3.5 text-amber-500" />
          <span>Alerts</span>
          {unreadAlertsCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center animate-pulse">
              {unreadAlertsCount}
            </span>
          )}
        </button>
      </div>

      <button
        onClick={() => scrollByAmount(200)}
        className="hidden md:flex items-center justify-center w-7 h-7 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-500 border border-slate-200 shrink-0 ml-1 cursor-pointer transition-colors"
        title="Scroll right"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
};

export default CandidateNavigation;
