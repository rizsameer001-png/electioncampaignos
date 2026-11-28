import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { DbStatus } from './DbStatus.jsx';
import { LiveCommandCenter } from './dashboard/LiveCommandCenter.jsx';
import { BatteryAlertBanner } from './dashboard/BatteryAlertBanner.jsx';
import { ReadinessScoreWidget } from './dashboard/widgets/ReadinessScoreWidget.jsx';
import { ActiveVolunteersWidget } from './dashboard/widgets/ActiveVolunteersWidget.jsx';
import { BoothCoverageWidget } from './dashboard/widgets/BoothCoverageWidget.jsx';
import { SentimentScoreWidget } from './dashboard/widgets/SentimentScoreWidget.jsx';
import { UpcomingTasksWidget } from './dashboard/widgets/UpcomingTasksWidget.jsx';
import { BudgetMonitorWidget } from './dashboard/widgets/BudgetMonitorWidget.jsx';
import { FundraisingTracker } from './fundraising/FundraisingTracker.jsx';
import { INITIAL_CAMPAIGN_METRICS } from '../data/mockData.js';
import { getConstituenciesApi } from '../services/api.js';
import {
  subscribeToBatteryAlerts,
  startBatteryTelemetryMonitoring,
  stopBatteryTelemetryMonitoring,
  dispatchPowerBankAssistance,
  dismissBatteryAlert
} from '../services/batteryNotificationService.js';
import { VolunteerBatteryBadge } from './volunteers/VolunteerStatusBadge.jsx';
import {
  Layers,
  Bell,
  Sparkles,
  Plus,
  Activity,
  MapPin,
  FileText,
  BarChart3,
  Users,
  CheckSquare,
  UserCheck,
  DollarSign,
  X,
  BatteryWarning,
  Zap,
  Phone
} from 'lucide-react';

