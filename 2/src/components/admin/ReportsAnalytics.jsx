import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Calendar,
  Share2,
  Clock,
  Activity,
  BarChart3,
  CheckCircle2,
  Sliders,
  Mail,
  Lock,
  Copy,
  Check
} from 'lucide-react';

export function ReportsAnalytics() {
  const [activeTab, setActiveTab] = useState('prebuilt'); // 'prebuilt', 'builder', 'health', 'audit'

  // Share link state
  const [copiedLink, setCopiedLink] = useState(false);

  // Custom Report Builder Form State (AD-R-002)
  const [selectedMetrics, setSelectedMetrics] = useState(['candidate_count', 'ai_tokens']);
  const [dateRange, setDateRange] = useState('last_30_days');
  const [groupBy, setGroupBy] = useState('state');
  const [exportFormat, setExportFormat] = useState('PDF');
  const [scheduleFrequency, setScheduleFrequency] = useState('weekly');

  const [prebuiltReports, setPrebuiltReports] = useState([
    { title: 'User & Candidate Growth Report', category: 'Growth', desc: '30-day onboarding, approval conversion rate & retention', icon: BarChart3 },
    { title: 'Campaign Performance & Readiness Summary', category: 'Operations', desc: '5-Pillar audit scores, volunteer counts & booth GIS coverage', icon: Activity },
    { title: 'AI Engine Utilization & Cost Disclosure', category: 'AI Intelligence', desc: 'Gemini 3.6 API token consumption per tool & candidate billing', icon: FileText },
    { title: 'Constituency & Polling Ward Demographics', category: 'GIS Demographics', desc: 'Electoral literacy, urban ratio & victory margin analyses', icon: Sliders },
    { title: 'Volunteer Ground Engagement Telemetry', category: 'Ground Force', desc: 'Door canvassing logs, app check-ins & booth captain assignments', icon: Calendar }
  ]);

  useEffect(() => {
    fetch('/api/reports-analytics-db')
      .then(res => res.ok ? res.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          const mapped = json.data.map(r => ({
            title: r.title,
            category: r.category || 'General',
            desc: r.description || r.desc || '',
            icon: BarChart3
          }));
          setPrebuiltReports(mapped);
        }
      })
      .catch(err => console.warn('Could not fetch reports from DB:', err));
  }, []);

  const handleToggleMetric = (m) => {
    if (selectedMetrics.includes(m)) {
      setSelectedMetrics(selectedMetrics.filter(i => i !== m));
    } else {
      setSelectedMetrics([...selectedMetrics, m]);
    }
  };

  const handleGenerateCustomReport = (e) => {
    e.preventDefault();
    const newRep = {
      title: `Custom ${groupBy.toUpperCase()} Analytics Report`,
      category: 'Custom',
      description: `Metrics: ${selectedMetrics.join(', ')}. Range: ${dateRange}`,
      exportFormat,
      createdBy: 'Super Admin'
    };
    fetch('/api/reports-analytics-db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRep)
    })
      .then(res => res.ok ? res.json() : null)
      .then(json => {
        if (json && json.success && json.data) {
          setPrebuiltReports(prev => [{ title: json.data.title, category: json.data.category, desc: json.data.description, icon: BarChart3 }, ...prev]);
        }
      })
      .catch(err => console.warn('Failed saving custom report to DB:', err));

    alert(`Generating Custom Report (${exportFormat}) grouped by ${groupBy} for range "${dateRange}". Scheduled ${scheduleFrequency} auto-delivery active.`);
  };

  const handleCopyShareLink = () => {
    navigator.clipboard.writeText('https://election-campaign-ai.app/reports/shared/exp_30d_xyz9821');
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <FileText className="w-6 h-6 text-blue-600" />
            <h1 className="text-xl font-bold text-slate-900">System Reports, Custom Builder & Analytics</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Pre-built campaign audits, custom metric exports, scheduled auto-emails & system health logs
          </p>
        </div>

        <div className="flex space-x-2 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('prebuilt')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${activeTab === 'prebuilt' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'}`}
          >
            Pre-built Reports
          </button>
          <button
            onClick={() => setActiveTab('builder')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${activeTab === 'builder' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'}`}
          >
            Custom Builder
          </button>
          <button
            onClick={() => setActiveTab('health')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${activeTab === 'health' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'}`}
          >
            System Health
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${activeTab === 'audit' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'}`}
          >
            Audit Logs
          </button>
        </div>
      </div>

      {/* Tab 1: Pre-built Reports (AD-R-001 & AD-R-004) */}
      {activeTab === 'prebuilt' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {prebuiltReports.map((rpt, idx) => {
              const IconComp = rpt.icon;
              return (
                <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 hover:border-blue-300 transition-all">
                  <div className="flex justify-between items-start">
                    <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                      <IconComp className="w-5 h-5" />
                    </div>
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-bold rounded">
                      {rpt.category}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{rpt.title}</h3>
                    <p className="text-slate-500 mt-0.5 text-xs">{rpt.desc}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                    <button
                      onClick={handleCopyShareLink}
                      className="text-slate-500 hover:text-slate-900 font-bold text-[11px] flex items-center space-x-1"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                      <span>{copiedLink ? 'Link Copied!' : 'Secure Share'}</span>
                    </button>

                    <div className="flex space-x-1">
                      <button
                        onClick={() => alert(`Downloading ${rpt.title} in PDF format...`)}
                        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg"
                      >
                        PDF
                      </button>
                      <button
                        onClick={() => alert(`Downloading ${rpt.title} in Excel format...`)}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg"
                      >
                        Excel
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Custom Report Builder (AD-R-002, AD-R-003, AD-R-004) */}
      {activeTab === 'builder' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">Custom Metric Report Generator</h3>
            <p className="text-xs text-slate-500">Configure parameters, select metrics, and set recurring auto-email schedules</p>
          </div>

          <form onSubmit={handleGenerateCustomReport} className="space-y-5">
            {/* Metric Selection Checkboxes */}
            <div className="space-y-2">
              <label className="block font-bold text-slate-800">1. Select Target Metrics</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'candidate_count', label: 'Candidate Registrations' },
                  { id: 'ai_tokens', label: 'AI Token Usage' },
                  { id: 'volunteers', label: 'Volunteer Headcount' },
                  { id: 'booth_coverage', label: 'Booth Coverage %' },
                  { id: 'fundraising', label: 'Fundraising Progress' },
                  { id: 'sentiment', label: 'Voter Sentiment Index' }
                ].map((m) => (
                  <label key={m.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center space-x-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={selectedMetrics.includes(m.id)}
                      onChange={() => handleToggleMetric(m.id)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>{m.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Date Range & Grouping */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-800 mb-1">2. Date Range</label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="last_7_days">Last 7 Days</option>
                  <option value="last_30_days">Last 30 Days</option>
                  <option value="last_quarter">Last Quarter</option>
                  <option value="year_to_date">Year To Date (2026)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">3. Group Data By</label>
                <select
                  value={groupBy}
                  onChange={(e) => setGroupBy(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="state">State / Region</option>
                  <option value="constituency">Constituency</option>
                  <option value="role">User Role</option>
                  <option value="daily">Daily Timeline</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">4. Export Format</label>
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="PDF">PDF (Embedded Visual Charts)</option>
                  <option value="Excel">Excel (.xlsx Worksheet)</option>
                  <option value="CSV">CSV Raw Data</option>
                </select>
              </div>
            </div>

            {/* Auto Schedule Email Settings (AD-R-003) */}
            <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl space-y-2">
              <h4 className="font-bold text-blue-900 flex items-center space-x-1.5">
                <Mail className="w-4 h-4 text-blue-600" />
                <span>Automated Email Delivery Schedule (AD-R-003)</span>
              </h4>
              <div className="flex items-center space-x-3 text-slate-700 font-medium">
                <span>Frequency:</span>
                <select
                  value={scheduleFrequency}
                  onChange={(e) => setScheduleFrequency(e.target.value)}
                  className="p-1.5 bg-white border border-blue-200 rounded-lg text-xs font-bold"
                >
                  <option value="none">Manual Only (No Auto Email)</option>
                  <option value="weekly">Every Monday Morning (Weekly)</option>
                  <option value="monthly">1st of Every Month (Monthly)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-all flex items-center space-x-2"
              >
                <Download className="w-4 h-4" />
                <span>Compile & Generate Custom Report</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 3: System Health Report (AD-R-007) */}
      {activeTab === 'health' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">API Server Uptime</span>
              <p className="text-2xl font-black text-emerald-600">99.98%</p>
              <span className="text-slate-500">Cloud Run Express API</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Database Query Latency</span>
              <p className="text-2xl font-black text-blue-600">12 ms</p>
              <span className="text-slate-500">Neon Postgres Client</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Memory & CPU Load</span>
              <p className="text-2xl font-black text-slate-900">24%</p>
              <span className="text-emerald-600 font-semibold">Healthy Operating Margin</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Audit Log Report (AD-R-008) */}
      {activeTab === 'audit' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Security & Action Audit Log Report</h3>
          <div className="space-y-2 font-mono text-[11px]">
            {[
              { action: 'APPROVE_USER', user: 'admin.vikram@election.in', target: 'Priya Sharma (Candidate)', ip: '103.24.12.88', timestamp: '2026-08-06 10:15:00' },
              { action: 'UPDATE_CONSTITUENCY', user: 'admin.vikram@election.in', target: 'Varanasi Ward Data', ip: '103.24.12.88', timestamp: '2026-08-05 14:20:10' },
              { action: 'UPDATE_AI_QUOTA', user: 'super.admin@election.in', target: 'Global Daily Limit -> 50,000', ip: '157.34.19.11', timestamp: '2026-08-04 18:05:40' }
            ].map((log, i) => (
              <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between items-center">
                <div>
                  <strong className="text-purple-800 font-sans">{log.action}</strong>
                  <span className="text-slate-600 ml-2">By: {log.user} → Target: {log.target}</span>
                </div>
                <div className="text-slate-400 text-[10px]">
                  IP: {log.ip} | {log.timestamp}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
