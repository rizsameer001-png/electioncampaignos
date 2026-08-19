import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  BarChart2,
  AlertTriangle,
  DollarSign,
  Clock,
  CheckCircle2,
  XCircle,
  Settings,
  Users,
  Download,
  Search,
  Check
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export function AiUsageMonitoring() {
  const [logs, setLogs] = useState([
    { id: 'log_101', user: 'Rajesh Kumar', tool: 'Speech Generator', tokens: 1420, cost: '$0.0028', status: 'Success', timestamp: '2026-08-06 10:14:22' },
    { id: 'log_102', user: 'Priya Sharma', tool: 'Manifesto Writer', tokens: 2850, cost: '$0.0057', status: 'Success', timestamp: '2026-08-06 10:12:05' },
    { id: 'log_103', user: 'Amit Verma', tool: 'Opposition Counter', tokens: 820, cost: '$0.0016', status: 'Success', timestamp: '2026-08-06 09:55:10' },
    { id: 'log_104', user: 'Kavita Singh', tool: 'Speech Generator', tokens: 0, cost: '$0.0000', status: 'Failed (Rate Limit)', timestamp: '2026-08-06 09:30:00' }
  ]);

  // Global & Per-User Quota State (AD-AI-004)
  const [globalDailyQuota, setGlobalDailyQuota] = useState(50000); // Reqs/day
  const [perUserDailyQuota, setPerUserDailyQuota] = useState(100); // Reqs/user/day
  const [dailyCostAlertThreshold, setDailyCostAlertThreshold] = useState(25.00); // USD
  const [savedSettings, setSavedSettings] = useState(false);

  useEffect(() => {
    fetch('/api/ai/usage-logs-db')
      .then(res => res.ok ? res.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          setLogs(json.data);
        }
      })
      .catch(err => console.warn('Could not fetch AI usage logs from DB:', err));

    fetch('/api/system-settings')
      .then(res => res.ok ? res.json() : null)
      .then(json => {
        if (json && json.success && json.data && json.data.ai_keys_config) {
          const cfg = json.data.ai_keys_config;
          if (cfg.dailyLimit) setGlobalDailyQuota(cfg.dailyLimit);
          if (cfg.perUserLimit) setPerUserDailyQuota(cfg.perUserLimit);
          if (cfg.dailyCostAlertThreshold) setDailyCostAlertThreshold(cfg.dailyCostAlertThreshold);
        }
      })
      .catch(err => console.warn('Could not fetch system settings AI config:', err));
  }, []);

  const [searchQuery, setSearchQuery] = useState('');

  const toolCostData = [
    { tool: 'Speech AI', cost: 14.20 },
    { tool: 'Manifesto AI', cost: 9.80 },
    { tool: 'Social Media', cost: 18.50 },
    { tool: 'Opposition', cost: 6.40 }
  ];

  const handleSaveQuotas = (e) => {
    e.preventDefault();
    fetch('/api/system-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        aiKeysConfig: {
          dailyLimit: globalDailyQuota,
          perUserLimit: perUserDailyQuota,
          dailyCostAlertThreshold
        }
      })
    })
      .then(() => {
        setSavedSettings(true);
        setTimeout(() => setSavedSettings(false), 3000);
      })
      .catch(err => console.warn('Failed saving AI quotas to DB:', err));
  };

  const filteredLogs = logs.filter(l =>
    l.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.tool.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 text-xs">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Sparkles className="w-6 h-6 text-purple-600" />
            <h1 className="text-xl font-bold text-slate-900">Gemini 3.6 AI Engine Usage & Cost Telemetry</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time request logs, cost per tool, monthly candidate billing reports & quota thresholds
          </p>
        </div>

        <button
          onClick={() => alert('Downloading Monthly Candidate Billing Report (PDF/CSV)...')}
          className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs flex items-center space-x-1.5"
        >
          <Download className="w-4 h-4" />
          <span>Candidate Billing Report</span>
        </button>
      </div>

      {/* Aggregate Stats Cards (AD-AI-002) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Requests Today</span>
          <p className="text-2xl font-black text-slate-900">1,630</p>
          <span className="text-emerald-600 font-semibold">+14.2% vs yesterday</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Estimated Today Cost</span>
          <p className="text-2xl font-black text-purple-600">$18.45</p>
          <span className="text-slate-500 font-medium">Threshold: ${dailyCostAlertThreshold}</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Error / Rate-Limit Rate</span>
          <p className="text-2xl font-black text-emerald-600">0.4%</p>
          <span className="text-slate-500">Low error threshold</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Top Heavy User</span>
          <p className="text-lg font-bold text-slate-900 truncate">Amit Verma</p>
          <span className="text-purple-600 font-bold">48,000 tokens used</span>
        </div>
      </div>

      {/* Charts & Quota Configuration Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cost Per Tool Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Daily API Cost Breakdown by AI Tool ($ USD)</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={toolCostData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="tool" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', border: 'none', color: '#fff' }} />
                <Bar dataKey="cost" radius={[6, 6, 0, 0]} fill="#8b5cf6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Usage Quota & Alert Threshold Settings (AD-AI-004 & AD-AI-005) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-2">
            <Settings className="w-4 h-4 text-purple-600" />
            <h3 className="text-sm font-bold text-slate-900">AI Quotas & Cost Alerts</h3>
          </div>

          {savedSettings && (
            <div className="p-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-[11px] font-bold flex items-center space-x-1">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Quotas & thresholds updated live!</span>
            </div>
          )}

          <form onSubmit={handleSaveQuotas} className="space-y-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Global Daily Request Limit</label>
              <input
                type="number"
                value={globalDailyQuota}
                onChange={(e) => setGlobalDailyQuota(Number(e.target.value))}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Per-User Daily Quota (Requests)</label>
              <input
                type="number"
                value={perUserDailyQuota}
                onChange={(e) => setPerUserDailyQuota(Number(e.target.value))}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Daily Cost Alert Threshold ($ USD)</label>
              <input
                type="number"
                step="0.01"
                value={dailyCostAlertThreshold}
                onChange={(e) => setDailyCostAlertThreshold(Number(e.target.value))}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs transition-all"
            >
              Update AI Policy Settings
            </button>
          </form>
        </div>
      </div>

      {/* Real-Time Request Log Table (AD-AI-001 & AD-AI-006) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3 p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Real-Time AI Request Audit Log</h3>
            <p className="text-xs text-slate-500">Logs retained for 1 year per compliance policy</p>
          </div>

          <div className="relative max-w-xs w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Filter by user or tool..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl outline-hidden text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                <th className="p-3">Log ID</th>
                <th className="p-3">User</th>
                <th className="p-3">AI Tool</th>
                <th className="p-3">Tokens</th>
                <th className="p-3">Est. Cost</th>
                <th className="p-3">Status</th>
                <th className="p-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/80 transition-colors font-mono text-[11px]">
                  <td className="p-3 text-slate-400 font-bold">{log.id}</td>
                  <td className="p-3 font-bold text-slate-900 font-sans">{log.user}</td>
                  <td className="p-3 text-purple-700 font-sans font-bold">{log.tool}</td>
                  <td className="p-3 text-slate-700">{log.tokens.toLocaleString()}</td>
                  <td className="p-3 text-slate-900 font-bold">{log.cost}</td>
                  <td className="p-3 font-sans">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      log.status.includes('Success') ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {log.status}
                    </span>
                  </td>
                  <td className="p-3 text-slate-500">{log.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
