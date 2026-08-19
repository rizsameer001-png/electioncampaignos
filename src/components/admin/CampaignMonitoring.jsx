import React, { useState, useEffect } from 'react';
import {
  Activity,
  Search,
  Filter,
  Eye,
  Download,
  AlertTriangle,
  Layers,
  ChevronRight,
  ShieldCheck,
  Users,
  MapPin,
  TrendingUp,
  X,
  CheckCircle2
} from 'lucide-react';

export function CampaignMonitoring() {
  const [campaignsList, setCampaignsList] = useState([
    {
      id: 'cmp_001',
      candidateName: 'Rajesh Kumar',
      constituency: 'Varanasi',
      state: 'Uttar Pradesh',
      readinessScore: 84,
      volunteerCount: 1420,
      boothCoveragePct: 88,
      lastActivityDaysAgo: 1,
      sentimentScore: 68,
      electionProximityDays: 45,
      flags: []
    },
    {
      id: 'cmp_002',
      candidateName: 'Priya Sharma',
      constituency: 'Gorakhpur',
      state: 'Uttar Pradesh',
      readinessScore: 62,
      volunteerCount: 0,
      boothCoveragePct: 45,
      lastActivityDaysAgo: 8,
      sentimentScore: 42,
      electionProximityDays: 30,
      flags: ['Zero Volunteers', 'No Activity >7 Days', 'Low Sentiment (<50)']
    },
    {
      id: 'cmp_003',
      candidateName: 'Amit Verma',
      constituency: 'Patna Sahib',
      state: 'Bihar',
      readinessScore: 91,
      volunteerCount: 2850,
      boothCoveragePct: 96,
      lastActivityDaysAgo: 0,
      sentimentScore: 78,
      electionProximityDays: 60,
      flags: []
    },
    {
      id: 'cmp_004',
      candidateName: 'Suresh Patel',
      constituency: 'Indore',
      state: 'Madhya Pradesh',
      readinessScore: 78,
      volunteerCount: 890,
      boothCoveragePct: 72,
      lastActivityDaysAgo: 3,
      sentimentScore: 64,
      electionProximityDays: 90,
      flags: []
    }
  ]);

  useEffect(() => {
    fetch('/api/telemetry')
      .then(res => res.ok ? res.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          setCampaignsList(json.data);
        }
      })
      .catch(err => console.warn('Could not load telemetry from DB:', err));
  }, []);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [flagFilter, setFlagFilter] = useState('all');

  // Side-by-side comparison state (AD-M-006) - Max 3
  const [selectedForComparison, setSelectedForComparison] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  // Drill-down read-only view state (AD-M-002)
  const [drilldownCampaign, setDrilldownCampaign] = useState(null);

  const filteredCampaigns = campaignsList.filter(c => {
    const matchesSearch = c.candidateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.constituency.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesState = stateFilter === 'all' || c.state === stateFilter;
    const matchesFlag = flagFilter === 'all' ||
                        (flagFilter === 'flagged' && c.flags.length > 0) ||
                        (flagFilter === 'clean' && c.flags.length === 0);
    return matchesSearch && matchesState && matchesFlag;
  });

  const toggleSelectCompare = (campaign) => {
    if (selectedForComparison.some(c => c.id === campaign.id)) {
      setSelectedForComparison(selectedForComparison.filter(c => c.id !== campaign.id));
    } else {
      if (selectedForComparison.length >= 3) {
        alert('You can compare a maximum of 3 campaigns side-by-side.');
        return;
      }
      setSelectedForComparison([...selectedForComparison, campaign]);
    }
  };

  const handleExportPDF = (campaign) => {
    alert(`Generating & downloading PDF Summary Report for Campaign: ${campaign.candidateName} (${campaign.constituency})...`);
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Title */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Activity className="w-6 h-6 text-blue-600" />
            <h1 className="text-xl font-bold text-slate-900">Live Campaign Telemetry & Monitoring</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Track active candidate campaigns, booth coverage, readiness scores, flags & side-by-side comparisons
          </p>
        </div>

        {selectedForComparison.length > 0 && (
          <button
            onClick={() => setShowCompareModal(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-xs transition-all flex items-center space-x-1.5"
          >
            <Layers className="w-4 h-4" />
            <span>Compare Selected ({selectedForComparison.length}/3)</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search candidate or constituency..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-hidden"
            />
          </div>

          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-hidden"
          >
            <option value="all">All States</option>
            <option value="Uttar Pradesh">Uttar Pradesh</option>
            <option value="Bihar">Bihar</option>
            <option value="Madhya Pradesh">Madhya Pradesh</option>
          </select>

          <select
            value={flagFilter}
            onChange={(e) => setFlagFilter(e.target.value)}
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-hidden"
          >
            <option value="all">All Campaigns</option>
            <option value="flagged">⚠️ Flagged / Risk Campaigns</option>
            <option value="clean">✅ Healthy Campaigns</option>
          </select>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                <th className="p-3.5 w-10">Compare</th>
                <th className="p-3.5">Candidate & Constituency</th>
                <th className="p-3.5">Readiness Score</th>
                <th className="p-3.5">Ground Volunteers</th>
                <th className="p-3.5">Booth Coverage</th>
                <th className="p-3.5">Last Activity</th>
                <th className="p-3.5">Risk Flags</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCampaigns.map((c) => {
                const isSelected = selectedForComparison.some(item => item.id === c.id);
                return (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectCompare(c)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900">{c.candidateName}</div>
                      <div className="text-[11px] text-slate-400">{c.constituency}, {c.state}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center space-x-2">
                        <span className="font-black text-slate-900">{c.readinessScore}/100</span>
                        <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${c.readinessScore >= 80 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                            style={{ width: `${c.readinessScore}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 font-bold text-slate-800">{c.volunteerCount.toLocaleString()}</td>
                    <td className="p-3.5 font-bold text-purple-700">{c.boothCoveragePct}%</td>
                    <td className="p-3.5 text-slate-500">
                      {c.lastActivityDaysAgo === 0 ? 'Today' : `${c.lastActivityDaysAgo}d ago`}
                    </td>
                    <td className="p-3.5">
                      {c.flags.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {c.flags.map((flg, idx) => (
                            <span key={idx} className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-extrabold rounded">
                              ⚠️ {flg}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-emerald-600 font-bold flex items-center">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Healthy
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-right space-x-1">
                      <button
                        onClick={() => setDrilldownCampaign(c)}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Drill-down Read-Only Dashboard"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleExportPDF(c)}
                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                        title="Export PDF Summary"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Side-by-Side Comparison Modal (AD-M-006) */}
      {showCompareModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-4xl w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Layers className="w-5 h-5 text-indigo-600" />
                <span>Side-by-Side Campaign Comparison ({selectedForComparison.length} Campaigns)</span>
              </h3>
              <button onClick={() => setShowCompareModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {selectedForComparison.map((cmp) => (
                <div key={cmp.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900">{cmp.candidateName}</h4>
                    <p className="text-slate-500 font-medium">{cmp.constituency}, {cmp.state}</p>
                  </div>

                  <div className="space-y-2 border-t border-slate-200 pt-2 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Readiness Score:</span>
                      <strong className="text-slate-900">{cmp.readinessScore}/100</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Active Volunteers:</span>
                      <strong className="text-slate-900">{cmp.volunteerCount}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Booth Coverage:</span>
                      <strong className="text-purple-700">{cmp.boothCoveragePct}%</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Net Sentiment:</span>
                      <strong className="text-emerald-700">+{cmp.sentimentScore}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setShowCompareModal(false)}
                className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl"
              >
                Close Comparison
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drill-down Read-Only Modal (AD-M-002) */}
      {drilldownCampaign && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                  Read-Only Admin Drill-Down
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  {drilldownCampaign.candidateName} — {drilldownCampaign.constituency}
                </h3>
              </div>
              <button onClick={() => setDrilldownCampaign(null)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold block">READINESS</span>
                <span className="text-xl font-black text-slate-900">{drilldownCampaign.readinessScore}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold block">VOLUNTEERS</span>
                <span className="text-xl font-black text-blue-600">{drilldownCampaign.volunteerCount}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold block">BOOTH COVERAGE</span>
                <span className="text-xl font-black text-purple-600">{drilldownCampaign.boothCoveragePct}%</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold block">SENTIMENT</span>
                <span className="text-xl font-black text-emerald-600">+{drilldownCampaign.sentimentScore}</span>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setDrilldownCampaign(null)}
                className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl"
              >
                Exit Inspection View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
