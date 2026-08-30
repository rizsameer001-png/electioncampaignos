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
  ChevronRight
} from 'lucide-react';

export const CANDIDATE_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'constituency', label: 'Constituency', icon: Building },
  { id: 'campaign', label: 'Campaign', icon: Calendar },
  { id: 'managers', label: 'Campaign Managers', icon: Users },
  { id: 'volunteers', label: 'Volunteers', icon: Layers },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'surveys', label: 'Surveys', icon: BarChart3 },
  { id: 'issues', label: 'Issues', icon: AlertTriangle },
  { id: 'budget', label: 'Budget', icon: DollarSign },
  { id: 'review', label: 'Campaign Review', icon: Sparkles }
];

export const CandidateNavigation = ({
  activeTab,
  onSelectTab,
  pendingReviewsCount = 0,
  unreadAlertsCount = 0,
  onOpenAlerts
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-2xs overflow-x-auto">
      <div className="flex items-center space-x-1.5 min-w-max">
        {CANDIDATE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>

              {tab.id === 'tasks' && pendingReviewsCount > 0 && (
                <span
                  className={`w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center ${
                    isActive ? 'bg-white text-blue-700' : 'bg-amber-500 text-white'
                  }`}
                >
                  {pendingReviewsCount}
                </span>
              )}
            </button>
          );
        })}

        {/* Notifications Button */}
        <button
          onClick={onOpenAlerts}
          className="px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer bg-slate-50 hover:bg-amber-50 hover:text-amber-800 text-slate-700 border border-slate-200"
        >
          <Bell className="w-4 h-4 text-amber-500" />
          <span>Notifications</span>
          {unreadAlertsCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black flex items-center justify-center">
              {unreadAlertsCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
