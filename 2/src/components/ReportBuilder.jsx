import React, { useState } from 'react';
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
  Check,
  Filter,
  PieChart,
  TrendingUp,
  FileSpreadsheet
} from 'lucide-react';

export function ReportBuilder() {
  const [selectedReportType, setSelectedReportType] = useState('custom'); // 'prebuilt' or 'custom'
  const [activePrebuilt, setActivePrebuilt] = useState('user_growth');

  // Custom Report Builder State (AD-R-001 to AD-R-004)
  const [reportTitle, setReportTitle] = useState('Custom Campaign Performance Audit');
  const [selectedMetrics, setSelectedMetrics] = useState(['candidates', 'volunteers', 'ai_requests', 'readiness_score']);
  const [dateRange, setDateRange] = useState('30d');
  const [groupBy, setGroupBy] = useState('constituency');
  const [chartType, setChartType] = useState('bar');
  const [exportFormat, setExportFormat] = useState('CSV');
  const [includeVisualCharts, setIncludeVisualCharts] = useState(true);

  // Scheduled Delivery
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduleFrequency, setScheduleFrequency] = useState('weekly');
  const [recipientEmail, setRecipientEmail] = useState('admin@election.in');

  // Share Link
  const [copiedLink, setCopiedLink] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  const availableMetrics = [
    { id: 'candidates', label: 'Total Candidates', category: 'Growth' },
    { id: 'volunteers', label: 'Active Volunteers', category: 'Ground Force' },
    { id: 'ai_requests', label: 'AI Requests & Tokens', category: 'AI Intelligence' },
    { id: 'readiness_score', label: '5-Pillar Readiness Score', category: 'Operations' },
    { id: 'booth_coverage', label: 'Polling Booth GIS Coverage %', category: 'Operations' },
    { id: 'fundraising_total', label: 'Campaign Funds Raised (₹)', category: 'Finance' },
    { id: 'voter_outreach', label: 'Voters Reached (Canvassing)', category: 'Ground Force' }
  ];

  const prebuiltTemplates = [
    { id: 'user_growth', title: 'User & Candidate Growth Report', desc: '30-day onboarding, approval conversion rate & candidate retention.', category: 'Growth' },
    { id: 'campaign_perf', title: 'Campaign Readiness Summary', desc: '5-Pillar audit scores, volunteer counts & booth GIS coverage.', category: 'Operations' },
    { id: 'ai_utilization', title: 'AI Engine Utilization & Cost', desc: 'Gemini 3.6 API token consumption per tool & candidate billing.', category: 'AI Intelligence' },
    { id: 'constituency_cov', title: 'Constituency & Polling Ward Demographics', desc: 'Electoral literacy, urban ratio & victory margin analyses.', category: 'Demographics' },
    { id: 'volunteer_eng', title: 'Volunteer Ground Engagement', desc: 'Door canvassing logs, app check-ins & booth captain assignments.', category: 'Ground Force' }
  ];

  const mockReportData = [
    { constituency: 'Varanasi North', candidates: 12, volunteers: 1450, ai_requests: 320, readiness_score: '88%', booth_coverage: '94%', fundraising_total: '₹ 12,40,000' },
    { constituency: 'Gorakhpur Urban', candidates: 8, volunteers: 980, ai_requests: 210, readiness_score: '82%', booth_coverage: '89%', fundraising_total: '₹ 8,90,000' },
    { constituency: 'Lucknow Central', candidates: 15, volunteers: 2100, ai_requests: 540, readiness_score: '91%', booth_coverage: '96%', fundraising_total: '₹ 18,50,000' },
    { constituency: 'Kanpur Nagar', candidates: 10, volunteers: 1120, ai_requests: 180, readiness_score: '76%', booth_coverage: '81%', fundraising_total: '₹ 6,30,000' },
    { constituency: 'Agra South', candidates: 7, volunteers: 840, ai_requests: 145, readiness_score: '79%', booth_coverage: '85%', fundraising_total: '₹ 5,10,000' }
  ];

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleToggleMetric = (metricId) => {
    if (selectedMetrics.includes(metricId)) {
      if (selectedMetrics.length === 1) return; // keep at least 1
      setSelectedMetrics(selectedMetrics.filter((m) => m !== metricId));
    } else {
      setSelectedMetrics([...selectedMetrics, metricId]);
    }
  };

  const handleExportCSV = () => {
    const headers = ['Constituency / Group', ...selectedMetrics.map((m) => availableMetrics.find((am) => am.id === m)?.label || m)];
    const rows = mockReportData.map((row) => [
      row.constituency,
      ...selectedMetrics.map((m) => row[m] || 'N/A')
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${reportTitle.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('📊 Custom Report CSV exported successfully!');
  };

  const handleExportPDF = () => {
    showToast(`📄 PDF Report generated and sent to browser download queue.`);
    window.print?.();
  };

  const handleCopyShareLink = () => {
    navigator.clipboard.writeText(`https://election-ai.app/reports/share/${Date.now()}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
    showToast('🔗 Secure 30-day shareable report link copied to clipboard!');
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl border border-slate-700 flex items-center space-x-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span className="font-medium text-xs">{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <FileText className="w-6 h-6 text-blue-600" />
            <h1 className="text-xl font-bold text-slate-900">Custom Report Builder & Analytics</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Build bespoke campaign telemetry reports, filter custom metrics, schedule automated emails & export PDF/CSV files.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setSelectedReportType('custom')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${selectedReportType === 'custom' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'}`}
          >
            Custom Builder
          </button>
          <button
            onClick={() => setSelectedReportType('prebuilt')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${selectedReportType === 'prebuilt' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'}`}
          >
            Pre-built Library
          </button>
        </div>
      </div>

      {selectedReportType === 'custom' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls Column */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-5 lg:col-span-1">
            <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-blue-600" />
              <span>Report Parameters</span>
            </h2>

            {/* Title Input */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Report Document Title</label>
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
              />
            </div>

            {/* Metrics Selection */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-2">Select Included Metrics</label>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {availableMetrics.map((m) => {
                  const isChecked = selectedMetrics.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      onClick={() => handleToggleMetric(m.id)}
                      className={`flex items-center justify-between p-2 rounded-xl border cursor-pointer transition-all ${
                        isChecked ? 'bg-blue-50 border-blue-200 text-blue-900' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <input type="checkbox" checked={isChecked} onChange={() => {}} className="rounded text-blue-600 focus:ring-0" />
                        <span className="font-semibold">{m.label}</span>
                      </div>
                      <span className="text-[9px] bg-white px-1.5 py-0.5 rounded border text-slate-500 font-bold">{m.category}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Date Range & Grouping */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Date Range</label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700"
                >
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last Quarter (90d)</option>
                  <option value="ytd">Year to Date</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Group By</label>
                <select
                  value={groupBy}
                  onChange={(e) => setGroupBy(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700"
                >
                  <option value="constituency">Constituency</option>
                  <option value="state">State / Zone</option>
                  <option value="party_role">User Role</option>
                  <option value="date">Timeline Date</option>
                </select>
              </div>
            </div>

            {/* Visual Options */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-slate-800">Embed Visual Charts</span>
                <input
                  type="checkbox"
                  checked={includeVisualCharts}
                  onChange={(e) => setIncludeVisualCharts(e.target.checked)}
                  className="rounded text-blue-600"
                />
              </label>

              {includeVisualCharts && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Chart Display Type</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['bar', 'line', 'pie'].map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setChartType(type)}
                        className={`p-1.5 text-center font-bold capitalize rounded-lg border ${
                          chartType === type ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Scheduled Auto-Email */}
            <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 space-y-2">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-bold text-purple-900 flex items-center space-x-1">
                  <Mail className="w-3.5 h-3.5 text-purple-600" />
                  <span>Schedule Email Delivery</span>
                </span>
                <input
                  type="checkbox"
                  checked={scheduleEnabled}
                  onChange={(e) => setScheduleEnabled(e.target.checked)}
                  className="rounded text-purple-600"
                />
              </label>

              {scheduleEnabled && (
                <div className="space-y-2 pt-1">
                  <input
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="recipient@domain.com"
                    className="w-full p-1.5 bg-white border border-purple-200 rounded-lg text-xs"
                  />
                  <select
                    value={scheduleFrequency}
                    onChange={(e) => setScheduleFrequency(e.target.value)}
                    className="w-full p-1.5 bg-white border border-purple-200 rounded-lg text-xs font-semibold"
                  >
                    <option value="daily">Every Morning at 08:00 IST</option>
                    <option value="weekly">Weekly on Monday</option>
                    <option value="monthly">Monthly 1st Day</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Report Preview Column */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-5 lg:col-span-2 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] uppercase font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    Live Report Preview
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 mt-1">{reportTitle}</h3>
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={handleExportCSV}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl flex items-center space-x-1 transition-all"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>
                  <button
                    onClick={handleExportPDF}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center space-x-1 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export PDF</span>
                  </button>
                  <button
                    onClick={handleCopyShareLink}
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all"
                    title="Share report"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Synthetic Visual Chart Component */}
              {includeVisualCharts && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex justify-between items-center text-slate-600 text-[11px] font-bold">
                    <span className="flex items-center space-x-1">
                      <BarChart3 className="w-3.5 h-3.5 text-blue-600" />
                      <span className="capitalize">{chartType} Visualization Breakdown</span>
                    </span>
                    <span className="text-slate-400 font-mono">Range: {dateRange}</span>
                  </div>

                  <div className="h-28 flex items-end justify-between gap-3 pt-4 border-b border-slate-200 pb-1 px-2">
                    {mockReportData.map((d, i) => {
                      const heightPercent = [85, 60, 95, 50, 68][i];
                      return (
                        <div key={d.constituency} className="flex-1 flex flex-col items-center gap-1 group">
                          <div
                            style={{ height: `${heightPercent}%` }}
                            className="w-full bg-blue-600 group-hover:bg-blue-700 rounded-t-md transition-all relative flex items-center justify-center"
                          >
                            <span className="opacity-0 group-hover:opacity-100 absolute -top-5 text-[9px] font-bold bg-slate-900 text-white px-1.5 py-0.5 rounded">
                              {heightPercent}%
                            </span>
                          </div>
                          <span className="text-[9px] font-medium text-slate-500 truncate w-full text-center">
                            {d.constituency.split(' ')[0]}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Data Table Preview */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold text-[10px] uppercase">
                      <th className="p-2.5">Constituency</th>
                      {selectedMetrics.map((m) => (
                        <th key={m} className="p-2.5">
                          {availableMetrics.find((am) => am.id === m)?.label || m}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {mockReportData.map((row) => (
                      <tr key={row.constituency} className="hover:bg-slate-50">
                        <td className="p-2.5 font-bold text-slate-900">{row.constituency}</td>
                        {selectedMetrics.map((m) => (
                          <td key={m} className="p-2.5 font-mono text-slate-700">
                            {row[m] || 'N/A'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400">
              <span>Report Engine v3.6 • AI Studio Analytics Core</span>
              <span>Generated at: {new Date().toLocaleTimeString()}</span>
            </div>
          </div>
        </div>
      ) : (
        /* Pre-built Templates Library */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {prebuiltTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <span className="text-[9px] uppercase font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  {tpl.category}
                </span>
                <h3 className="font-bold text-slate-900 text-sm">{tpl.title}</h3>
                <p className="text-slate-500 text-xs">{tpl.desc}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => {
                    setReportTitle(tpl.title);
                    setSelectedReportType('custom');
                    showToast(`Loaded prebuilt report template: ${tpl.title}`);
                  }}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-xl text-xs transition-all flex items-center space-x-1"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Customize & Run</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ReportBuilder;
