import React from 'react';
import {
  LayoutDashboard,
  User,
  Building,
  Calendar,
  Users,
  CheckSquare,
  BarChart3,
  AlertTriangle,
  DollarSign,
  Sparkles,
  Bell,
  Layers,
  Radio,
  ChevronRight
} from 'lucide-react';

export const CANDIDATE_TABS = [
  { id: 'overview', label: 'Command Center', icon: LayoutDashboard, category: 'Main' },
  { id: 'kpis', label: 'Campaign KPIs', icon: BarChart3, category: 'Main' },
  { id: 'team', label: 'My Campaign Team', icon: Users, category: 'Team' },
  { id: 'managers', label: 'Managers', icon: Users, category: 'Team' },
  { id: 'volunteers', label: 'Volunteers & Booths', icon: Layers, category: 'Team' },
  { id: 'constituency', label: 'Constituency', icon: Building, category: 'Campaign' },
  { id: 'campaign', label: 'Field Schedule', icon: Calendar, category: 'Operations' },
  { id: 'tasks', label: 'Task Center', icon: CheckSquare, category: 'Operations' },
  { id: 'surveys', label: 'Surveys & Intel', icon: BarChart3, category: 'Intelligence' },
  { id: 'issues', label: 'Public Issues', icon: AlertTriangle, category: 'Operations' },
  { id: 'budget', label: 'Budget Tracker', icon: DollarSign, category: 'Finance' },
  { id: 'review', label: 'AI Strategy', icon: Sparkles, category: 'Intelligence' },
  { id: 'profile', label: 'My Profile', icon: User, category: 'Account' }
];

export const CandidateNavigation = ({
  activeTab,
  onSelectTab,
  pendingReviewsCount = 0,
  unreadAlertsCount = 0,
  onOpenAlerts
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-1.5 shadow-2xs overflow-x-auto">
      <div className="flex items-center space-x-1 min-w-max">
        {CANDIDATE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
              <span>{tab.label}</span>

              {tab.id === 'tasks' && pendingReviewsCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                    isActive ? 'bg-amber-400 text-slate-950' : 'bg-amber-500 text-white animate-pulse'
                  }`}
                >
                  {pendingReviewsCount} Review
                </span>
              )}
            </button>
          );
        })}

        {/* Notifications & Live Alerts Trigger */}
        <button
          onClick={onOpenAlerts}
          className="px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer bg-slate-50 hover:bg-amber-50 hover:text-amber-900 text-slate-700 border border-slate-200"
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
    </div>
  );
};
