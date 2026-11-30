import React, { useState, useEffect } from 'react';
import { DbStatusWidget } from './DbStatusWidget.jsx';
import { AutomatedAlertSystem } from './AutomatedAlertSystem.jsx';
import { DbStatus } from '../DbStatus.jsx';
import electoralHubService from '../../services/electoralHubService.js';
import {
  Users,
  Building,
  Sparkles,
  UserCheck,
  TrendingUp,
  AlertCircle,
  Download,
  Plus,
  ArrowUpRight,
  ShieldCheck,
  Activity,
  FileText,
  Clock,
  Settings,
  CheckCircle2,
  XCircle,
  Bell,
  Database,
  RefreshCw,
  Server,
  Zap,
  Terminal
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';

export function AdminDashboard({ onNavigate, onApproveCandidate }) {
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [liveMetrics, setLiveMetrics] = useState({
    totalCandidates: null,
    totalDistricts: null,
    districtsCovered: null,
    totalPcs: null,
    totalAcs: null,
    totalBooths: null,
    ingestedBooths: null,
    totalParties: null,
    totalElectors: null
  });

  const [notificationFeed] = useState([
    { id: 1, type: 'signup', message: 'New candidate registration: Priya Sharma (Varanasi)', time: '2 mins ago', severity: 'info' },
    { id: 2, type: 'approval', message: 'Candidate approved: Rajesh Kumar (Gorakhpur)', time: '15 mins ago', severity: 'success' },
    { id: 3, type: 'ai_alert', message: 'High AI usage alert: Candidate campaign #42 reached 85% daily limit', time: '1 hour ago', severity: 'warning' },
    { id: 4, type: 'system', message: 'Database backup completed successfully (245 MB)', time: '3 hours ago', severity: 'info' }
  ]);

  // Dynamic Trend Data for 30-day Signups
  const [signupTrendData] = useState([
    { day: 'Jul 8', signups: 12, volunteers: 45 },
    { day: 'Jul 13', signups: 18, volunteers: 72 },
    { day: 'Jul 18', signups: 25, volunteers: 110 },
    { day: 'Jul 23', signups: 32, volunteers: 160 },
    { day: 'Jul 28', signups: 41, volunteers: 210 },
    { day: 'Aug 2', signups: 55, volunteers: 340 },
    { day: 'Aug 6', signups: 68, volunteers: 480 }
  ]);

  // AI usage by tool pie data
  const [aiUsageByTool] = useState([
    { name: 'Speech Generator', value: 420, color: '#3b82f6' },
    { name: 'Manifesto Writer', value: 280, color: '#8b5cf6' },
    { name: 'Social Media AI', value: 510, color: '#10b981' },
    { name: 'Opposition Intel', value: 190, color: '#f59e0b' },
    { name: 'Strategy Planner', value: 230, color: '#ec4899' }
  ]);

  // Dynamic State Electoral Breakdown (populated strictly from PostgreSQL)
  const [heatmapData, setHeatmapData] = useState([]);

  useEffect(() => {
    fetchLiveMetrics();
  }, []);

  const fetchLiveMetrics = async () => {
    setLoadingMetrics(true);
    try {
      const [metricsRes, analyticsSummaryRes, nationalRes] = await Promise.all([
        electoralHubService.getLiveMetricsDashboard().catch(() => null),
        electoralHubService.getElectoralAnalyticsSummary().catch(() => null),
        electoralHubService.getNationalSummary().catch(() => null)
      ]);

      const summary = analyticsSummaryRes?.summary || metricsRes?.analyticsSummary || null;

      if (metricsRes && metricsRes.success) {
        const totalPcs = metricsRes.summary?.totalPcs ?? null;
        const totalAcs = metricsRes.summary?.totalAcs ?? null;
        const totalBooths = summary?.totalBooths ?? metricsRes.summary?.totalAcBooths ?? null;
        const ingestedBooths = metricsRes.summary?.totalBooths ?? null;
        const totalParties = metricsRes.summary?.totalParties ?? null;
        const candidatesCount = Array.isArray(metricsRes.politicalParties)
          ? metricsRes.politicalParties.reduce((acc, p) => acc + (parseInt(p.total_nominations, 10) || 0), 0)
          : null;

        setLiveMetrics({
          totalPcs,
          totalAcs,
          totalBooths,
          ingestedBooths,
          totalParties,
          totalCandidates: candidatesCount,
          totalDistricts: summary?.totalDistricts ?? metricsRes.summary?.totalDistricts ?? null,
          districtsCovered: summary ? `${summary.districtsWithElectorsCount}/${summary.totalDistricts}` : null,
          totalElectors: summary?.totalElectors ?? metricsRes.summary?.totalElectors ?? nationalRes?.country?.estimatedElectorate ?? null
        });

        const acList = metricsRes.assemblyConstituencies || metricsRes.acs || [];
        if (Array.isArray(acList) && acList.length > 0) {
          const byState = new Map();
          for (const a of acList) {
            const st = a.state_name || 'Unmapped State';
            if (!byState.has(st)) byState.set(st, { state: st, acCount: 0, electors: 0 });
            const entry = byState.get(st);
            entry.acCount += 1;
            if (a.total_electors != null) entry.electors += Number(a.total_electors);
          }
          const topStates = Array.from(byState.values())
            .sort((x, y) => y.acCount - x.acCount)
            .slice(0, 6)
            .map((s) => ({
              state: s.state,
              activeCampaigns: s.acCount,
              activityLevel: s.electors > 0 ? `${(s.electors / 1000000).toFixed(2)}M Electors` : 'Electors Unavailable'
            }));
          setHeatmapData(topStates);
        } else {
          setHeatmapData([]);
        }
      }
    } catch (err) {
      console.error('Failed to load live admin dashboard metrics:', err);
    } finally {
      setLoadingMetrics(false);
    }
  };

  const handleExportCSV = (metricName) => {
    const data = metricName === 'Signups' ? signupTrendData : aiUsageByTool;
    const csvContent = '\uFEFF' +
      Object.keys(data[0]).join(',') + '\r\n' +
      data.map(e => Object.values(e).join(',')).join('\r\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${metricName.toLowerCase()}_metrics_report.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Title */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-6 h-6 text-blue-600" />
            <h1 className="text-xl font-bold text-slate-900">Admin Control Center Overview</h1>
            <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-extrabold rounded-full uppercase">
              Super Admin
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time platform telemetry, live electorate aggregates, candidate approvals & AI engine usage
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <DbStatus />
          <button
            onClick={fetchLiveMetrics}
            title="Refresh metrics from database"
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loadingMetrics ? 'animate-spin text-blue-600' : ''}`} />
          </button>
          <button
            onClick={() => handleExportCSV('Signups')}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Dashboard (CSV)</span>
          </button>
        </div>
      </div>

      {/* Metric Cards (AD-D-001) with Real Database Driven Data */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Verified Electors</span>
          <p className="text-xl font-black text-slate-900">
            {liveMetrics.totalElectors != null ? `${(Number(liveMetrics.totalElectors) / 1000000).toFixed(2)}M` : 'Unavailable'}
          </p>
          <span className="text-emerald-600 font-semibold text-[11px] flex items-center">
            <TrendingUp className="w-3 h-3 mr-0.5" /> {liveMetrics.districtsCovered ? `${liveMetrics.districtsCovered} Districts` : 'PostgreSQL Rolls'}
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nominations</span>
          <p className="text-2xl font-black text-blue-600">
            {liveMetrics.totalCandidates != null ? liveMetrics.totalCandidates.toLocaleString() : 'Unavailable'}
          </p>
          <span className="text-slate-500 font-medium text-[11px]">PostgreSQL Master</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Lok Sabha (PCs)</span>
          <p className="text-2xl font-black text-indigo-600">
            {liveMetrics.totalPcs != null ? liveMetrics.totalPcs.toLocaleString() : 'Unavailable'}
          </p>
          <span className="text-indigo-600 font-semibold text-[11px]">Master Seats</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Vidhan Sabha (ACs)</span>
          <p className="text-2xl font-black text-purple-600">
            {liveMetrics.totalAcs != null ? liveMetrics.totalAcs.toLocaleString() : 'Unavailable'}
          </p>
          <span className="text-purple-600 font-semibold text-[11px]">Constituencies</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Polling Booths</span>
          <p className="text-2xl font-black text-amber-600">
            {liveMetrics.totalBooths != null ? liveMetrics.totalBooths.toLocaleString() : 'Unavailable'}
          </p>
          <span className="text-amber-800 font-semibold text-[11px]">
            {liveMetrics.ingestedBooths != null ? `${liveMetrics.ingestedBooths.toLocaleString()} Ingested` : 'AC Rolls'}
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">ECI Parties</span>
          <p className="text-2xl font-black text-emerald-600">
            {liveMetrics.totalParties != null ? liveMetrics.totalParties.toLocaleString() : 'Unavailable'}
          </p>
          <span className="text-slate-500 text-[11px]">Registered Org</span>
        </div>
      </div>

      {/* Automated Campaign Issue & Alert Monitor */}
      <AutomatedAlertSystem onNavigate={onNavigate} />

      {/* Neon Database Connection Diagnostics Panel */}
      <DbStatusWidget />

      {/* Quick Action Cards (AD-D-003) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('users')}
          className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl text-left hover:shadow-md transition-all group"
        >
          <div className="flex justify-between items-center mb-2">
            <div className="p-2.5 bg-blue-600 text-white rounded-xl">
              <UserCheck className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-blue-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
          <h3 className="font-bold text-slate-900 text-sm">Approve Candidates</h3>
          <p className="text-xs text-slate-500 mt-0.5">Review 3 pending verification requests</p>
        </button>

        <button
          onClick={() => onNavigate('constituencies')}
          className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-2xl text-left hover:shadow-md transition-all group"
        >
          <div className="flex justify-between items-center mb-2">
            <div className="p-2.5 bg-purple-600 text-white rounded-xl">
              <Building className="w-5 h-5" />
            </div>
            <Plus className="w-4 h-4 text-purple-600" />
          </div>
          <h3 className="font-bold text-slate-900 text-sm">Add Constituency</h3>
          <p className="text-xs text-slate-500 mt-0.5">Configure demographics & polling wards</p>
        </button>

        <button
          onClick={() => onNavigate('reports')}
          className="p-4 bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl text-left hover:shadow-md transition-all group"
        >
          <div className="flex justify-between items-center mb-2">
            <div className="p-2.5 bg-emerald-600 text-white rounded-xl">
              <FileText className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-emerald-600" />
          </div>
          <h3 className="font-bold text-slate-900 text-sm">View System Reports</h3>
          <p className="text-xs text-slate-500 mt-0.5">Export platform analytics & health logs</p>
        </button>

        <button
          onClick={() => onNavigate('settings')}
          className="p-4 bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-300 rounded-2xl text-left hover:shadow-md transition-all group"
        >
          <div className="flex justify-between items-center mb-2">
            <div className="p-2.5 bg-slate-800 text-white rounded-xl">
              <Settings className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-700" />
          </div>
          <h3 className="font-bold text-slate-900 text-sm">System Settings</h3>
          <p className="text-xs text-slate-500 mt-0.5">Configure SMTP, AI quotas & branding</p>
        </button>
      </div>

      {/* Analytics Charts (AD-D-002) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 30-Day Signups Trend Line Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-slate-900">30-Day Platform Growth & Signups</h3>
              <p className="text-xs text-slate-500">Candidate onboarding & volunteer force accumulation</p>
            </div>
            <button
              onClick={() => handleExportCSV('Signups')}
              className="text-xs font-bold text-blue-600 hover:underline flex items-center space-x-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={signupTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '12px' }}
                />
                <Line type="monotone" dataKey="signups" name="Candidates" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="volunteers" name="Volunteers" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Usage by Tool Pie Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-slate-900">AI Tool Requests Distribution</h3>
            <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded">
              Gemini 3.6 API
            </span>
          </div>

          <div className="h-48 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={aiUsageByTool}
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {aiUsageByTool.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', border: 'none', color: '#fff', fontSize: '11px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1.5 text-xs border-t border-slate-100 pt-3">
            {aiUsageByTool.map((tool, idx) => (
              <div key={idx} className="flex justify-between items-center">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tool.color }} />
                  <span className="text-slate-700 font-medium">{tool.name}</span>
                </div>
                <span className="font-bold text-slate-900">{tool.value} reqs</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Lower Grid: Campaign Activity Heatmap & Real-Time System Notification Feed (AD-D-004) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* State Activity Heatmap Summary */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-slate-900">State Campaign Activity Heatmap</h3>
              <p className="text-xs text-slate-500">Active campaigns breakdown by geographical region</p>
            </div>
            <button
              onClick={() => onNavigate('campaigns')}
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              View All Campaigns
            </button>
          </div>

          <div className="space-y-3">
            {heatmapData.length === 0 ? (
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
                State breakdown unavailable or loading from PostgreSQL.
              </div>
            ) : (
              heatmapData.map((h, i) => (
                <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                  <div>
                    <strong className="text-slate-900 text-sm block">{h.state}</strong>
                    <span className="text-slate-500">{h.activeCampaigns} Assembly Constituencies</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg font-bold bg-blue-100 text-blue-800">
                    {h.activityLevel}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Real-time System Notification Feed (AD-D-004) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <Bell className="w-5 h-5 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Real-Time System Notification Feed</h3>
            </div>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </div>

          <div className="space-y-3">
            {notificationFeed.map((item) => (
              <div key={item.id} className="p-3 bg-slate-50/80 rounded-xl border border-slate-200 flex items-start space-x-3 text-xs">
                <div className="mt-0.5 shrink-0">
                  {item.severity === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> :
                   item.severity === 'warning' ? <AlertCircle className="w-4 h-4 text-amber-600" /> :
                   <Activity className="w-4 h-4 text-blue-600" />}
                </div>
                <div className="flex-1">
                  <p className="text-slate-800 font-medium">{item.message}</p>
                  <span className="text-[10px] text-slate-400 font-bold">{item.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
