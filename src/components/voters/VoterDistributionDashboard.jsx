import React, { useMemo, useState, useEffect } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { BarChart3, PieChart as PieIcon, Layers, Filter, CheckCircle2, RefreshCw, Database, Sparkles } from 'lucide-react';
import { fetchVotersAnalytics } from '../../services/voterService';

const SUPPORT_COLORS = {
  'Strong Supporter': '#10b981', // Emerald
  'Lean Supporter': '#3b82f6',   // Blue
  'Undecided': '#f59e0b',        // Amber
  'Opposer': '#f43f5e',          // Rose
  'Strong Opposer': '#e11d48'    // Dark Rose
};

const CASTE_PALETTE = [
  '#8b5cf6', // Violet
  '#06b6d4', // Cyan
  '#ec4899', // Pink
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#3b82f6', // Blue
  '#6366f1', // Indigo
  '#14b8a6', // Teal
  '#a855f7'  // Purple
];

/**
 * Recharts Visual Analytics Dashboard Component
 * Visualizes Voter Distribution by support_likelihood and caste_community_tag
 * Synchronized with Live PostgreSQL cloud database
 */
export default function VoterDistributionDashboard({
  voters = [],
  constituency = 'Varanasi',
  ac = 'All',
  ward = 'All',
  booth = 'All',
  onFilterSelect
}) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'support' | 'caste' | 'cross' | 'demands'
  const [liveAnalytics, setLiveAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Fetch real PostgreSQL database aggregated analytics
  const loadLiveAnalytics = async () => {
    setLoadingAnalytics(true);
    try {
      const data = await fetchVotersAnalytics({
        constituency,
        ac,
        ward,
        booth
      });
      if (data) {
        setLiveAnalytics(data);
      }
    } catch (e) {
      console.warn('[Analytics Dashboard] Live fetch error:', e);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  useEffect(() => {
    loadLiveAnalytics();
  }, [constituency, ac, ward, booth]);

  // 1. Process Support Likelihood Data (Live DB Priority)
  const supportData = useMemo(() => {
    if (liveAnalytics?.supportDistribution?.length) {
      return liveAnalytics.supportDistribution;
    }

    const counts = {};
    voters.forEach(v => {
      const key = v.support_likelihood || 'Undecided';
      counts[key] = (counts[key] || 0) + 1;
    });

    const total = voters.length || 1;
    const order = ['Strong Supporter', 'Lean Supporter', 'Undecided', 'Opposer', 'Strong Opposer'];

    return order
      .filter(key => counts[key])
      .map(key => ({
        name: key,
        value: counts[key],
        percentage: Math.round((counts[key] / total) * 100),
        color: SUPPORT_COLORS[key] || '#94a3b8'
      }));
  }, [liveAnalytics, voters]);

  // 2. Process Caste / Community Tag Data (Live DB Priority)
  const casteData = useMemo(() => {
    if (liveAnalytics?.casteDistribution?.length) {
      return liveAnalytics.casteDistribution;
    }

    const counts = {};
    voters.forEach(v => {
      const tag = v.caste_community_tag || 'Uncategorized';
      counts[tag] = (counts[tag] || 0) + 1;
    });

    const total = voters.length || 1;
    return Object.keys(counts)
      .map((tag, idx) => ({
        tag: tag,
        count: counts[tag],
        percentage: Math.round((counts[tag] / total) * 100),
        fill: CASTE_PALETTE[idx % CASTE_PALETTE.length]
      }))
      .sort((a, b) => b.count - a.count);
  }, [liveAnalytics, voters]);

  // 3. Process Cross Matrix (Caste x Support Likelihood Stacked Bar Data)
  const crossMatrixData = useMemo(() => {
    if (liveAnalytics?.crossMatrix?.length) {
      return liveAnalytics.crossMatrix;
    }

    const matrix = {};
    voters.forEach(v => {
      const tag = v.caste_community_tag || 'Uncategorized';
      const supp = v.support_likelihood || 'Undecided';

      if (!matrix[tag]) {
        matrix[tag] = {
          tag,
          'Strong Supporter': 0,
          'Lean Supporter': 0,
          'Undecided': 0,
          'Opposer': 0,
          total: 0
        };
      }
      if (matrix[tag][supp] !== undefined) {
        matrix[tag][supp]++;
      } else {
        matrix[tag][supp] = 1;
      }
      matrix[tag].total++;
    });

    return Object.values(matrix).sort((a, b) => b.total - a.total);
  }, [liveAnalytics, voters]);

  // 4. Top Demands & Issues
  const topDemandsData = useMemo(() => {
    return liveAnalytics?.topDemands || [];
  }, [liveAnalytics]);

  const totalAnalyzedCount = liveAnalytics?.totalVoters ?? voters.length;


  // Custom Pie Tooltip
  const CustomPieTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs shadow-xl border border-slate-700">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: data.color }} />
            <strong className="font-bold">{data.name}</strong>
          </div>
          <div className="mt-1 text-slate-300 font-medium">
            <span>{data.value} voters</span> ({data.percentage}%)
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom Bar Tooltip
  const CustomBarTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs shadow-xl border border-slate-700 space-y-1">
          <strong className="font-extrabold text-blue-300 block">{label || payload[0]?.payload?.tag}</strong>
          {payload.map((entry, idx) => (
            <div key={idx} className="flex justify-between items-center space-x-3">
              <span className="text-slate-300 font-medium">{entry.name || 'Count'}:</span>
              <span className="font-bold text-white">{entry.value} voters</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-4">
      {/* Header & Sub-Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-black text-slate-900">Electorate Intelligence & Demographics</h3>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <Database className="w-3 h-3 mr-1 text-emerald-600" />
                Live PostgreSQL ({totalAnalyzedCount.toLocaleString()} Real Voters)
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Real-time aggregated demographic breakdown across support likelihood, caste cohorts, and civic demands
            </p>
          </div>
        </div>

        {/* Dashboard View Tabs */}
        <div className="flex items-center space-x-1.5 flex-wrap">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-3 py-1 rounded-lg transition-all ${
                activeTab === 'overview' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('support')}
              className={`px-3 py-1 rounded-lg transition-all ${
                activeTab === 'support' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Support
            </button>
            <button
              onClick={() => setActiveTab('caste')}
              className={`px-3 py-1 rounded-lg transition-all ${
                activeTab === 'caste' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Caste Cohorts
            </button>
            <button
              onClick={() => setActiveTab('cross')}
              className={`px-3 py-1 rounded-lg transition-all ${
                activeTab === 'cross' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cross-Tab
            </button>
            <button
              onClick={() => setActiveTab('demands')}
              className={`px-3 py-1 rounded-lg transition-all ${
                activeTab === 'demands' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Top Demands
            </button>
          </div>

          <button
            onClick={loadLiveAnalytics}
            disabled={loadingAnalytics}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors"
            title="Refresh Live DB Analytics"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingAnalytics ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* CHART CONTENT VIEWS */}
      {voters.length === 0 ? (
        <div className="p-8 text-center text-slate-400 font-medium text-xs">
          No voters available in current filter selection to render Recharts visualization.
        </div>
      ) : (
        <div>
          {/* TAB 1: OVERVIEW (Side-by-side Charts) */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Pie / Donut Chart: Support Likelihood */}
              <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-2">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-extrabold text-slate-800 flex items-center space-x-1.5">
                    <PieIcon className="w-4 h-4 text-emerald-600" />
                    <span>Support Likelihood Share</span>
                  </h4>
                  <span className="text-[10px] text-slate-500 font-bold">Click slice to filter</span>
                </div>

                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={supportData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                        onClick={(entry) => onFilterSelect && onFilterSelect('support', entry.name)}
                        style={{ cursor: 'pointer' }}
                      >
                        {supportData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomPieTooltip />} />
                      <Legend
                        verticalAlign="bottom"
                        height={36}
                        formatter={(value) => <span className="text-[11px] font-bold text-slate-700">{value}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Bar Chart: Caste / Community Tag Distribution */}
              <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-2">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-extrabold text-slate-800 flex items-center space-x-1.5">
                    <BarChart3 className="w-4 h-4 text-purple-600" />
                    <span>Community / Caste Demographic Counts</span>
                  </h4>
                  <span className="text-[10px] text-slate-500 font-bold">Click bar to filter</span>
                </div>

                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={casteData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
                      onClick={(state) => {
                        if (state && state.activePayload && state.activePayload.length) {
                          const tag = state.activePayload[0].payload.tag;
                          if (onFilterSelect) onFilterSelect('caste', tag);
                        }
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis
                        dataKey="tag"
                        tick={{ fontSize: 9, fill: '#475569', fontWeight: 600 }}
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                      />
                      <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
                      <Tooltip content={<CustomBarTooltip />} />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]} style={{ cursor: 'pointer' }}>
                        {casteData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SUPPORT LIKELIHOOD DEDICATED VIEW */}
          {activeTab === 'support' && (
            <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div className="h-64 md:col-span-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={supportData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 700 }} />
                      <YAxis allowDecimals={false} />
                      <Tooltip content={<CustomBarTooltip />} />
                      <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                        {supportData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">Likelihood Key Indicators</h4>
                  {supportData.map(s => (
                    <div
                      key={s.name}
                      onClick={() => onFilterSelect && onFilterSelect('support', s.name)}
                      className="p-2.5 bg-white rounded-xl border border-slate-200 flex items-center justify-between cursor-pointer hover:border-blue-400 transition-all shadow-2xs"
                    >
                      <div className="flex items-center space-x-2">
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                        <span className="text-xs font-bold text-slate-800">{s.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-black text-slate-900">{s.value}</span>
                        <span className="text-[10px] text-slate-500 block">({s.percentage}%)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CASTE / COMMUNITY DEMOGRAPHICS */}
          {activeTab === 'caste' && (
            <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-4">
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={casteData}
                    margin={{ top: 10, right: 30, left: 100, bottom: 10 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis dataKey="tag" type="category" tick={{ fontSize: 10, fontWeight: 700, fill: '#334155' }} width={120} />
                    <Tooltip content={<CustomBarTooltip />} />
                    <Bar dataKey="count" radius={[0, 8, 8, 0]}>
                      {casteData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* TAB 4: CROSS-ANALYSIS MATRIX (Stacked Bar) */}
          {activeTab === 'cross' && (
            <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-xs font-black text-slate-900">Community Tag x Support Likelihood Cross-Tab</h4>
                  <p className="text-[11px] text-slate-500">Stacked breakdown showing voter support inclination across each caste/community cluster</p>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={crossMatrixData} margin={{ top: 20, right: 20, left: -10, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="tag" tick={{ fontSize: 9, fontWeight: 700 }} interval={0} angle={-10} textAnchor="end" />
                    <YAxis allowDecimals={false} />
                    <Tooltip content={<CustomBarTooltip />} />
                    <Legend verticalAlign="top" wrapperStyle={{ paddingBottom: '10px', fontSize: '11px', fontWeight: 'bold' }} />
                    <Bar dataKey="Strong Supporter" stackId="a" fill={SUPPORT_COLORS['Strong Supporter']} radius={[0, 0, 0, 0]} />
                    <Bar dataKey="Lean Supporter" stackId="a" fill={SUPPORT_COLORS['Lean Supporter']} />
                    <Bar dataKey="Undecided" stackId="a" fill={SUPPORT_COLORS['Undecided']} />
                    <Bar dataKey="Opposer" stackId="a" fill={SUPPORT_COLORS['Opposer']} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* TAB 5: TOP CITIZEN DEMANDS & CIVIC ISSUES */}
          {activeTab === 'demands' && (
            <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-xs font-black text-slate-900 flex items-center space-x-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Real Civic Demands & Priority Issues</span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Aggregated citizen priorities extracted directly from PostgreSQL voter records and canvass transcripts
                  </p>
                </div>
                <span className="text-[10px] text-slate-500 font-bold bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                  {topDemandsData.length} Top Issues
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {topDemandsData.map((d, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between hover:border-amber-400 transition-all"
                  >
                    <div className="flex items-center space-x-2.5">
                      <span className="w-6 h-6 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold flex items-center justify-center border border-amber-200">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-bold text-slate-800">{d.demand}</span>
                    </div>
                    <span className="text-xs font-extrabold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-full">
                      {d.count} electors
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
