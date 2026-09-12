import React, { useState, useEffect, useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  BarChart3,
  Layers,
  Database,
  ShieldAlert,
  ArrowRight,
  RefreshCw,
  Filter,
  Search,
  Download,
  Building2,
  MapPin,
  Globe,
  AlertCircle,
  FileSpreadsheet,
  Check,
  ChevronRight,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  Cell
} from 'recharts';
import electoralHubService from '../../services/electoralHubService';

export const ElectoralDataHealthDashboard = ({ onNavigateToImporter, onNavigateToExplorer }) => {
  const [loading, setLoading] = useState(true);
  const [dataHealth, setDataHealth] = useState(null);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState('count'); // 'count' | 'percentage'
  const [selectedLevelFilter, setSelectedLevelFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLevelDetails, setSelectedLevelDetails] = useState('Booth');

  const loadDataHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await electoralHubService.getDataHealthDashboard();
      if (res && res.success) {
        setDataHealth(res);
      } else {
        throw new Error(res?.error || 'Failed to fetch data health');
      }
    } catch (err) {
      console.error('Failed to load electoral data health:', err);
      setError(err.message || 'Unable to load electoral health status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDataHealth();
  }, []);

  // Format data for Main Cross-Hierarchy Bar Chart
  const chartData = useMemo(() => {
    if (!dataHealth?.levels) return [];
    return dataHealth.levels.map(lvl => {
      const total = lvl.expected || (lvl.complete + lvl.incomplete + lvl.missing) || 1;
      if (viewMode === 'percentage') {
        return {
          name: lvl.level,
          fullName: lvl.levelLabel,
          Complete: Math.round((lvl.complete / total) * 100),
          Incomplete: Math.round((lvl.incomplete / total) * 100),
          Missing: Math.round((lvl.missing / total) * 100),
          expected: lvl.expected,
          ingested: lvl.ingested,
          completeCount: lvl.complete,
          incompleteCount: lvl.incomplete,
          missingCount: lvl.missing,
          healthScore: lvl.healthScore
        };
      }
      return {
        name: lvl.level,
        fullName: lvl.levelLabel,
        Complete: lvl.complete,
        Incomplete: lvl.incomplete,
        Missing: lvl.missing,
        expected: lvl.expected,
        ingested: lvl.ingested,
        completeCount: lvl.complete,
        incompleteCount: lvl.incomplete,
        missingCount: lvl.missing,
        healthScore: lvl.healthScore
      };
    });
  }, [dataHealth, viewMode]);

  // Attribute defect breakdown for selected level
  const defectData = useMemo(() => {
    if (!dataHealth?.attributeDefects) return [];
    const key = (selectedLevelDetails || 'booth').toLowerCase();
    const defects = dataHealth.attributeDefects[key] || {};
    
    return Object.entries(defects).map(([defectKey, count]) => {
      const label = defectKey
        .replace(/missing/i, '')
        .replace(/([A-Z])/g, ' $1')
        .trim();
      return {
        defect: label || defectKey,
        count: count,
        level: selectedLevelDetails
      };
    });
  }, [dataHealth, selectedLevelDetails]);

  // Filtered list of incomplete records
  const filteredRecords = useMemo(() => {
    if (!dataHealth?.incompleteRecords) return [];
    return dataHealth.incompleteRecords.filter(rec => {
      const matchLevel = selectedLevelFilter === 'All' || rec.level === selectedLevelFilter;
      const matchSeverity = severityFilter === 'All' || rec.severity === severityFilter;
      const matchSearch =
        !searchTerm ||
        rec.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rec.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rec.parent?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rec.missingFields?.some(f => f.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchLevel && matchSeverity && matchSearch;
    });
  }, [dataHealth, selectedLevelFilter, severityFilter, searchTerm]);

  // Export Incomplete Records CSV
  const handleExportDefectsCsv = () => {
    if (!filteredRecords.length) return;
    const headers = ['Record ID', 'Level', 'Name', 'Code', 'Parent Hierarchy', 'Missing Fields', 'Severity', 'Recommended Action'];
    const rows = filteredRecords.map(r => [
      `"${r.id || ''}"`,
      `"${r.level || ''}"`,
      `"${(r.name || '').replace(/"/g, '""')}"`,
      `"${r.code || ''}"`,
      `"${(r.parent || '').replace(/"/g, '""')}"`,
      `"${(r.missingFields || []).join('; ')}"`,
      `"${r.severity || 'Medium'}"`,
      `"${(r.recommendation || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `Electoral_Data_Health_Defects_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getHealthBadgeColor = (score) => {
    if (score >= 80) return 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/20';
    if (score >= 65) return 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-500/20';
    return 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-500/20';
  };

  const getSeverityBadgeColor = (sev) => {
    switch (sev) {
      case 'High':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'Medium':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  return (
    <div className="space-y-6" id="electoral-data-health-dashboard">
      {/* Header Banner with High-Level Status */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <span>Electoral Data Ingestion Health</span>
                <span className="px-2 py-0.5 text-xs font-bold bg-indigo-100 text-indigo-800 rounded-full border border-indigo-200">
                  State → District → PC → AC → Ward → Booth
                </span>
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Live multi-tier diagnostic matrix tracking data completeness, attribute gaps, and missing polling units
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-start lg:justify-end">
          <button
            id="refresh-health-metrics-btn"
            onClick={loadDataHealth}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
            <span>Refresh Health Audit</span>
          </button>

          {onNavigateToImporter && (
            <button
              id="bulk-import-health-cta-btn"
              onClick={onNavigateToImporter}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Ingest Missing Records</span>
            </button>
          )}
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-3">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Top Level Health Summary Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Overall Health Score */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Overall Data Health</span>
            <Activity className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="my-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">
              {dataHealth?.summary?.overallHealthScore ?? 0}%
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ring-1 ${getHealthBadgeColor(dataHealth?.summary?.overallHealthScore || 0)}`}>
              {(dataHealth?.summary?.overallHealthScore || 0) >= 80 ? 'Optimal' : (dataHealth?.summary?.overallHealthScore || 0) >= 65 ? 'Moderate' : 'Critical'}
            </span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${(dataHealth?.summary?.overallHealthScore || 0) >= 80 ? 'bg-emerald-500' : (dataHealth?.summary?.overallHealthScore || 0) >= 65 ? 'bg-amber-500' : 'bg-rose-500'}`}
              style={{ width: `${Math.min(100, Math.max(0, dataHealth?.summary?.overallHealthScore || 0))}%` }}
            />
          </div>
        </div>

        {/* Expected Hierarchy Records */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Expected Records</span>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>
          <div className="my-3">
            <span className="text-3xl font-black text-slate-900">
              {(dataHealth?.summary?.totalExpected || 0).toLocaleString()}
            </span>
          </div>
          <p className="text-[11px] text-slate-500">ECI delimitation baseline quota</p>
        </div>

        {/* Ingested & Complete Records */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-emerald-700 text-xs font-semibold">
            <span>Complete Records</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="my-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-emerald-700">
              {(dataHealth?.summary?.totalComplete || 0).toLocaleString()}
            </span>
            <span className="text-xs text-emerald-600 font-bold">
              {dataHealth?.summary?.totalExpected ? `${Math.round(((dataHealth.summary.totalComplete) / dataHealth.summary.totalExpected) * 100)}%` : '0%'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500">100% required fields verified</p>
        </div>

        {/* Incomplete Records with Missing Attributes */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-amber-700 text-xs font-semibold">
            <span>Incomplete Records</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="my-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-amber-700">
              {(dataHealth?.summary?.totalIncomplete || 0).toLocaleString()}
            </span>
            <span className="text-xs text-amber-600 font-bold">
              Requires repair
            </span>
          </div>
          <p className="text-[11px] text-slate-500">Missing BLO, GPS, or quotas</p>
        </div>

        {/* Missing / Un-ingested Entities */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-rose-700 text-xs font-semibold">
            <span>Missing Entities</span>
            <XCircle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="my-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-rose-700">
              {(dataHealth?.summary?.totalMissing || 0).toLocaleString()}
            </span>
            <span className="text-xs text-rose-600 font-bold">
              Un-ingested
            </span>
          </div>
          <p className="text-[11px] text-slate-500">Unmapped polling units</p>
        </div>
      </div>

      {/* Visual Administrative Level Stepper */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>Administrative Ingestion Hierarchy (ECI Standard)</span>
          </h3>
          <span className="text-[11px] text-slate-400 font-medium">Click any level to inspect attribute defects</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {(dataHealth?.levels || []).map((lvl, idx) => {
            const isSelected = selectedLevelDetails === lvl.level;
            return (
              <button
                key={lvl.level}
                onClick={() => setSelectedLevelDetails(lvl.level)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/50 shadow-xs ring-2 ring-indigo-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-extrabold text-slate-800">{lvl.level}</span>
                  <span className={`px-1.5 py-0.2 rounded text-[10px] font-black ${
                    lvl.healthScore >= 80 ? 'bg-emerald-100 text-emerald-800' : lvl.healthScore >= 65 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                  }`}>
                    {lvl.healthScore}%
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 font-medium truncate mb-2">
                  {lvl.levelLabel}
                </div>
                <div className="text-[11px] font-semibold text-slate-700 flex justify-between">
                  <span>Ingested:</span>
                  <span className="font-mono font-bold">{lvl.ingested}/{lvl.expected}</span>
                </div>
                <div className="mt-2 w-full bg-slate-200 h-1 rounded-full overflow-hidden flex">
                  <div
                    className="bg-emerald-500 h-full"
                    style={{ width: `${lvl.expected ? (lvl.complete / lvl.expected) * 100 : 0}%` }}
                    title={`Complete: ${lvl.complete}`}
                  />
                  <div
                    className="bg-amber-400 h-full"
                    style={{ width: `${lvl.expected ? (lvl.incomplete / lvl.expected) * 100 : 0}%` }}
                    title={`Incomplete: ${lvl.incomplete}`}
                  />
                  <div
                    className="bg-rose-400 h-full"
                    style={{ width: `${lvl.expected ? (lvl.missing / lvl.expected) * 100 : 0}%` }}
                    title={`Missing: ${lvl.missing}`}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Bar Chart: Cross-Hierarchy Ingestion Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Bar Chart across State -> District -> PC -> AC -> Ward -> Booth */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div>
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                <span>Ingestion Status by Administrative Level</span>
              </h3>
              <p className="text-xs text-slate-500">
                Visualizing complete, incomplete, and missing records from State down to Polling Booth
              </p>
            </div>

            {/* Toggle view: Count vs Percentage */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setViewMode('count')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'count' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Record Volume
              </button>
              <button
                onClick={() => setViewMode('percentage')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'percentage' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Percentage (%)
              </button>
            </div>
          </div>

          {/* Recharts Bar Chart */}
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tick={{ fill: '#475569', fontSize: 11, fontWeight: 700 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tick={{ fill: '#64748B', fontSize: 10 }}
                  unit={viewMode === 'percentage' ? '%' : ''}
                />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-3.5 rounded-xl text-xs shadow-xl border border-slate-700 min-w-[200px] space-y-1.5">
                          <p className="font-black text-indigo-300 border-b border-slate-700 pb-1 flex justify-between items-center">
                            <span>{data.fullName} ({label})</span>
                            <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded font-mono text-slate-300">
                              Health: {data.healthScore}%
                            </span>
                          </p>
                          <div className="space-y-1 pt-1 text-[11px]">
                            <div className="flex justify-between items-center text-emerald-400 font-semibold">
                              <span>✅ Complete:</span>
                              <span className="font-mono">{data.completeCount.toLocaleString()} {viewMode === 'percentage' && `(${data.Complete}%)`}</span>
                            </div>
                            <div className="flex justify-between items-center text-amber-300 font-semibold">
                              <span>⚠️ Incomplete:</span>
                              <span className="font-mono">{data.incompleteCount.toLocaleString()} {viewMode === 'percentage' && `(${data.Incomplete}%)`}</span>
                            </div>
                            <div className="flex justify-between items-center text-rose-400 font-semibold">
                              <span>❌ Missing:</span>
                              <span className="font-mono">{data.missingCount.toLocaleString()} {viewMode === 'percentage' && `(${data.Missing}%)`}</span>
                            </div>
                            <div className="border-t border-slate-700 pt-1 flex justify-between items-center text-slate-400 text-[10px]">
                              <span>Target Expected:</span>
                              <span className="font-mono text-white font-bold">{data.expected.toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend
                  wrapperStyle={{ paddingTop: '10px', fontSize: '11px', fontWeight: 600 }}
                  formatter={(val) => {
                    if (val === 'Complete') return <span className="text-emerald-700 font-bold">Complete Records</span>;
                    if (val === 'Incomplete') return <span className="text-amber-700 font-bold">Incomplete (Defective)</span>;
                    if (val === 'Missing') return <span className="text-rose-700 font-bold">Missing (Un-ingested)</span>;
                    return val;
                  }}
                />
                <Bar
                  dataKey="Complete"
                  fill="#10B981"
                  radius={[4, 4, 0, 0]}
                  stackId={viewMode === 'percentage' ? 'a' : undefined}
                />
                <Bar
                  dataKey="Incomplete"
                  fill="#F59E0B"
                  radius={[4, 4, 0, 0]}
                  stackId={viewMode === 'percentage' ? 'a' : undefined}
                />
                <Bar
                  dataKey="Missing"
                  fill="#EF4444"
                  radius={[4, 4, 0, 0]}
                  stackId={viewMode === 'percentage' ? 'a' : undefined}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Selected Level Attribute Defects Breakdown */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  <span>{selectedLevelDetails} Attribute Defect Breakdown</span>
                </h3>
                <p className="text-xs text-slate-500">Missing fields identified in ingested records</p>
              </div>

              <select
                value={selectedLevelDetails}
                onChange={(e) => setSelectedLevelDetails(e.target.value)}
                className="text-xs font-bold border border-slate-200 bg-white rounded-lg px-2.5 py-1.5 text-slate-700 outline-none"
              >
                <option value="Booth">Booth</option>
                <option value="Ward">Ward</option>
                <option value="AC">AC</option>
                <option value="PC">PC</option>
                <option value="District">District</option>
                <option value="State">State</option>
              </select>
            </div>

            {/* Defect horizontal bars */}
            <div className="space-y-3.5 my-2">
              {defectData.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No attribute defects recorded for {selectedLevelDetails}.
                </div>
              ) : (
                defectData.map(d => {
                  const maxDefect = Math.max(...defectData.map(x => x.count), 1);
                  const pct = Math.round((d.count / maxDefect) * 100);
                  return (
                    <div key={d.defect} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-slate-700 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          <span>Missing {d.defect}</span>
                        </span>
                        <span className="font-mono font-bold text-slate-900">
                          {d.count.toLocaleString()} records
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-amber-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-4 p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-[11px] text-amber-900 flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Records with missing BLO contacts or GPS coordinates hinder canvasser routing and polling day booth monitoring.
            </span>
          </div>
        </div>
      </div>

      {/* Regional Comparison Bar Chart: Key Constituencies & Districts */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-indigo-600" />
              <span>Regional Ingestion Completeness (Kanpur, Varanasi & Key Districts)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Comparative polling booth health across priority Uttar Pradesh and Bihar campaign territories
            </p>
          </div>
          <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-lg border border-slate-200">
            District / PC Comparison
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={dataHealth?.regionalIngestion || []}
              margin={{ top: 10, right: 10, left: -10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="region"
                tickLine={false}
                axisLine={{ stroke: '#CBD5E1' }}
                tick={{ fill: '#475569', fontSize: 11, fontWeight: 700 }}
              />
              <YAxis
                tickLine={false}
                axisLine={{ stroke: '#CBD5E1' }}
                tick={{ fill: '#64748B', fontSize: 10 }}
              />
              <Tooltip
                cursor={{ fill: '#F8FAFC' }}
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-slate-900 text-white p-3 rounded-xl text-xs shadow-xl border border-slate-700 min-w-[190px] space-y-1">
                        <p className="font-black text-indigo-300 border-b border-slate-700 pb-1">
                          {data.region} ({data.state})
                        </p>
                        <div className="flex justify-between text-emerald-400 font-semibold">
                          <span>Complete Booths:</span>
                          <span className="font-mono">{data.completeBooths}</span>
                        </div>
                        <div className="flex justify-between text-amber-300 font-semibold">
                          <span>Incomplete Booths:</span>
                          <span className="font-mono">{data.incompleteBooths}</span>
                        </div>
                        <div className="flex justify-between text-rose-400 font-semibold">
                          <span>Missing Booths:</span>
                          <span className="font-mono">{data.missingBooths}</span>
                        </div>
                        <div className="border-t border-slate-700 pt-1 flex justify-between text-slate-300 font-bold">
                          <span>Health Score:</span>
                          <span className="font-mono text-indigo-300">{data.healthScore}%</span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend
                wrapperStyle={{ paddingTop: '10px', fontSize: '11px', fontWeight: 600 }}
                formatter={(val) => {
                  if (val === 'completeBooths') return <span className="text-emerald-700 font-bold">Complete Booths</span>;
                  if (val === 'incompleteBooths') return <span className="text-amber-700 font-bold">Incomplete Booths</span>;
                  if (val === 'missingBooths') return <span className="text-rose-700 font-bold">Missing Polling Stations</span>;
                  return val;
                }}
              />
              <Bar dataKey="completeBooths" fill="#10B981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="incompleteBooths" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              <Bar dataKey="missingBooths" fill="#EF4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Incomplete & Missing Records Diagnostic Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Header & Search Controls */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Incomplete & Defective Records Inspector</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                {filteredRecords.length} records flagged
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              Audit trail of records lacking mandatory operational attributes like BLO details, GPS coordinates, or demographics
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 md:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search record, code, or missing field..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white placeholder:text-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Level Filter */}
            <select
              value={selectedLevelFilter}
              onChange={(e) => setSelectedLevelFilter(e.target.value)}
              className="text-xs font-bold border border-slate-200 bg-white rounded-xl px-2.5 py-1.5 text-slate-700 outline-none"
            >
              <option value="All">All Levels</option>
              <option value="Booth">Booth</option>
              <option value="Ward">Ward</option>
              <option value="AC">AC</option>
              <option value="PC">PC</option>
              <option value="District">District</option>
              <option value="State">State</option>
            </select>

            {/* Severity Filter */}
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="text-xs font-bold border border-slate-200 bg-white rounded-xl px-2.5 py-1.5 text-slate-700 outline-none"
            >
              <option value="All">All Severities</option>
              <option value="High">High Severity</option>
              <option value="Medium">Medium Severity</option>
              <option value="Low">Low Severity</option>
            </select>

            {/* Export CSV CTA */}
            <button
              id="export-defects-csv-btn"
              onClick={handleExportDefectsCsv}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 shadow-2xs flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Records Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700 border-collapse">
            <thead>
              <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-extrabold text-[11px] uppercase tracking-wider">
                <th className="py-3 px-4">Level</th>
                <th className="py-3 px-4">Entity Name & Code</th>
                <th className="py-3 px-4">Parent Hierarchy</th>
                <th className="py-3 px-4">Missing / Incomplete Fields</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Recommended Remediation</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                    <p className="font-bold text-slate-700">No defective records match the selected filter.</p>
                    <p className="text-[11px] text-slate-400">Electoral records meet quality and completeness thresholds.</p>
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-slate-100 text-slate-700 border border-slate-200">
                        {rec.level}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{rec.name}</div>
                      <div className="text-[10px] font-mono text-slate-400">{rec.code}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{rec.parent}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {(rec.missingFields || []).map((f) => (
                          <span
                            key={f}
                            className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-mono text-[10px]"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${getSeverityBadgeColor(rec.severity)}`}>
                        {rec.severity}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-sm text-[11px]">
                      {rec.recommendation}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {onNavigateToImporter ? (
                        <button
                          onClick={onNavigateToImporter}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors cursor-pointer"
                        >
                          Repair Data
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400">Flagged</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ElectoralDataHealthDashboard;
