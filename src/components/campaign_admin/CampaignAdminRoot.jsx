import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Target,
  Users,
  Layers,
  CheckSquare,
  Calendar,
  BarChart3,
  AlertTriangle,
  DollarSign,
  Megaphone,
  Bell,
  Clock,
  ChevronDown,
  User,
  ShieldCheck,
  MapPin,
  Flame,
  X,
  ExternalLink,
  Loader2,
  RefreshCw,
  Lock
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  getCampaignAdminDataApi,
  updateCampaignAdminDataApi
} from '../../services/api.js';

import { CampaignAdminDashboardView } from './CampaignAdminDashboardView.jsx';
import { CampaignSetupWizard } from './CampaignSetupWizard.jsx';
import { CampaignPlanView } from './CampaignPlanView.jsx';
import { CampaignProgramsView } from './CampaignProgramsView.jsx';
import { CampaignAdminTasksView } from './CampaignAdminTasksView.jsx';
import { CampaignAdminTeamView } from './CampaignAdminTeamView.jsx';
import { CampaignAdminBoothsView } from './CampaignAdminBoothsView.jsx';
import { CampaignAdminSurveysView } from './CampaignAdminSurveysView.jsx';
import { CampaignAdminIssuesView } from './CampaignAdminIssuesView.jsx';
import { CampaignAdminBudgetView } from './CampaignAdminBudgetView.jsx';
import { CampaignAdminCommunicationView } from './CampaignAdminCommunicationView.jsx';
import { CampaignAdminAlertsView } from './CampaignAdminAlertsView.jsx';
import { CampaignAdminActivityLogView } from './CampaignAdminActivityLogView.jsx';