export function DashboardLayout({ setActiveView }) {
  const { currentUser, hasPermission } = useAuth();
  const [activeTab, setActiveTab] = useState('live_center'); // 'live_center' or 'grid_overview'
  const [metrics] = useState(INITIAL_CAMPAIGN_METRICS);

  // Active Constituency loaded from PostgreSQL
  const [activeConstituency, setActiveConstituency] = useState(null);

  useEffect(() => {
    let mounted = true;
    getConstituenciesApi(currentUser?.constituencyName ? { q: currentUser.constituencyName } : {})
      .then((res) => {
        if (!mounted) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        const target = (currentUser?.constituencyName || '').toLowerCase();
        const match = target
          ? list.find((c) => c.name?.toLowerCase().includes(target) || target.includes(c.name?.toLowerCase() || '')) || list[0]
          : list[0];
        setActiveConstituency(match || null);
      })
      .catch(() => {
        if (mounted) setActiveConstituency(null);
      });
    return () => {
      mounted = false;
    };
  }, [currentUser?.constituencyName]);

  // Real-Time Battery Alerts from telemetry service
  const [batteryAlerts, setBatteryAlerts] = useState([]);

  useEffect(() => {
    startBatteryTelemetryMonitoring(6000);
    const unsubscribe = subscribeToBatteryAlerts((alerts) => {
      setBatteryAlerts(alerts);
    });
    return () => {
      unsubscribe();
      stopBatteryTelemetryMonitoring();
    };
  }, []);

  // Tasks state for interactive toggling
  const [tasksList, setTasksList] = useState([
    { id: 't1', title: 'Verify Polling Booth #42-48 Voter Lists', priority: 'Urgent', status: 'Pending', assignee: 'Rajesh Kumar', dueDate: 'Today, 5:00 PM' },
    { id: 't2', title: 'Draft Handloom Weaver Community Speech', priority: 'High', status: 'In Progress', assignee: 'AI Assistant', dueDate: 'Tomorrow, 10:00 AM' },
    { id: 't3', title: 'Coordinate Door-to-Door Canvassing Team in Ward 12', priority: 'Medium', status: 'Pending', assignee: 'Priya Sharma', dueDate: 'Aug 8, 2026' },
    { id: 't4', title: 'File ECI Weekly Expenditure Disclosure Form', priority: 'High', status: 'Completed', assignee: 'Finance Team', dueDate: 'Aug 5, 2026' }
  ]);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);

  // Notifications state
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 'n1', title: 'Booth #14 Captain Checked In', desc: 'Suresh Patel logged 45 new voter surveys.', time: '10 mins ago', unread: true },
    { id: 'n2', title: 'ECI Guideline Update Received', desc: 'New regulations on campaign vehicle permits.', time: '1 hour ago', unread: true },
    { id: 'n3', title: 'Fundraising Goal Milestone', desc: 'Crossed ₹15 Lakhs in community micro-donations.', time: '3 hours ago', unread: true },
    { id: 'n4', title: 'Sentiment Spike Detected', desc: 'Positive reaction (+14%) to Handloom policy speech.', time: '5 hours ago', unread: false }
  ]);

  const totalUnreadCount = notifications.filter((n) => n.unread).length + batteryAlerts.length;

  const markAllNotificationsRead = () => {
    setNotifications(notifications.map((n) => ({ ...n, unread: false })));
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const newTask = {
      id: `t_${Date.now()}`,
      title: newTaskTitle.trim(),
      priority: 'Medium',
      status: 'Pending',
      assignee: currentUser?.name || 'Campaign Lead',
      dueDate: 'Aug 10, 2026'
    };
    setTasksList([newTask, ...tasksList]);
    setNewTaskTitle('');
    setShowAddTaskModal(false);
  };

  // Activity Feed state
  const [activities] = useState([
    { id: 'a1', user: 'Amit Verma (Volunteer)', action: 'Completed survey in Ward 8 (28 responses)', time: '12m ago', icon: CheckSquare, color: 'text-emerald-600 bg-emerald-50' },
    { id: 'a2', user: 'AI Speech Engine', action: 'Generated Hinglish Weaver Community Speech draft', time: '35m ago', icon: Sparkles, color: 'text-blue-600 bg-blue-50' },
    { id: 'a3', user: 'Priya Sharma (Booth Captain)', action: 'Checked in 12 new volunteers for Booth #88', time: '1h ago', icon: UserCheck, color: 'text-purple-600 bg-purple-50' },
    { id: 'a4', user: 'Campaign Treasury', action: 'Logged ₹25,000 donation from Varanasi Traders Guild', time: '2h ago', icon: DollarSign, color: 'text-amber-600 bg-amber-50' }
  ]);

  return (
    <div className="space-y-6">
      {/* Top Sub-Navigation Tabs */}
      <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('live_center')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
              activeTab === 'live_center'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Live Campaign Command Center (LCC)</span>
          </button>

          <button
            onClick={() => setActiveTab('grid_overview')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
              activeTab === 'grid_overview'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Widget Grid & Tasks Overview</span>
          </button>
        </div>

        <div className="px-2">
          <DbStatus compact />
        </div>
      </div>

      {/* REAL-TIME VOLUNTEER BATTERY MONITORING ALERT BANNER (< 15%) */}
      <BatteryAlertBanner setActiveView={setActiveView} />

      {activeTab === 'live_center' ? (
        <LiveCommandCenter setActiveView={setActiveView} />
      ) : (
        <>
          {/* Header Bar & Notification Center */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Layers className="w-6 h-6 text-blue-600" />
            <h1 className="text-xl font-black text-slate-900">Campaign Grid Command Dashboard</h1>
            <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold rounded-full uppercase tracking-wider">
              Live OS
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time telemetry layout for{' '}
            <strong className="text-slate-800">
              {activeConstituency ? `${activeConstituency.name} (${activeConstituency.state})` : (currentUser?.constituencyName || 'Authorized Campaign Scope')}
            </strong>{' '}
            election campaign.
          </p>
        </div>

        {/* Header Right Actions & Notifications Bell */}
        <div className="flex items-center space-x-3 relative">
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 relative transition-colors focus:ring-2 focus:ring-blue-500 outline-hidden"
              title="Campaign Alerts & Notifications"
            >
              <Bell className="w-5 h-5" />
              {totalUnreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-600 text-white font-bold text-[10px] rounded-full flex items-center justify-center animate-pulse">
                  {totalUnreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown Panel */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-4 space-y-3 text-xs">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <div className="flex items-center space-x-2">
                    <Bell className="w-4 h-4 text-blue-600" />
                    <span className="font-bold text-slate-900">Campaign Alert Feed</span>
                    {totalUnreadCount > 0 && (
                      <span className="px-2 py-0.5 bg-rose-100 text-rose-800 font-bold text-[10px] rounded-md">
                        {totalUnreadCount} Unread
                      </span>
                    )}
                  </div>
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-[10px] font-bold text-blue-600 hover:underline"
                  >
                    Mark All Read
                  </button>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {/* High Priority Critical Battery Alerts in Dropdown */}
                  {batteryAlerts.map((bAlert) => (
                    <div
                      key={bAlert.id}
                      className="p-3 rounded-xl border border-rose-300 bg-rose-50/90 text-rose-950 space-y-2"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex items-center space-x-1.5 font-black text-rose-900">
                          <BatteryWarning className="w-4 h-4 text-rose-600 animate-bounce" />
                          <span>Critical Battery ({bAlert.batteryPercentage}%)</span>
                        </div>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-200 text-rose-800">
                          Urgent
                        </span>
                      </div>
                      <p className="text-[11px] text-rose-900 font-medium">
                        Volunteer <strong>{bAlert.name}</strong> at {bAlert.assignedBooth} is reporting low device battery.
                      </p>
                      <div className="flex items-center justify-between pt-1 border-t border-rose-200/80">
                        <span className="font-mono text-[10px] text-rose-700">{bAlert.phone}</span>
                        <div className="flex items-center space-x-1">
                          <button
                            onClick={() => dispatchPowerBankAssistance(bAlert.id)}
                            className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md text-[10px] font-black flex items-center space-x-1"
                          >
                            <Zap className="w-2.5 h-2.5" />
                            <span>Dispatch</span>
                          </button>
                          <button
                            onClick={() => dismissBatteryAlert(bAlert.id)}
                            className="p-1 text-rose-500 hover:text-rose-800 rounded"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 rounded-xl border transition-all ${
                        n.unread
                          ? 'bg-blue-50/50 border-blue-200'
                          : 'bg-slate-50 border-slate-100 opacity-80'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <strong className="text-slate-900 font-bold text-xs">{n.title}</strong>
                        <span className="text-[10px] text-slate-400">{n.time}</span>
                      </div>
                      <p className="text-slate-600 text-[11px] mt-1">{n.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="border-t border-slate-100 pt-2 text-center">
                  <button
                    onClick={() => setShowNotifications(false)}
                    className="text-slate-500 hover:text-slate-800 font-semibold text-[11px]"
                  >
                    Close Alerts Window
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => setActiveView?.('ai-hub')}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-1.5"
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden sm:inline">AI Speech Generator</span>
          </button>

          <button
            onClick={() => setShowAddTaskModal(true)}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Create Task</span>
          </button>
        </div>
      </div>

      {/* CORE DASHBOARD WIDGETS GRID LAYOUT (Tailwind CSS Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Core Widget 1: Readiness Score */}
        <ReadinessScoreWidget score={84} onNavigate={setActiveView} />

        {/* Core Widget 2: Active Volunteers */}
        <ActiveVolunteersWidget count={metrics.volunteersActive} growth={14.2} onNavigate={setActiveView} />

        {/* Core Widget 3: Booth Coverage */}
        <BoothCoverageWidget covered={283} total={320} onNavigate={setActiveView} />

        {/* Core Widget 4: Sentiment Score */}
        <SentimentScoreWidget score={metrics.sentimentScore} weeklyGain={8.4} onNavigate={setActiveView} />
      </div>

      {/* Financial Telemetry: Budget Monitor & Fundraising Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <BudgetMonitorWidget onNavigate={setActiveView} />
        <FundraisingTracker compact={true} />
      </div>

      {/* MAIN CONTENT GRID (2 Columns / 1 Column) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols wide on desktop): Core Widget 5 (Upcoming Tasks) & Quick Action Shortcuts */}
        <div className="lg:col-span-2 space-y-6">
          {/* Core Widget 5: Upcoming Tasks */}
          <UpcomingTasksWidget
            initialTasks={tasksList}
            onAddTask={(newTask) => setTasksList([newTask, ...tasksList])}
          />

          {/* Quick Action Operations */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Quick Campaign Operations</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {hasPermission('ai_tools_access') && (
                <button
                  onClick={() => setActiveView?.('ai-hub')}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50/50 hover:border-blue-300 transition-all text-left group"
                >
                  <div className="flex items-center space-x-2 font-bold text-slate-900 group-hover:text-blue-600">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>Generate Speech</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Draft Hindi/Hinglish rally speeches using Gemini LLM.</p>
                </button>
              )}

              {hasPermission('booth_map_intel') && (
                <button
                  onClick={() => setActiveView?.('constituency-intel')}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50/50 hover:border-blue-300 transition-all text-left group"
                >
                  <div className="flex items-center space-x-2 font-bold text-slate-900 group-hover:text-blue-600">
                    <BarChart3 className="w-4 h-4 text-purple-600" />
                    <span>Constituency Intel</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">View demographic breakdown & ECI historical margins.</p>
                </button>
              )}

              {hasPermission('volunteer_roster') && (
                <button
                  onClick={() => setActiveView?.('volunteers')}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50/50 hover:border-blue-300 transition-all text-left group"
                >
                  <div className="flex items-center space-x-2 font-bold text-slate-900 group-hover:text-blue-600">
                    <Users className="w-4 h-4 text-emerald-600" />
                    <span>Ground Force</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Manage 1,400+ volunteers & booth captain mapping.</p>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column (1 Col wide): Live Ground Feed & Active Constituency Snapshot */}
        <div className="space-y-6">
          {/* Live Activity Feed */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <Activity className="w-4 h-4 text-blue-600" />
                <span>Live Ground Activity Feed</span>
              </h3>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Live Stream Active" />
            </div>

            <div className="space-y-3 text-xs">
              {activities.map((act) => {
                const IconComponent = act.icon;
                return (
                  <div key={act.id} className="flex items-start space-x-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                    <div className={`p-2 rounded-xl shrink-0 ${act.color}`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-900 truncate">{act.user}</p>
                      <p className="text-slate-600 text-[11px] mt-0.5">{act.action}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block">{act.time}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Constituency Profile */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3 text-xs">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-blue-600" />
              <span>{activeConstituency?.name || currentUser?.constituencyName || 'Constituency'} Profile</span>
            </h3>

            <div className="space-y-2 text-slate-700">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">State:</span>
                <span className="font-bold text-slate-900">{activeConstituency?.state || currentUser?.state || 'Unavailable'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Voter Count:</span>
                <span className="font-bold text-slate-900">
                  {activeConstituency?.voterCount != null ? Number(activeConstituency.voterCount).toLocaleString() : 'Unavailable'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Literacy Index:</span>
                <span className="font-bold text-slate-900">
                  {activeConstituency?.literacyRate != null ? `${activeConstituency.literacyRate}%` : 'Unavailable'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Past Winner:</span>
                <span className="font-bold text-blue-700">
                  {activeConstituency?.pastWinnerName
                    ? `${activeConstituency.pastWinnerName}${activeConstituency.pastWinnerParty ? ` (${activeConstituency.pastWinnerParty})` : ''}`
                    : 'Unavailable'}
                </span>
              </div>
            </div>

            {hasPermission('booth_map_intel') && (
              <button
                onClick={() => setActiveView?.('constituency-intel')}
                className="w-full mt-2 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-xl transition-colors text-center block"
              >
                Open Full Intel Module →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Task Creation Modal */}
      {showAddTaskModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">Create Campaign Deliverable</h3>
              <button onClick={() => setShowAddTaskModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Schedule press meet for Weaver Union..."
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden text-xs"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddTaskModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs"
                >
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}

export default DashboardLayout;
