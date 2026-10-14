// src/components/telemetry/BoothCanvassingIntelligence.jsx
import React, { useState, useMemo, useEffect } from 'react';
import { fetchMapIntelligence } from '../../services/telemetryService';
import {
  Users,
  MapPin,
  Flame,
  Radio,
  Filter,
  CheckCircle2,
  TrendingUp,
  Clock,
  Compass,
  FileSpreadsheet,
  Download,
  Share2,
  ShieldAlert,
  Footprints,
  PhoneCall,
  UserCheck,
  Megaphone,
  Search,
  RefreshCw,
  Sliders,
  ChevronRight,
  Printer,
  Sparkles,
  BarChart3,
  Layers,
  ArrowUpRight,
  CheckSquare,
  AlertTriangle,
  Award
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
  PieChart,
  Pie,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts';

const DEMO_PAGES = Array.from({ length: 15 }, (_, i) => ({
  pageNumber: i + 1,
  pramukhName: ['Aarav Patel', 'Ramesh Chandra', 'Suresh Gupta', 'Kavita Mishra', 'Priya Sharma', 'Sunita Devi', 'Vikram Singh', 'Ananya Gupta', 'Rohan Das', 'Alok Verma'][i % 10],
  phone: `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`,
  voterCount: Math.floor(45 + Math.random() * 25),
  coveredCount: Math.floor(30 + Math.random() * 30),
  status: ['Fully Covered', 'In Progress', 'Scheduled', 'Pending'][i % 4]
}));

export const BoothCanvassingIntelligence = ({ allBooths = [] }) => {
  const [internalBooths, setInternalBooths] = useState([]);
  const [isLoadingBooths, setIsLoadingBooths] = useState(false);

  // Load booths from authoritative telemetry service when allBooths is not supplied via props
  useEffect(() => {
    if (!allBooths || allBooths.length === 0) {
      let isMounted = true;
      setIsLoadingBooths(true);
      fetchMapIntelligence()
        .then(data => {
          if (isMounted && Array.isArray(data)) {
            setInternalBooths(data);
          }
        })
        .catch(err => {
          console.error('[BoothCanvassingIntelligence] fetchMapIntelligence failed:', err);
        })
        .finally(() => {
          if (isMounted) setIsLoadingBooths(false);
        });
      return () => {
        isMounted = false;
      };
    }
  }, [allBooths]);

  // Unified authoritative booths collection
  const booths = useMemo(() => {
    return (allBooths && allBooths.length > 0) ? allBooths : internalBooths;
  }, [allBooths, internalBooths]);

  const [selectedBoothId, setSelectedBoothId] = useState(() => booths[0]?.id || '');
  const [canvassMode, setCanvassMode] = useState('ALL'); // 'ALL' | 'PERSUASION' | 'GOTV' | 'FIRST_TIME'
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState('ALL');
  const [turnoutSimulationBoost, setTurnoutSimulationBoost] = useState(15); // Percentage canvassing intensity
  const [isExporting, setIsExporting] = useState(false);

  // Sync selected booth when booths becomes available
  useEffect(() => {
    if ((!selectedBoothId || !booths.some(b => b.id === selectedBoothId)) && booths.length > 0) {
      setSelectedBoothId(booths[0].id);
    }
  }, [booths, selectedBoothId]);

  // Active selected booth
  const currentBooth = useMemo(() => {
    return booths.find(b => b.id === selectedBoothId) || booths[0] || null;
  }, [booths, selectedBoothId]);

  // Turnout Forecasting Calculation
  const turnoutForecast = useMemo(() => {
    const baselineTurnout = currentBooth?.voterTurnout || 62;
    const volunteerImpact = Math.round(((currentBooth?.assignedVolunteers ?? currentBooth?.volunteerCount) || 2) * 1.8);
    const canvassBoost = Math.round((turnoutSimulationBoost / 100) * 8.5);
    const projectedTurnout = Math.min(94, Math.max(45, baselineTurnout + volunteerImpact + canvassBoost));
    const winMarginProjected = Math.round(projectedTurnout * 0.58 - 32);
    const totalVoters = currentBooth?.votersTotal ?? currentBooth?.totalElectorate ?? 1200;

    return {
      baselineTurnout,
      projectedTurnout,
      lift: projectedTurnout - baselineTurnout,
      winMarginProjected,
      expectedVotes: Math.round((totalVoters * projectedTurnout) / 100),
      targetMarginVotes: Math.round((totalVoters * (projectedTurnout * 0.58)) / 100)
    };
  }, [currentBooth, turnoutSimulationBoost]);

  // Canvassing Run Sheet Data (Voters in selected booth)
  const runSheetVoters = useMemo(() => {
    const names = [
      'Santosh Mishra', 'Sunita Devi', 'Rajendra Gupta', 'Pooja Verma', 'Amitesh Singh',
      'Dr. Alok Nath', 'Ritu Srivastava', 'Virendra Singh', 'Mohd. Imran', 'Shalini Pandey',
      'Kailash Nath', 'Geeta Sharma', 'Abhishek Jaiswal', 'Farhan Akhtar', 'Neelam Tiwari'
    ];
    const issuesList = ['Power Subsidies', 'Ghat Cleanliness', 'Youth Employment', 'Trader GST', 'Road Drainage', 'Healthcare Access'];

    return names.map((name, idx) => {
      const age = 18 + (idx * 4) % 65;
      const gender = idx % 2 === 0 ? 'Male' : 'Female';
      const sentiment = idx % 3 === 0 ? 'Strong Supporter' : idx % 3 === 1 ? 'Undecided' : 'Lean Supporter';
      const houseNo = `${Math.floor(idx / 3) + 12}/B-${(idx % 6) + 1}`;
      const isFirstTime = age <= 23;
      const priority = sentiment === 'Undecided' ? 'HIGH' : isFirstTime ? 'MEDIUM' : 'NORMAL';

      return {
        id: `vtr-${idx + 1}`,
        serialNo: (idx + 1) * 32,
        epicNo: `UP/${currentBooth?.wardCode || '14'}/102/${1000 + idx}`,
        name,
        age,
        gender,
        houseNo,
        sentiment,
        isFirstTime,
        priority,
        primaryIssue: issuesList[idx % issuesList.length],
        contactStatus: idx % 4 === 0 ? 'Uncontacted' : idx % 4 === 1 ? 'Door Knocked' : idx % 4 === 2 ? 'Phone Verified' : 'Pledged Support',
        assignedPanna: `Page ${(idx % 12) + 1}`
      };
    }).filter(v => {
      if (canvassMode === 'PERSUASION') return v.sentiment === 'Undecided';
      if (canvassMode === 'GOTV') return v.sentiment === 'Strong Supporter' || v.sentiment === 'Lean Supporter';
      if (canvassMode === 'FIRST_TIME') return v.isFirstTime;
      return true;
    }).filter(v => {
      if (filterPriority === 'ALL') return true;
      return v.priority === filterPriority;
    }).filter(v => {
      if (!searchQuery) return true;
      return v.name.toLowerCase().includes(searchQuery.toLowerCase()) || v.epicNo.toLowerCase().includes(searchQuery.toLowerCase()) || v.houseNo.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [currentBooth, canvassMode, filterPriority, searchQuery]);

  // Demographic radar metrics
  const demographicRadar = [
    { subject: 'Gen Z (18-25)', value: 85, fullMark: 100 },
    { subject: 'Young Pros (26-40)', value: 72, fullMark: 100 },
    { subject: 'Middle Age (41-60)', value: 68, fullMark: 100 },
    { subject: 'Seniors (60+)', value: 80, fullMark: 100 },
    { subject: 'Women Parity', value: 78, fullMark: 100 },
    { subject: 'Merchant Cluster', value: 90, fullMark: 100 }
  ];

  // Local Issue Distribution
  const issueDistribution = [
    { name: 'Power & Subsidies', count: 320, color: '#3b82f6' },
    { name: 'Roads & Drainage', count: 280, color: '#10b981' },
    { name: 'Youth Employment', count: 240, color: '#f59e0b' },
    { name: 'Ghat Cleanliness', count: 210, color: '#8b5cf6' },
    { name: 'Health Clinics', count: 150, color: '#ec4899' }
  ];

  const handlePrintRunSheet = () => {
    setIsExporting(true);
    setTimeout(() => {
      window.print();
      setIsExporting(false);
    }, 400);
  };

  const handleExportCSV = () => {
    if (!currentBooth) return;
    const csvContent = "data:text/csv;charset=utf-8," 
      + ["Serial No,EPIC No,Name,Age,Gender,House No,Sentiment,Priority,Primary Issue,Contact Status,Panna Pramukh Page"]
      .concat(runSheetVoters.map(v => `${v.serialNo},${v.epicNo},"${v.name}",${v.age},${v.gender},"${v.houseNo}","${v.sentiment}","${v.priority}","${v.primaryIssue}","${v.contactStatus}","${v.assignedPanna}"`))
      .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Booth_${currentBooth?.code || currentBooth?.id || 'Roster'}_Canvassing_RunSheet.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-6 md:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[11px] font-extrabold uppercase rounded-full tracking-wider flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                Phase 4: Field Telemetry & Canvassing Intelligence
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <Footprints className="w-8 h-8 text-indigo-400" />
              <span>Booth Canvassing, Turnout Forecast & Telemetry Hub</span>
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl font-medium leading-relaxed">
              Deploy door-to-door volunteer run sheets, simulate turnout probability elasticity, track Panna Pramukh coverage milestones, and map hyper-local voter sentiments at the polling station level.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handlePrintRunSheet}
              disabled={isExporting}
              className="px-4 py-2.5 bg-slate-800/90 hover:bg-slate-700 text-white font-bold text-xs rounded-xl border border-slate-700 flex items-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-300" />
              <span>Print Run Sheet</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export CSV Roster</span>
            </button>
          </div>
        </div>
      </div>

      {/* Booth Selector & Turnout Simulation Header Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Booth Selector & Master Meta */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">SELECT POLLING BOOTH</span>
            <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 font-bold text-[10px] rounded-full border border-indigo-100">
              {booths.length} Anchored Booths
            </span>
          </div>

          <select
            value={selectedBoothId}
            onChange={(e) => setSelectedBoothId(e.target.value)}
            disabled={booths.length === 0}
            className="w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer disabled:opacity-50"
          >
            {booths.length === 0 ? (
              <option value="" disabled>No booths available</option>
            ) : (
              booths.map(b => (
                <option key={b.id} value={b.id}>
                  {b.code || b.id || (b.number ? `Booth #${b.number}` : 'Booth')} - {b.name} ({b.wardName || b.ward || 'General'})
                </option>
              ))
            )}
          </select>

          <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-100 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Ward Segment:</span>
              <strong className="text-slate-900">{currentBooth?.wardName || currentBooth?.ward || 'Unassigned'}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Registered Electors:</span>
              <strong className="text-slate-900">{(currentBooth?.votersTotal ?? currentBooth?.totalElectorate ?? 0).toLocaleString()} Voters</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Contacted Electorate:</span>
              <strong className="text-emerald-700 font-bold">{(currentBooth?.votersContacted ?? currentBooth?.contactedVoters ?? 0).toLocaleString()} ({Math.round((((currentBooth?.votersContacted ?? currentBooth?.contactedVoters) || 0) / ((currentBooth?.votersTotal ?? currentBooth?.totalElectorate) || 1)) * 100)}%)</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Field Volunteers Deployed:</span>
              <span className="font-bold text-indigo-700 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                {currentBooth?.assignedVolunteers ?? currentBooth?.volunteerCount ?? 0} Active
              </span>
            </div>
          </div>
        </div>

        {/* Turnout Probability Forecasting Engine */}
        <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 p-5 rounded-3xl text-white border border-indigo-800 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">PREDICTIVE ANALYTICS</span>
              <h3 className="text-lg font-black text-white mt-0.5 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                Turnout Probability Forecast
              </h3>
            </div>
            <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 font-mono font-bold text-xs rounded-lg border border-emerald-500/30">
              +{turnoutForecast.lift}% Lift
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
              <span className="text-slate-400 block text-[10px] font-bold">PROJECTED TURNOUT</span>
              <strong className="text-2xl font-black text-emerald-400">{turnoutForecast.projectedTurnout}%</strong>
              <p className="text-[10px] text-slate-300 mt-0.5">vs {turnoutForecast.baselineTurnout}% 2022 Base</p>
            </div>
            <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
              <span className="text-slate-400 block text-[10px] font-bold">PROJECTED VOTES CAST</span>
              <strong className="text-2xl font-black text-indigo-200">{turnoutForecast.expectedVotes}</strong>
              <p className="text-[10px] text-slate-300 mt-0.5">{turnoutForecast.targetMarginVotes} Target Margin</p>
            </div>
          </div>

          {/* Simulation Slider */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-300 font-medium">Canvassing Intensity Boost:</span>
              <span className="font-bold text-indigo-300">{turnoutSimulationBoost}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="40"
              value={turnoutSimulationBoost}
              onChange={(e) => setTurnoutSimulationBoost(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-400"
            />
          </div>
        </div>

        {/* Panna Pramukh Coverage Milestones */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">PANNA PRAMUKH MATRIX</span>
              <h3 className="text-base font-black text-slate-900 mt-0.5 flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-blue-600" />
                Voter Roll Page-Level Coverage
              </h3>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
              12/15 Pages Active
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {DEMO_PAGES.map((page) => (
              <div
                key={page.pageNumber}
                className={`p-2 rounded-xl border text-center transition-all ${
                  page.status === 'Fully Covered'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : page.status === 'In Progress'
                    ? 'bg-blue-50 border-blue-200 text-blue-800'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
                title={`Panna ${page.pageNumber}: ${page.pramukhName} (${page.coveredCount}/${page.voterCount} covered)`}
              >
                <span className="text-[10px] font-black block">P-{page.pageNumber}</span>
                <span className="text-[9px] font-bold opacity-80">{page.voterCount > 0 ? Math.round((page.coveredCount / page.voterCount) * 100) : 0}%</span>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center text-[11px] text-slate-500 font-medium pt-2 border-t border-slate-100">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Covered</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500" /> In Progress</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-slate-300" /> Pending</span>
          </div>
        </div>
      </div>

      {/* Visual Telemetry: Demographic Radar & Key Local Issues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Demographic Affinity Radar */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-indigo-600" />
                <span>Demographic Cohort Penetration & Affinity</span>
              </h3>
              <p className="text-xs text-slate-500">Relative campaign strength across age brackets, gender and vocational clusters.</p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={demographicRadar}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#475569', fontSize: 11, fontWeight: 'bold' }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Radar name="Affinity Index" dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.4} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Hyper-Local Civic Issue Anchor */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-500" />
                <span>Hyper-Local Voter Priority Issues</span>
              </h3>
              <p className="text-xs text-slate-500">Citizen concerns recorded during volunteer doorstep canvassing.</p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={issueDistribution} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fontWeight: 'bold' }} width={120} />
                <Tooltip />
                <Bar dataKey="count" radius={[0, 8, 8, 0]}>
                  {issueDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Interactive Canvassing Walk Sheet & Roster */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Filter Bar */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Footprints className="w-5 h-5 text-indigo-600" />
              <span>Doorstep Canvassing Run Sheet ({runSheetVoters.length} Targets)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Assigned field targets for {currentBooth?.name || 'this polling booth'}.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Segment Filter */}
            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                onClick={() => setCanvassMode('ALL')}
                className={`px-3 py-1.5 rounded-lg transition-all ${canvassMode === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                All Voters
              </button>
              <button
                onClick={() => setCanvassMode('PERSUASION')}
                className={`px-3 py-1.5 rounded-lg transition-all ${canvassMode === 'PERSUASION' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Persuasion (Undecided)
              </button>
              <button
                onClick={() => setCanvassMode('GOTV')}
                className={`px-3 py-1.5 rounded-lg transition-all ${canvassMode === 'GOTV' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                GOTV Supporters
              </button>
              <button
                onClick={() => setCanvassMode('FIRST_TIME')}
                className={`px-3 py-1.5 rounded-lg transition-all ${canvassMode === 'FIRST_TIME' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                First-Time (18-23)
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search voter, house #..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-3.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Voter Run Sheet Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <th className="py-3 px-4">Serial / EPIC</th>
                <th className="py-3 px-4">Constituent Profile</th>
                <th className="py-3 px-4">House Address</th>
                <th className="py-3 px-4">Sentiment & Likelihood</th>
                <th className="py-3 px-4">Primary Issue</th>
                <th className="py-3 px-4">Panna Pramukh</th>
                <th className="py-3 px-4 text-right">Canvass Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {runSheetVoters.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">#{v.serialNo}</div>
                    <div className="font-mono text-[10px] text-indigo-600 font-bold">{v.epicNo}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      {v.name}
                      {v.isFirstTime && (
                        <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 rounded text-[9px] font-black">
                          1st Time
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400">{v.age} Yrs • {v.gender}</div>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-700">
                    {v.houseNo}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-black ${
                      v.sentiment === 'Strong Supporter'
                        ? 'bg-emerald-100 text-emerald-800'
                        : v.sentiment === 'Lean Supporter'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {v.sentiment}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 font-medium">
                    {v.primaryIssue}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-800">
                    {v.assignedPanna}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold ${
                      v.contactStatus === 'Pledged Support'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : v.contactStatus === 'Door Knocked'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {v.contactStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default BoothCanvassingIntelligence;