export const CampaignAdminRoot = ({ onNavigateGlobal }) => {
  const { currentUser, role } = useAuth();

  // Authoritative candidate ID strictly derived from session for non-superadmin
  const authorizedCandidateId = role === 'candidate'
    ? (currentUser?.candidateId || currentUser?.userId || currentUser?.userCode || (currentUser?.id ? String(currentUser.id) : ''))
    : (currentUser?.assignedCandidateId || currentUser?.candidateId || '');

  const isSuper = role === 'super_admin' || role === 'superadmin';

  const [selectedCandidateId, setSelectedCandidateId] = useState(authorizedCandidateId || '');
  const [campaignData, setCampaignData] = useState(null);
  const [availableCandidates, setAvailableCandidates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAlertsDrawerOpen, setIsAlertsDrawerOpen] = useState(false);
  const [isCandidateDropdownOpen, setIsCandidateDropdownOpen] = useState(false);

  // Authoritative data loader from backend
  const loadDashboardData = async (targetCandId) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      // For ordinary candidates, strictly rely on backend session scope (pass undefined);
      // for superadmin, allow passing target candidate scope
      const candScope = isSuper ? (targetCandId || undefined) : undefined;
      const res = await getCampaignAdminDataApi(candScope);
      if (res && res.code === 'CAMPAIGN_MISSING') {
        setCampaignData(null);
        setLoadError('CAMPAIGN_MISSING');
      } else if (res && res.success && res.data) {
        setCampaignData(res.data);
        setAvailableCandidates(res.availableCandidates || []);
        if (res.data.candidate?.id) {
          setSelectedCandidateId(res.data.candidate.id);
        }
      } else {
        throw new Error(res?.error || 'Failed to retrieve authoritative campaign data');
      }
    } catch (err) {
      console.error('[CampaignAdminRoot] Error loading authoritative data:', err);
      if (err.status === 409 || err.code === 'CAMPAIGN_MISSING' || (err.message && err.message.includes('CAMPAIGN_MISSING'))) {
        setCampaignData(null);
        setLoadError('CAMPAIGN_MISSING');
      } else {
        setLoadError(err.message || 'Error loading campaign admin data');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData(isSuper ? authorizedCandidateId : undefined);
  }, [authorizedCandidateId, isSuper]);

  // Synchronize when campaign candidate changes (SuperAdmin only)
  const handleSelectCandidate = (candidateId) => {
    if (!isSuper) return; // Non-superadmin cannot switch candidate scope
    setSelectedCandidateId(candidateId);
    setIsCandidateDropdownOpen(false);
    loadDashboardData(candidateId);
  };

  const handleUpdateCampaign = (updatedFields) => {
    if (!campaignData) return;
    const updated = { ...campaignData, ...updatedFields };
    setCampaignData(updated);
    updateCampaignAdminDataApi({
      candidateId: campaignData.candidate?.id,
      ...updatedFields
    }).catch(err => console.warn('[Campaign Admin Update Note]', err.message));
  };

  const handleAddObjective = (newObj) => {
    if (!campaignData) return;
    const updatedObjs = [newObj, ...(campaignData.objectives || [])];
    handleUpdateCampaign({ objectives: updatedObjs });
  };

  const handleAddProgram = (newProg) => {
    if (!campaignData) return;
    const updatedProgs = [newProg, ...(campaignData.programs || [])];
    const newUpcoming = (campaignData.metrics?.programsUpcoming || 0) + 1;
    handleUpdateCampaign({
      programs: updatedProgs,
      metrics: { ...campaignData.metrics, programsUpcoming: newUpcoming }
    });
  };

  const handleAddTask = (newTask) => {
    if (!campaignData) return;
    const updatedTasks = [newTask, ...(campaignData.tasks || [])];
    const newPending = (campaignData.metrics?.pendingTasksCount || 0) + 1;
    handleUpdateCampaign({
      tasks: updatedTasks,
      metrics: { ...campaignData.metrics, pendingTasksCount: newPending }
    });
  };

  if (isLoading && !campaignData) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center space-y-4 shadow-2xs">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <h3 className="font-bold text-slate-900 text-lg">Loading Authoritative Campaign Operations...</h3>
        <p className="text-slate-500 text-xs">Querying PostgreSQL scoped campaign, candidate & constituency records</p>
      </div>
    );
  }

  if (loadError === 'CAMPAIGN_MISSING' || (loadError && String(loadError).includes('CAMPAIGN_MISSING'))) {
    return (
      <div className="p-8 max-w-2xl mx-auto my-12 bg-amber-50 border border-amber-200 rounded-2xl text-center shadow-sm">
        <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-amber-900 mb-2 tracking-wide uppercase">MISSING CAMPAIGN</h2>
        <p className="text-amber-800 text-sm max-w-md mx-auto mb-4 leading-relaxed font-medium">
          No campaign is assigned to this candidate. Please contact your administrator to verify campaign assignment.
        </p>
        <button
          onClick={() => loadDashboardData(authorizedCandidateId)}
          className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-xs inline-flex items-center gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry Verification
        </button>
      </div>
    );
  }

  if (loadError && !campaignData) {
    return (
      <div className="p-8 bg-rose-50 border border-rose-200 rounded-2xl text-center space-y-3 max-w-xl mx-auto my-12">
        <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="font-black text-rose-900 text-base">Campaign Access Restricted</h3>
        <p className="text-rose-700 text-xs">{loadError}</p>
        <button
          onClick={() => loadDashboardData(authorizedCandidateId)}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  if (!campaignData) {
    return null;
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'setup', label: 'Campaign Setup', icon: Sparkles, badge: `${campaignData.setupProgress}%` },
    { id: 'plan', label: 'Campaign Plan', icon: Target },
    { id: 'team', label: 'Team', icon: Users },
    { id: 'booths', label: 'Booths', icon: Layers },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: campaignData.metrics?.pendingTasksCount },
    { id: 'programs', label: 'Programs', icon: Calendar, badge: campaignData.metrics?.programsUpcoming },
    { id: 'surveys', label: 'Surveys', icon: BarChart3 },
    { id: 'issues', label: 'Issues', icon: AlertTriangle, badge: '3', badgeColor: 'rose' },
    { id: 'budget', label: 'Budget', icon: DollarSign },
    { id: 'communication', label: 'Communication', icon: Megaphone },
    { id: 'alerts', label: 'Alerts', icon: Bell, badge: campaignData.issuesAndAlerts?.length, badgeColor: 'amber' },
    { id: 'activity_log', label: 'Activity Log', icon: Clock }
  ];

  return (
    <div className="space-y-6">
      {/* Top Bar with Authoritative Context */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Left: Title & Subtitle */}
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Campaign Admin Dashboard
              </h1>
              <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-black uppercase tracking-wider rounded-md">
                Admin OS
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Welcome, <strong className="text-slate-800 font-bold">{currentUser?.name || campaignData.candidate?.name || 'Authorized User'}</strong> — {
                currentUser?.role === 'candidate' ? 'Candidate Command' :
                currentUser?.role === 'super_admin' ? 'Super Admin HQ' :
                'Campaign Admin'
              } {campaignData.manager?.name ? `• Lead Manager: ${campaignData.manager.name}` : ''}
            </p>
          </div>

          {/* Right: Candidate Context Switcher & Alerts */}
          <div className="flex items-center space-x-3">
            {/* Candidate Context Dropdown / Indicator */}
            <div className="relative">
              <button
                onClick={() => {
                  if (isSuper) {
                    setIsCandidateDropdownOpen(!isCandidateDropdownOpen);
                  }
                }}
                className={`flex items-center space-x-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 transition-colors ${
                  isSuper ? 'hover:bg-slate-100 cursor-pointer' : 'cursor-default'
                }`}
                title={isSuper ? 'Switch candidate campaign (Super Admin)' : 'Authoritative Scoped Identity'}
              >
                <img
                  src={campaignData.candidate?.avatar}
                  alt={campaignData.candidate?.name}
                  className="w-5 h-5 rounded-full object-cover border border-slate-300"
                />
                <span className="hidden sm:inline">{campaignData.candidate?.name} ({campaignData.constituency?.name})</span>
                <span className="sm:hidden">{campaignData.constituency?.name}</span>
                {isSuper ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-emerald-500" title="Authoritative Scope Locked" />
                )}
              </button>

              {isCandidateDropdownOpen && isSuper && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-50 text-xs space-y-1 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Select Active Candidate (PostgreSQL)
                  </div>
                  {availableCandidates.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleSelectCandidate(p.id)}
                      className={`w-full p-2.5 rounded-xl text-left flex items-center space-x-3 cursor-pointer transition-colors ${
                        campaignData.candidate?.id === p.id
                          ? 'bg-blue-50 text-blue-900 border border-blue-200'
                          : 'hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xs shrink-0">
                        {p.name ? p.name[0] : 'C'}
                      </div>
                      <div className="truncate">
                        <div className="font-bold truncate">{p.name}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {p.constituency} • {p.party}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Refresh live data button */}
            <button
              onClick={() => loadDashboardData(selectedCandidateId)}
              className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              title="Refresh Live PostgreSQL Data"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            {/* Alerts Notification Button with Badge */}
            <button
              onClick={() => setIsAlertsDrawerOpen(!isAlertsDrawerOpen)}
              className="relative p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-700 hover:text-slate-900 transition-colors cursor-pointer"
              title="Campaign Alerts"
            >
              <Bell className="w-4 h-4" />
              {campaignData.issuesAndAlerts?.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white font-black text-[9px] rounded-full flex items-center justify-center">
                  {campaignData.issuesAndAlerts.length}
                </span>
              )}
            </button>

            {/* User Profile Avatar */}
            <div className="flex items-center space-x-1.5 p-1.5 bg-slate-50 rounded-xl border border-slate-200">
              <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                {(currentUser?.name || campaignData.candidate?.name || 'U')[0]}
              </div>
            </div>
          </div>
        </div>


        {/* Horizontal Navigation Menu for Campaign Admin */}
        <div className="flex items-center space-x-1 overflow-x-auto pt-4 mt-3 border-t border-slate-100 text-xs no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-2 rounded-xl font-bold whitespace-nowrap cursor-pointer transition-all flex items-center space-x-1.5 shrink-0 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.badgeColor === 'rose'
                        ? 'bg-rose-100 text-rose-800'
                        : item.badgeColor === 'amber'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main View Area */}
      <div className="min-h-[500px]">
        {activeTab === 'dashboard' && (
          <CampaignAdminDashboardView
            campaign={campaignData}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenCreateTask={() => setActiveTab('tasks')}
            onOpenCreateProgram={() => setActiveTab('programs')}
            onOpenAddObjective={() => setActiveTab('plan')}
          />
        )}

        {activeTab === 'setup' && (
          <CampaignSetupWizard
            campaign={campaignData}
            onUpdateCampaign={handleUpdateCampaign}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'plan' && (
          <CampaignPlanView
            campaign={campaignData}
            onAddObjective={handleAddObjective}
            onUpdateObjective={handleUpdateCampaign}
          />
        )}

        {activeTab === 'team' && (
          <CampaignAdminTeamView campaign={campaignData} onNavigateGlobal={onNavigateGlobal} />
        )}

        {activeTab === 'booths' && (
          <CampaignAdminBoothsView campaign={campaignData} onNavigateGlobal={onNavigateGlobal} />
        )}

        {activeTab === 'tasks' && (
          <CampaignAdminTasksView
            campaign={campaignData}
            onAddTask={handleAddTask}
            onUpdateTask={handleUpdateCampaign}
          />
        )}

        {activeTab === 'programs' && (
          <CampaignProgramsView
            campaign={campaignData}
            onAddProgram={handleAddProgram}
            onUpdateProgram={handleUpdateCampaign}
          />
        )}

        {activeTab === 'surveys' && (
          <CampaignAdminSurveysView campaign={campaignData} />
        )}

        {activeTab === 'issues' && (
          <CampaignAdminIssuesView campaign={campaignData} />
        )}

        {activeTab === 'budget' && (
          <CampaignAdminBudgetView campaign={campaignData} />
        )}

        {activeTab === 'communication' && (
          <CampaignAdminCommunicationView campaign={campaignData} />
        )}

        {activeTab === 'alerts' && (
          <CampaignAdminAlertsView
            campaign={campaignData}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'activity_log' && (
          <CampaignAdminActivityLogView campaign={campaignData} />
        )}
      </div>

      {/* Alerts Drawer Slide-over / Modal */}
      {isAlertsDrawerOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-end z-50 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md h-full shadow-2xl p-6 space-y-4 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <Bell className="w-4 h-4 text-amber-600" />
                <span>Urgent Campaign Alerts</span>
              </h3>
              <button
                onClick={() => setIsAlertsDrawerOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {campaignData.issuesAndAlerts?.map((alert) => (
                <div
                  key={alert.id}
                  onClick={() => {
                    setIsAlertsDrawerOpen(false);
                    setActiveTab(alert.linkTab || 'dashboard');
                  }}
                  className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl cursor-pointer hover:bg-amber-100/60 transition-colors"
                >
                  <div className="text-xs font-bold text-amber-900 flex items-start space-x-2">
                    <span className="text-amber-600">⚠</span>
                    <span>{alert.text}</span>
                  </div>
                  <div className="text-[11px] text-amber-700 font-medium mt-1">
                    Category: {alert.category} • Severity: {alert.severity}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
