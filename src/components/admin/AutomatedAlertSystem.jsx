import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Zap,
  Users,
  Target,
  TrendingDown,
  Clock,
  ChevronRight,
  Sliders,
  Bell,
  Send,
  ShieldAlert,
  Filter,
  Search,
  X,
  Check,
  Settings,
  Flame,
  UserX,
  Layers,
  ArrowUpRight,
  MessageSquare,
  Sparkles,
  BarChart2,
  Building
} from 'lucide-react';

export function AutomatedAlertSystem({ onNavigate }) {
  // Core Alert State
  const [alerts, setAlerts] = useState([
    {
      id: 'alt_001',
      title: 'Critically Low Volunteer Field Activity',
      category: 'volunteer',
      severity: 'critical',
      constituency: 'Varanasi Central (UP)',
      assignedAdmin: 'Amit Verma',
      description: 'Active daily volunteer field check-ins dropped by 58% over the last 48 hours. Field canvassing in 12 swing wards is stalled.',
      currentValue: '14 active vols',
      targetValue: '35 target vols',
      deficit: '-58%',
      timestamp: '12 mins ago',
      status: 'active',
      recommendedAction: 'Send automated WhatsApp mobilization nudge to Varanasi field captain force & dispatch backup volunteer cohort.'
    },
    {
      id: 'alt_002',
      title: 'Missed Weekly Door-to-Door Outreach Target',
      category: 'targets',
      severity: 'critical',
      constituency: 'Gorakhpur Urban (UP)',
      assignedAdmin: 'Suresh Raina',
      description: 'Campaign reached only 2,900 households against the weekly milestone of 5,000 households (38% deficit). Election is 18 days away.',
      currentValue: '2,900 contacts',
      targetValue: '5,000 contacts',
      deficit: '-42%',
      timestamp: '45 mins ago',
      status: 'active',
      recommendedAction: 'Re-align booth canvassing schedules and assign 10 additional volunteers from neighbouring rural wards.'
    },
    {
      id: 'alt_003',
      title: 'Unassigned Swing Polling Booths Deficit',
      category: 'booth',
      severity: 'warning',
      constituency: 'Lucknow West (UP)',
      assignedAdmin: 'Vikram Malhotra',
      description: '18 high-priority swing polling booths have zero assigned Booth Captains. High risk of unmonitored voter sentiment on polling day.',
      currentValue: '42 / 60 booths',
      targetValue: '60 / 60 booths',
      deficit: '18 unassigned',
      timestamp: '2 hours ago',
      status: 'active',
      recommendedAction: 'Open Booth Mapping module to auto-assign top-performing local volunteers as Booth Captains.'
    },
    {
      id: 'alt_004',
      title: 'AI Token Budget Usage Spike (94%)',
      category: 'ai',
      severity: 'warning',
      constituency: 'Wayanad (KL)',
      assignedAdmin: 'Dr. Ananya Verma',
      description: 'Candidate campaign consumed 47,000 out of 50,000 daily allocated AI tokens due to heavy speech synthesis generation.',
      currentValue: '47,000 tokens',
      targetValue: '50,000 tokens',
      deficit: '94% limit',
      timestamp: '3 hours ago',
      status: 'active',
      recommendedAction: 'Review AI usage breakdown or temporarily upgrade daily token quota from Superadmin controls.'
    },
    {
      id: 'alt_005',
      title: 'High-Intent Voter Leads Uncontacted Backlog',
      category: 'targets',
      severity: 'warning',
      constituency: 'South Delhi (DL)',
      assignedAdmin: 'Amit Verma',
      description: '85 high-intent voter inquiry leads generated from social media surveys remain pending contact for over 48 hours.',
      currentValue: '85 pending leads',
      targetValue: '< 15 max allowed',
      deficit: '+70 delayed',
      timestamp: '5 hours ago',
      status: 'active',
      recommendedAction: 'Directly assign unassigned leads to active tele-calling volunteer team in Delhi.'
    },
    {
      id: 'alt_006',
      title: 'Delayed Daily Attendance Reporting',
      category: 'volunteer',
      severity: 'info',
      constituency: 'Baramati (MH)',
      assignedAdmin: 'Campaign Admin Team',
      description: 'Daily field attendance logs missing for 2 consecutive shifts. Field coordinator has not submitted check-in sheets.',
      currentValue: '2 shifts missed',
      targetValue: '100% daily log',
      deficit: 'Missing logs',
      timestamp: '1 day ago',
      status: 'resolved',
      resolvedBy: 'System Auto-Resolved',
      recommendedAction: 'Request manual supervisor sync or verify geolocation check-in status.'
    }
  ]);

  // Filters & State
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSeverity, setSelectedSeverity] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('active');
  const [searchQuery, setSearchQuery] = useState('');

  // Auto-Scan State
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);

  // Modals & Panels
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [selectedAlertForAction, setSelectedAlertForAction] = useState(null);
  const [actionNotice, setActionNotice] = useState(null);

  // Configurable Alert Rules Thresholds
  const [rules, setRules] = useState({
    volunteerDropThreshold: 30, // % drop
    targetDeficitThreshold: 25, // % missed
    aiQuotaWarningThreshold: 85, // % limit
    unassignedBoothDays: 7, // days before election
    autoSendWhatsappNudge: true,
    autoEmailAdmin: true
  });

  const showNotification = (msg, type = 'success') => {
    setActionNotice({ msg, type });
    setTimeout(() => setActionNotice(null), 4000);
  };

  // Trigger Manual Scan Simulation
  const handleRunAutoScan = () => {
    setIsScanning(true);
    setScanProgress(15);

    const interval = setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 90) {
          clearInterval(interval);
          return 100;
        }
        return prev + 25;
      });
    }, 250);

    setTimeout(() => {
      setIsScanning(false);
      setScanProgress(0);

      // Simulate finding a new issue during scan if needed
      const hasFreshAlert = alerts.some((a) => a.id === 'alt_007');
      if (!hasFreshAlert) {
        const freshAlert = {
          id: 'alt_007',
          title: 'Automated Flag: Sudden Door-to-Door Canvassing Drop',
          category: 'targets',
          severity: 'critical',
          constituency: 'Gorakhpur Rural (UP)',
          assignedAdmin: 'Suresh Raina',
          description: 'Automated telemetry detected zero new canvassing logs recorded in Sector 4 for over 6 hours.',
          currentValue: '0 logs / 6 hrs',
          targetValue: '120 logs / shift',
          deficit: '-100%',
          timestamp: 'Just now (Auto-Scan)',
          status: 'active',
          recommendedAction: 'Check on ground volunteer team or dispatch automated field audit request.'
        };
        setAlerts((prev) => [freshAlert, ...prev]);
        showNotification('⚡ Auto-Scan completed across 104 active campaigns: 1 NEW critical issue flagged!', 'warning');
      } else {
        showNotification('✅ Auto-Scan completed across 104 active campaigns: All thresholds evaluated.', 'success');
      }
    }, 1200);
  };

  // Resolve Alert
  const handleResolveAlert = (alertId) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId
          ? { ...a, status: 'resolved', resolvedBy: 'Admin (Manual Action)', timestamp: 'Just now' }
          : a
      )
    );
    showNotification('✅ Issue marked as Resolved and logged in campaign audit trail.');
    if (selectedAlertForAction?.id === alertId) {
      setSelectedAlertForAction(null);
    }
  };

  // Snooze Alert
  const handleSnoozeAlert = (alertId) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId
          ? { ...a, status: 'snoozed', timestamp: 'Snoozed for 24h' }
          : a
      )
    );
    showNotification('💤 Alert snoozed for 24 hours.', 'info');
    if (selectedAlertForAction?.id === alertId) {
      setSelectedAlertForAction(null);
    }
  };

  // Dispatch Nudge / Action
  const handleDispatchNudge = (alert) => {
    showNotification(
      `📲 Automated Nudge sent via WhatsApp & Email to Admin "${alert.assignedAdmin}" (${alert.constituency})!`,
      'success'
    );
    // Automatically shift status to 'investigating'
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alert.id ? { ...a, status: 'investigating' } : a
      )
    );
    setSelectedAlertForAction(null);
  };

  // Filtered Alerts Calculation
  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      const matchesCategory =
        selectedCategory === 'all' || a.category === selectedCategory;
      const matchesSeverity =
        selectedSeverity === 'all' || a.severity === selectedSeverity;
      const matchesStatus =
        selectedStatus === 'all' || a.status === selectedStatus;

      const q = searchQuery.toLowerCase();
      const matchesSearch =
        a.title.toLowerCase().includes(q) ||
        a.constituency.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.assignedAdmin.toLowerCase().includes(q);

      return matchesCategory && matchesSeverity && matchesStatus && matchesSearch;
    });
  }, [alerts, selectedCategory, selectedSeverity, selectedStatus, searchQuery]);

  // Statistics Summary
  const stats = useMemo(() => {
    const critical = alerts.filter((a) => a.status === 'active' && a.severity === 'critical').length;
    const warning = alerts.filter((a) => a.status === 'active' && a.severity === 'warning').length;
    const info = alerts.filter((a) => a.status === 'active' && a.severity === 'info').length;
    const activeTotal = alerts.filter((a) => a.status === 'active' || a.status === 'investigating').length;
    const resolved = alerts.filter((a) => a.status === 'resolved').length;

    return { critical, warning, info, activeTotal, resolved };
  }, [alerts]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
      {/* Header Banner & Live Scanner Trigger */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-rose-100 text-rose-700 rounded-xl relative">
              <ShieldAlert className="w-6 h-6" />
              {stats.critical > 0 && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-600 border-2 border-white rounded-full animate-ping" />
              )}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-bold text-slate-900">Automated Campaign Issue & Alert Monitor</h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 uppercase tracking-wider flex items-center space-x-1">
                  <Zap className="w-3 h-3 text-rose-600 fill-rose-600" />
                  <span>Real-time Sentinel</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Automated detection of low volunteer activity, missed voter contact targets, unassigned polling booths & AI quota spikes.
              </p>
            </div>
          </div>
        </div>

        {/* Control Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowConfigModal(true)}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-all border border-slate-200 flex items-center space-x-1.5"
          >
            <Sliders className="w-3.5 h-3.5 text-slate-600" />
            <span>Configure Rule Thresholds</span>
          </button>

          <button
            onClick={handleRunAutoScan}
            disabled={isScanning}
            className={`px-4 py-2 text-xs font-bold rounded-xl shadow-xs transition-all flex items-center space-x-2 ${
              isScanning
                ? 'bg-purple-200 text-purple-800 cursor-wait'
                : 'bg-purple-600 hover:bg-purple-700 text-white'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            <span>{isScanning ? 'Scanning Telemetry...' : 'Run Auto-Scan Now'}</span>
          </button>
        </div>
      </div>

      {/* Auto-Scan Progress Bar Overlay */}
      {isScanning && (
        <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 space-y-2 animate-in fade-in">
          <div className="flex justify-between items-center text-xs font-bold text-purple-900">
            <span className="flex items-center space-x-1.5">
              <Sparkles className="w-4 h-4 text-purple-600 animate-spin" />
              <span>Analyzing ground activity, volunteer check-in logs & voter target velocity across 104 campaigns...</span>
            </span>
            <span>{scanProgress}%</span>
          </div>
          <div className="w-full bg-purple-200 h-2 rounded-full overflow-hidden">
            <div
              className="bg-purple-600 h-full transition-all duration-300 rounded-full"
              style={{ width: `${scanProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Notification Toast */}
      {actionNotice && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between shadow-xs ${
            actionNotice.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : actionNotice.type === 'info'
              ? 'bg-blue-50 border-blue-200 text-blue-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionNotice.msg}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Overview Metric Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
        <button
          onClick={() => { setSelectedSeverity('critical'); setSelectedStatus('active'); }}
          className={`p-3 rounded-xl border transition-all text-left ${
            selectedSeverity === 'critical' && selectedStatus === 'active'
              ? 'bg-rose-100 border-rose-300 shadow-xs'
              : 'bg-rose-50/70 border-rose-200 hover:bg-rose-100/50'
          }`}
        >
          <div className="flex justify-between items-center text-rose-700 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Critical Issues</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-xl font-black text-rose-900">{stats.critical}</p>
          <span className="text-[10px] font-semibold text-rose-700">Immediate Action Required</span>
        </button>

        <button
          onClick={() => { setSelectedSeverity('warning'); setSelectedStatus('active'); }}
          className={`p-3 rounded-xl border transition-all text-left ${
            selectedSeverity === 'warning' && selectedStatus === 'active'
              ? 'bg-amber-100 border-amber-300 shadow-xs'
              : 'bg-amber-50/70 border-amber-200 hover:bg-amber-100/50'
          }`}
        >
          <div className="flex justify-between items-center text-amber-800 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Warning Flags</span>
            <AlertCircle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-xl font-black text-amber-900">{stats.warning}</p>
          <span className="text-[10px] font-semibold text-amber-800">Target / Quota Lags</span>
        </button>

        <button
          onClick={() => { setSelectedSeverity('all'); setSelectedStatus('active'); }}
          className={`p-3 rounded-xl border transition-all text-left ${
            selectedSeverity === 'all' && selectedStatus === 'active'
              ? 'bg-purple-100 border-purple-300 shadow-xs'
              : 'bg-purple-50/70 border-purple-200 hover:bg-purple-100/50'
          }`}
        >
          <div className="flex justify-between items-center text-purple-800 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Total Active Flags</span>
            <Flame className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-xl font-black text-purple-900">{stats.activeTotal}</p>
          <span className="text-[10px] font-semibold text-purple-800">Across 104 Constituencies</span>
        </button>

        <button
          onClick={() => { setSelectedStatus('resolved'); setSelectedSeverity('all'); }}
          className={`p-3 rounded-xl border transition-all text-left ${
            selectedStatus === 'resolved'
              ? 'bg-emerald-100 border-emerald-300 shadow-xs'
              : 'bg-emerald-50/70 border-emerald-200 hover:bg-emerald-100/50'
          }`}
        >
          <div className="flex justify-between items-center text-emerald-800 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Resolved Issues</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-black text-emerald-900">{stats.resolved}</p>
          <span className="text-[10px] font-semibold text-emerald-800">Cleared by Admin</span>
        </button>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-left">
          <div className="flex justify-between items-center text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Automated Rules</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-xl font-black text-slate-900">6 Rules Active</p>
          <span className="text-[10px] font-semibold text-slate-500">24/7 Telemetry Checks</span>
        </div>
      </div>

      {/* Filter & Category Controls */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-bold text-slate-600">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedCategory === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              All Categories
            </button>
            <button
              onClick={() => setSelectedCategory('volunteer')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1 ${
                selectedCategory === 'volunteer'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Volunteer Activity</span>
            </button>
            <button
              onClick={() => setSelectedCategory('targets')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1 ${
                selectedCategory === 'targets'
                  ? 'bg-white text-purple-700 shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>Target Lags</span>
            </button>
            <button
              onClick={() => setSelectedCategory('booth')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1 ${
                selectedCategory === 'booth'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              <Building className="w-3.5 h-3.5" />
              <span>Booth Coverage</span>
            </button>
            <button
              onClick={() => setSelectedCategory('ai')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1 ${
                selectedCategory === 'ai'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>AI & Quotas</span>
            </button>
          </div>

          {/* Search Box & Status Select */}
          <div className="flex items-center space-x-2 w-full md:w-auto text-xs">
            <div className="relative flex-1 md:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search alerts by constituency, issue..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="p-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs outline-hidden"
            >
              <option value="active">Active Issues</option>
              <option value="investigating">In Investigation</option>
              <option value="resolved">Resolved</option>
              <option value="snoozed">Snoozed</option>
              <option value="all">All Statuses</option>
            </select>
          </div>
        </div>
      </div>

      {/* Alert Cards List */}
      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs font-medium space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="font-bold text-slate-800 text-sm">No campaign issue flags found!</p>
            <p className="text-slate-500 max-w-md mx-auto">
              All campaigns are operating within defined volunteer activity and outreach target parameters.
            </p>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const isCritical = alert.severity === 'critical';
            const isWarning = alert.severity === 'warning';
            const isResolved = alert.status === 'resolved';

            return (
              <div
                key={alert.id}
                className={`p-4 rounded-2xl border transition-all ${
                  isResolved
                    ? 'bg-slate-50 border-slate-200 opacity-75'
                    : isCritical
                    ? 'bg-rose-50/40 border-rose-200 hover:border-rose-300'
                    : isWarning
                    ? 'bg-amber-50/30 border-amber-200 hover:border-amber-300'
                    : 'bg-blue-50/30 border-blue-200'
                }`}
              >
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
                  {/* Title & Metadata */}
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {/* Severity Badge */}
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider flex items-center space-x-1 border ${
                          isCritical
                            ? 'bg-rose-100 text-rose-800 border-rose-200'
                            : isWarning
                            ? 'bg-amber-100 text-amber-900 border-amber-200'
                            : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        {isCritical ? (
                          <AlertTriangle className="w-3 h-3 text-rose-600" />
                        ) : (
                          <AlertCircle className="w-3 h-3 text-amber-600" />
                        )}
                        <span>{alert.severity}</span>
                      </span>

                      {/* Constituency Badge */}
                      <span className="font-bold text-slate-800 bg-white border border-slate-200 px-2.5 py-0.5 rounded-lg text-[11px]">
                        📍 {alert.constituency}
                      </span>

                      {/* Admin Tag */}
                      <span className="text-[11px] text-slate-500 font-semibold">
                        Admin: <strong className="text-slate-800">{alert.assignedAdmin}</strong>
                      </span>

                      <span className="text-[10px] text-slate-400 font-bold ml-auto sm:ml-0 flex items-center space-x-1">
                        <Clock className="w-3 h-3" />
                        <span>{alert.timestamp}</span>
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                      <span>{alert.title}</span>
                    </h3>

                    <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                      {alert.description}
                    </p>

                    {/* Deficit / Target Metric Comparison */}
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                      <div className="px-2.5 py-1 bg-white rounded-lg border border-slate-200 font-medium">
                        <span className="text-slate-400 text-[10px] uppercase font-bold block">Current Telemetry</span>
                        <span className="font-extrabold text-slate-900">{alert.currentValue}</span>
                      </div>

                      <div className="px-2.5 py-1 bg-white rounded-lg border border-slate-200 font-medium">
                        <span className="text-slate-400 text-[10px] uppercase font-bold block">Target Benchmark</span>
                        <span className="font-bold text-slate-700">{alert.targetValue}</span>
                      </div>

                      <div className={`px-2.5 py-1 rounded-lg border font-bold text-xs ${
                        isCritical ? 'bg-rose-100 text-rose-800 border-rose-200' : 'bg-amber-100 text-amber-900 border-amber-200'
                      }`}>
                        <span className="text-[10px] uppercase block font-bold">Deviation</span>
                        <span>{alert.deficit}</span>
                      </div>
                    </div>

                    {/* Recommended Action Box */}
                    <div className="p-2.5 bg-white/80 rounded-xl border border-slate-200/80 text-[11px] font-medium text-slate-700 flex items-start space-x-2 mt-2">
                      <Sparkles className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-purple-900 font-bold">Recommended Resolution: </strong>
                        {alert.recommendedAction}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  {!isResolved && (
                    <div className="flex flex-row lg:flex-col gap-2 shrink-0 w-full lg:w-auto">
                      <button
                        onClick={() => handleDispatchNudge(alert)}
                        className="flex-1 lg:flex-none px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center justify-center space-x-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Dispatch Nudge</span>
                      </button>

                      {alert.category === 'volunteer' && (
                        <button
                          onClick={() => onNavigate('volunteers')}
                          className="flex-1 lg:flex-none px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 font-bold text-xs rounded-xl transition-all flex items-center justify-center space-x-1"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Mobilize Force</span>
                        </button>
                      )}

                      {alert.category === 'booth' && (
                        <button
                          onClick={() => onNavigate('booth-mapping')}
                          className="flex-1 lg:flex-none px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-bold text-xs rounded-xl transition-all flex items-center justify-center space-x-1"
                        >
                          <Building className="w-3.5 h-3.5" />
                          <span>Assign Booths</span>
                        </button>
                      )}

                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => handleResolveAlert(alert.id)}
                          className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[11px] rounded-lg transition-all flex items-center space-x-1"
                          title="Mark Issue as Resolved"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Resolve</span>
                        </button>

                        <button
                          onClick={() => handleSnoozeAlert(alert.id)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold text-[11px] rounded-lg transition-all"
                          title="Snooze alert for 24h"
                        >
                          Snooze
                        </button>
                      </div>
                    </div>
                  )}

                  {isResolved && (
                    <div className="text-right text-xs shrink-0">
                      <span className="px-3 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-lg inline-flex items-center space-x-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Resolved</span>
                      </span>
                      <p className="text-[10px] text-slate-400 mt-1">{alert.resolvedBy}</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal: Rule Configuration Thresholds */}
      {showConfigModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-purple-100 text-purple-700 rounded-xl">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Automated Alert Rule Thresholds</h3>
                  <p className="text-xs text-slate-500">Tune sensitivity trigger parameters across all active campaigns</p>
                </div>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="block mb-1 font-bold text-slate-900">
                  Volunteer Field Activity Drop Threshold (% drop in 48h)
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="range"
                    min="10"
                    max="60"
                    value={rules.volunteerDropThreshold}
                    onChange={(e) =>
                      setRules({ ...rules, volunteerDropThreshold: Number(e.target.value) })
                    }
                    className="flex-1 accent-purple-600"
                  />
                  <span className="px-3 py-1 bg-purple-50 text-purple-900 border border-purple-200 rounded-lg font-extrabold w-16 text-center">
                    {rules.volunteerDropThreshold}%
                  </span>
                </div>
                <span className="text-[10px] text-slate-400">
                  Flag if daily volunteer check-ins drop by more than this percentage.
                </span>
              </div>

              <div>
                <label className="block mb-1 font-bold text-slate-900">
                  Weekly Voter Outreach Target Deficit Threshold (%)
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="range"
                    min="10"
                    max="50"
                    value={rules.targetDeficitThreshold}
                    onChange={(e) =>
                      setRules({ ...rules, targetDeficitThreshold: Number(e.target.value) })
                    }
                    className="flex-1 accent-purple-600"
                  />
                  <span className="px-3 py-1 bg-purple-50 text-purple-900 border border-purple-200 rounded-lg font-extrabold w-16 text-center">
                    {rules.targetDeficitThreshold}%
                  </span>
                </div>
                <span className="text-[10px] text-slate-400">
                  Flag if door-to-door voter contact velocity falls behind milestone targets.
                </span>
              </div>

              <div>
                <label className="block mb-1 font-bold text-slate-900">
                  AI Token Allocation Warning Limit (%)
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="range"
                    min="70"
                    max="98"
                    value={rules.aiQuotaWarningThreshold}
                    onChange={(e) =>
                      setRules({ ...rules, aiQuotaWarningThreshold: Number(e.target.value) })
                    }
                    className="flex-1 accent-purple-600"
                  />
                  <span className="px-3 py-1 bg-purple-50 text-purple-900 border border-purple-200 rounded-lg font-extrabold w-16 text-center">
                    {rules.aiQuotaWarningThreshold}%
                  </span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-900 block">Automated Dispatch Options</span>

                <label className="flex items-center space-x-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rules.autoSendWhatsappNudge}
                    onChange={(e) =>
                      setRules({ ...rules, autoSendWhatsappNudge: e.target.checked })
                    }
                    className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                  />
                  <span>Auto-send WhatsApp Nudge to Campaign Admin on Critical alerts</span>
                </label>

                <label className="flex items-center space-x-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rules.autoEmailAdmin}
                    onChange={(e) =>
                      setRules({ ...rules, autoEmailAdmin: e.target.checked })
                    }
                    className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                  />
                  <span>Auto-send Email Digest report every 12 hours to Superadmin HQ</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setShowConfigModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowConfigModal(false);
                  showNotification('⚙️ Automated rule thresholds updated successfully!');
                }}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs"
              >
                Save Rule Thresholds
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
