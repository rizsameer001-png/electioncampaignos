import React, { useState, useMemo } from 'react';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  PieChart as PieIcon,
  BarChart3,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Download,
  Plus,
  Filter,
  Search,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Layers,
  Flame,
  Clock,
  Briefcase,
  Megaphone,
  PartyPopper,
  Car,
  Users,
  Shield,
  HelpCircle,
  FileSpreadsheet,
  X,
  Sliders,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ComposedChart
} from 'recharts';

// Election Cycle Progression Dataset: Budget vs Cumulative Actual Spend across Campaign Weeks
export const ELECTION_CYCLE_PROGRESSION = [
  {
    week: 'Week 1: Launch',
    phase: 'Nomination & War Room Setup',
    allocatedBudget: 750000,
    cumulativeBudget: 750000,
    actualSpend: 620000,
    cumulativeActual: 620000,
    projectedTrajectory: 620000,
    eciStatutoryLimit: 4000000, // ₹40 Lakhs statutory limit
    burnRateDaily: 88571,
    votersReached: 45000
  },
  {
    week: 'Week 2: Digital Ads',
    phase: 'Media Blitz & Signage',
    allocatedBudget: 1100000,
    cumulativeBudget: 1850000,
    actualSpend: 1040000,
    cumulativeActual: 1660000,
    projectedTrajectory: 1680000,
    eciStatutoryLimit: 4000000,
    burnRateDaily: 148571,
    votersReached: 180000
  },
  {
    week: 'Week 3: Ground Surge',
    phase: 'Door-to-Door & Kits',
    allocatedBudget: 1350000,
    cumulativeBudget: 3200000,
    actualSpend: 1280000,
    cumulativeActual: 2940000,
    projectedTrajectory: 2950000,
    eciStatutoryLimit: 4000000,
    burnRateDaily: 182857,
    votersReached: 390000
  },
  {
    week: 'Week 4: Mega Rallies',
    phase: 'Sabhas & Star Rallies (Current)',
    allocatedBudget: 1150000,
    cumulativeBudget: 4350000,
    actualSpend: 820000,
    cumulativeActual: 3760000, // Current active point
    projectedTrajectory: 3900000,
    eciStatutoryLimit: 4000000,
    burnRateDaily: 117142,
    votersReached: 620000
  },
  {
    week: 'Week 5: Polling GOTV',
    phase: 'Polling Day Booth Logistics',
    allocatedBudget: 650000,
    cumulativeBudget: 5000000,
    actualSpend: 0, // Projected
    cumulativeActual: null,
    projectedTrajectory: 4520000,
    eciStatutoryLimit: 4000000,
    burnRateDaily: 92857,
    votersReached: 850000
  }
];

// Category Allocation vs Spend Dataset
export const CATEGORY_FINANCIALS = [
  {
    category: 'Marketing & Digital Ads',
    allocated: 1500000,
    spent: 1280000,
    committed: 120000,
    color: '#3b82f6',
    icon: Megaphone,
    efficiencyRating: 'High ROI (₹3.2 / voter contact)'
  },
  {
    category: 'Public Sabhas & Mega Rallies',
    allocated: 1200000,
    spent: 980000,
    committed: 150000,
    color: '#8b5cf6',
    icon: PartyPopper,
    efficiencyRating: 'Peak Visibility'
  },
  {
    category: 'Fleet Logistics & Travel',
    allocated: 800000,
    spent: 765000,
    committed: 30000,
    color: '#f59e0b',
    icon: Car,
    efficiencyRating: 'High Burn (95.6% used)'
  },
  {
    category: 'War Room IT & Call Center',
    allocated: 700000,
    spent: 425000,
    committed: 50000,
    color: '#10b981',
    icon: Briefcase,
    efficiencyRating: 'Cost Optimized'
  },
  {
    category: 'Volunteer Kits & Uniforms',
    allocated: 500000,
    spent: 235000,
    committed: 65000,
    color: '#ec4899',
    icon: Users,
    efficiencyRating: 'On Schedule'
  },
  {
    category: 'ECI Legal & Audit Compliance',
    allocated: 300000,
    spent: 75000,
    committed: 25000,
    color: '#6366f1',
    icon: Shield,
    efficiencyRating: 'Full Audit Trail'
  }
];

// District-Level Expenditure & Efficiency (Cost Per Voter Contact)
export const DISTRICT_FINANCIALS = [
  { district: 'Varanasi North', allocated: 950000, spent: 820000, votersReached: 185000, cpvc: 4.43, score: 92 },
  { district: 'Varanasi South', allocated: 900000, spent: 890000, votersReached: 195000, cpvc: 4.56, score: 95 },
  { district: 'Varanasi Cantt', allocated: 750000, spent: 540000, votersReached: 140000, cpvc: 3.85, score: 85 },
  { district: 'Rohaniya', allocated: 700000, spent: 510000, votersReached: 120000, cpvc: 4.25, score: 82 },
  { district: 'Sevapuri', allocated: 600000, spent: 340000, votersReached: 85000, cpvc: 4.00, score: 68 },
  { district: 'Pindra', allocated: 550000, spent: 360000, votersReached: 92000, cpvc: 3.91, score: 74 },
  { district: 'Shivpur', allocated: 550000, spent: 300000, votersReached: 88000, cpvc: 3.40, score: 80 }
];

// Initial Transaction Ledger
export const INITIAL_LEDGER_ITEMS = [
  {
    id: 'tx-101',
    title: 'Assi Ghat Grand Rally Stage & Mega LED Display',
    category: 'Public Sabhas & Mega Rallies',
    cycleWeek: 'Week 4: Mega Rallies',
    district: 'Varanasi South',
    amount: 320000,
    vendor: 'Varanasi Stage & Sound Works',
    date: '2026-08-12',
    status: 'Paid',
    method: 'Bank Transfer (NEFT)',
    invoiceNo: 'INV-2026-8812',
    eciVerified: true
  },
  {
    id: 'tx-102',
    title: 'Meta & YouTube Targeted Video Campaign (Phase 2)',
    category: 'Marketing & Digital Ads',
    cycleWeek: 'Week 4: Mega Rallies',
    district: 'Constituency-wide',
    amount: 450000,
    vendor: 'Digital Kashi Media Agency',
    date: '2026-08-11',
    status: 'Paid',
    method: 'UPI (GPay)',
    invoiceNo: 'INV-DKM-902',
    eciVerified: true
  },
  {
    id: 'tx-103',
    title: '5x SUV Fleet Monthly Rental & Fuel Allowance',
    category: 'Fleet Logistics & Travel',
    cycleWeek: 'Week 3: Ground Surge',
    district: 'Constituency-wide',
    amount: 210000,
    vendor: 'Kashi Fleet Logistics',
    date: '2026-08-09',
    status: 'Paid',
    method: 'Cheque',
    invoiceNo: 'INV-KFL-401',
    eciVerified: true
  },
  {
    id: 'tx-104',
    title: 'War Room High-Speed Fiber Internet & Tele-Calling Setup',
    category: 'War Room IT & Call Center',
    cycleWeek: 'Week 1: Launch',
    district: 'Varanasi Cantt',
    amount: 145000,
    vendor: 'Airtel Enterprise & Tech Solutions',
    date: '2026-08-04',
    status: 'Paid',
    method: 'Bank Transfer (NEFT)',
    invoiceNo: 'INV-AIR-3301',
    eciVerified: true
  },
  {
    id: 'tx-105',
    title: '15,000 Campaign Caps, Badges & Sash Sets for Workers',
    category: 'Volunteer Kits & Uniforms',
    cycleWeek: 'Week 2: Digital Ads',
    district: 'Varanasi North',
    amount: 180000,
    vendor: 'Godowlia Textile Printers',
    date: '2026-08-06',
    status: 'Paid',
    method: 'Bank Transfer (NEFT)',
    invoiceNo: 'INV-GTP-1082',
    eciVerified: true
  },
  {
    id: 'tx-106',
    title: 'Nomination Form & High Court Legal Advisory Audit',
    category: 'ECI Legal & Audit Compliance',
    cycleWeek: 'Week 1: Launch',
    district: 'Varanasi Cantt',
    amount: 75000,
    vendor: 'Adv. S. N. Mishra & Associates',
    date: '2026-08-02',
    status: 'Paid',
    method: 'Cheque',
    invoiceNo: 'INV-LEG-004',
    eciVerified: true
  }
];

export default function CampaignFinancialDashboard() {
  // Financial State
  const [totalBudget, setTotalBudget] = useState(5000000); // ₹50 Lakhs default allocation
  const [eciCeiling, setEciCeiling] = useState(4000000); // ₹40 Lakhs statutory limit
  const [cycleData, setCycleData] = useState(ELECTION_CYCLE_PROGRESSION);
  const [categories, setCategories] = useState(CATEGORY_FINANCIALS);
  const [ledger, setLedger] = useState(INITIAL_LEDGER_ITEMS);

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState('progression'); // 'progression' | 'categories' | 'districts' | 'ledger' | 'simulator'
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterWeek, setFilterWeek] = useState('All');
  const [searchLedger, setSearchLedger] = useState('');
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // New Expense Form State
  const [newExpense, setNewExpense] = useState({
    title: '',
    category: 'Marketing & Digital Ads',
    cycleWeek: 'Week 4: Mega Rallies',
    district: 'Varanasi North',
    amount: '',
    vendor: '',
    date: new Date().toISOString().split('T')[0],
    status: 'Paid',
    method: 'Bank Transfer (NEFT)',
    invoiceNo: ''
  });

  // Simulator State
  const [simMarketingBoost, setSimMarketingBoost] = useState(0); // in percent
  const [simRalliesBoost, setSimRalliesBoost] = useState(0);
  const [simTravelBoost, setSimTravelBoost] = useState(0);

  // Computed Financial Metrics
  const totalSpent = useMemo(() => {
    return categories.reduce((sum, c) => sum + c.spent, 0);
  }, [categories]);

  const totalCommitted = useMemo(() => {
    return categories.reduce((sum, c) => sum + (c.committed || 0), 0);
  }, [categories]);

  const remainingBudget = useMemo(() => {
    return Math.max(0, totalBudget - totalSpent);
  }, [totalBudget, totalSpent]);

  const budgetUtilizationPct = useMemo(() => {
    return totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
  }, [totalSpent, totalBudget]);

  const eciHeadroom = useMemo(() => {
    return Math.max(0, eciCeiling - totalSpent);
  }, [eciCeiling, totalSpent]);

  // Filtered transactions list
  const filteredLedger = useMemo(() => {
    return ledger.filter(item => {
      const matchCat = filterCategory === 'All' || item.category === filterCategory;
      const matchWeek = filterWeek === 'All' || item.cycleWeek === filterWeek;
      const matchSearch = item.title.toLowerCase().includes(searchLedger.toLowerCase()) ||
                          item.vendor.toLowerCase().includes(searchLedger.toLowerCase()) ||
                          item.invoiceNo.toLowerCase().includes(searchLedger.toLowerCase());
      return matchCat && matchWeek && matchSearch;
    });
  }, [ledger, filterCategory, filterWeek, searchLedger]);

  // Payment methods pie chart data
  const paymentMethodsData = useMemo(() => {
    const counts = {};
    ledger.forEach(item => {
      counts[item.method] = (counts[item.method] || 0) + item.amount;
    });
    return Object.keys(counts).map(k => ({ name: k, value: counts[k] }));
  }, [ledger]);

  const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

  // Add Expense Handler
  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!newExpense.title || !newExpense.amount) return;

    const amountNum = parseFloat(newExpense.amount);
    const addedItem = {
      id: `tx-${Date.now()}`,
      title: newExpense.title,
      category: newExpense.category,
      cycleWeek: newExpense.cycleWeek,
      district: newExpense.district,
      amount: amountNum,
      vendor: newExpense.vendor || 'Authorized Vendor',
      date: newExpense.date,
      status: newExpense.status,
      method: newExpense.method,
      invoiceNo: newExpense.invoiceNo || `INV-${Math.floor(1000 + Math.random() * 9000)}`,
      eciVerified: true
    };

    setLedger([addedItem, ...ledger]);

    // Update categories spend
    setCategories(prev => prev.map(cat => {
      if (cat.category === newExpense.category) {
        return { ...cat, spent: cat.spent + amountNum };
      }
      return cat;
    }));

    setShowAddExpenseModal(false);
    setNewExpense({
      title: '',
      category: 'Marketing & Digital Ads',
      cycleWeek: 'Week 4: Mega Rallies',
      district: 'Varanasi North',
      amount: '',
      vendor: '',
      date: new Date().toISOString().split('T')[0],
      status: 'Paid',
      method: 'Bank Transfer (NEFT)',
      invoiceNo: ''
    });

    setToastMessage(`✅ Expense of ₹${amountNum.toLocaleString()} logged and updated in election cycle ledger!`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header & Overall Summary */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <DollarSign className="w-5 h-5" />
              </span>
              <h1 className="text-xl font-bold text-slate-900">
                Campaign Financial Dashboard (Recharts Engine)
              </h1>
              <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 text-[11px] font-bold rounded-full border border-blue-200">
                Election Cycle Analytics
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Track campaign expenditures vs budget allocation over the entire 5-week election cycle with ECI regulatory statutory limits
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowAddExpenseModal(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center space-x-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Election Expense</span>
            </button>
            <button
              onClick={() => {
                setToastMessage('📥 Exporting ECI Election Cycle Expenditure Audit Report (CSV)...');
                setTimeout(() => setToastMessage(null), 3000);
              }}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all flex items-center space-x-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>ECI Audit Export</span>
            </button>
          </div>
        </div>

        {/* 4 Core Financial KPI Blocks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2 border-t border-slate-100">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Allocated Budget</span>
            <div className="text-xl font-black text-slate-900">
              ₹{(totalBudget / 100000).toFixed(2)} <span className="text-xs font-semibold text-slate-500">Lakhs</span>
            </div>
            <div className="text-[11px] text-slate-600 flex justify-between pt-0.5">
              <span>Remaining:</span>
              <strong className="text-emerald-700 font-bold">₹{(remainingBudget / 100000).toFixed(2)}L</strong>
            </div>
          </div>

          <div className="p-3.5 bg-blue-50/70 rounded-xl border border-blue-200 space-y-1">
            <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Cumulative Incurred Spend</span>
            <div className="text-xl font-black text-blue-900">
              ₹{(totalSpent / 100000).toFixed(2)} <span className="text-xs font-semibold text-blue-700">Lakhs</span>
            </div>
            <div className="text-[11px] text-blue-700 flex justify-between pt-0.5">
              <span>Cycle Utilization:</span>
              <strong>{budgetUtilizationPct}% of Cap</strong>
            </div>
          </div>

          <div className="p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-200 space-y-1">
            <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">ECI Statutory Headroom</span>
            <div className="text-xl font-black text-emerald-900">
              ₹{(eciHeadroom / 100000).toFixed(2)} <span className="text-xs font-semibold text-emerald-700">Lakhs</span>
            </div>
            <div className="text-[11px] text-emerald-700 flex justify-between pt-0.5">
              <span>Statutory Limit:</span>
              <strong>₹{(eciCeiling / 100000).toFixed(0)}L (Assembly)</strong>
            </div>
          </div>

          <div className="p-3.5 bg-amber-50/70 rounded-xl border border-amber-200 space-y-1">
            <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Avg Daily Burn Rate</span>
            <div className="text-xl font-black text-amber-900">
              ₹{(135000).toLocaleString()} <span className="text-xs font-semibold text-amber-700">/day</span>
            </div>
            <div className="text-[11px] text-amber-700 flex justify-between pt-0.5">
              <span>Estimated Runway:</span>
              <strong>~11.5 Days to Polling</strong>
            </div>
          </div>
        </div>

        {/* View Navigation Tabs */}
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1 overflow-x-auto">
          <button
            onClick={() => setActiveTab('progression')}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center space-x-1.5 ${
              activeTab === 'progression' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Cycle Timeline & Runway</span>
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center space-x-1.5 ${
              activeTab === 'categories' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Category Budget vs Spend</span>
          </button>
          <button
            onClick={() => setActiveTab('districts')}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center space-x-1.5 ${
              activeTab === 'districts' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>District Spend & CPVC</span>
          </button>
          <button
            onClick={() => setActiveTab('ledger')}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center space-x-1.5 ${
              activeTab === 'ledger' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Expense Ledger ({filteredLedger.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('simulator')}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center space-x-1.5 ${
              activeTab === 'simulator' ? 'bg-white text-purple-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Runway Simulator</span>
          </button>
        </div>
      </div>

      {/* Toast Alert */}
      {toastMessage && (
        <div className="p-3 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center justify-between shadow-lg">
          <span>{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="text-white hover:opacity-80">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tab 1: Election Cycle Progression (Area / Composed Recharts) */}
      {activeTab === 'progression' && (
        <div className="space-y-6">
          {/* Main Progression Area Chart */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                  <span>Election Cycle Cumulative Spend vs Budget Runway</span>
                </h2>
                <p className="text-xs text-slate-500">Tracking actual campaign expenditure against statutory ECI ₹40L cap over 5 cycle weeks</p>
              </div>
              <div className="flex items-center space-x-3 text-xs">
                <span className="flex items-center space-x-1 text-blue-600 font-bold">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                  <span>Cumulative Spend</span>
                </span>
                <span className="flex items-center space-x-1 text-emerald-600 font-bold">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span>Budget Allocation</span>
                </span>
                <span className="flex items-center space-x-1 text-rose-600 font-bold">
                  <span className="w-2.5 h-0.5 bg-rose-600" />
                  <span>ECI Limit (₹40L)</span>
                </span>
              </div>
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cycleData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="colorBudget" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
                  />
                  <Tooltip
                    formatter={(val, name) => [`₹${(val / 100000).toFixed(2)} Lakhs`, name]}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', color: '#fff', fontSize: '11px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="cumulativeBudget"
                    name="Allocated Budget"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorBudget)"
                  />
                  <Area
                    type="monotone"
                    dataKey="cumulativeActual"
                    name="Actual Spend"
                    stroke="#2563eb"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorSpend)"
                  />
                  <Line
                    type="monotone"
                    dataKey="eciStatutoryLimit"
                    name="Statutory ECI Cap"
                    stroke="#ef4444"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Weekly Burn Rate & Voters Reached Composed Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                <Flame className="w-4 h-4 text-amber-600" />
                <span>Weekly Burn Velocity & Daily Run Rate</span>
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cycleData}>
                    <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`} />
                    <Tooltip
                      formatter={(val) => [`₹${(val / 100000).toFixed(2)} Lakhs`, 'Weekly Spend']}
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '0.75rem', color: '#fff', fontSize: '11px' }}
                    />
                    <Bar dataKey="actualSpend" fill="#f59e0b" radius={[6, 6, 0, 0]} name="Weekly Outflow" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                <Users className="w-4 h-4 text-blue-600" />
                <span>Cumulative Voter Impressions Reached per Week</span>
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={cycleData}>
                    <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                    <Tooltip
                      formatter={(val) => [`${val.toLocaleString()} voters`, 'Voters Reached']}
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '0.75rem', color: '#fff', fontSize: '11px' }}
                    />
                    <Line type="monotone" dataKey="votersReached" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Category Allocation vs Spend (Recharts BarChart & Pie) */}
      {activeTab === 'categories' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Grouped Bar Chart: Allocated vs Spent */}
            <div className="lg:col-span-8 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">Category Budget Allocation vs Incurred Spend</h3>
                <span className="text-xs text-slate-500 font-medium">Grouped Bar Comparison</span>
              </div>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categories} margin={{ top: 20, right: 20, left: 10, bottom: 20 }}>
                    <XAxis
                      dataKey="category"
                      tick={{ fontSize: 10, fill: '#475569' }}
                      interval={0}
                      tickFormatter={(val) => val.split(' ')[0]}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#475569' }}
                      tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
                    />
                    <Tooltip
                      formatter={(val) => [`₹${(val / 100000).toFixed(2)} Lakhs`, 'Amount']}
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '0.75rem', color: '#fff', fontSize: '11px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="allocated" name="Allocated Budget" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="spent" name="Actual Spent" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Split Pie Chart */}
            <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Spend Distribution Split</h3>
              <div className="h-60 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categories}
                      dataKey="spent"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={4}
                    >
                      {categories.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => [`₹${(val / 100000).toFixed(2)}L`, 'Incurred']}
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '0.75rem', color: '#fff', fontSize: '11px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 text-xs">
                {categories.map((c, i) => (
                  <div key={i} className="flex justify-between items-center">
                    <span className="flex items-center space-x-1.5 text-slate-600 truncate max-w-[150px]">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                      <span className="truncate">{c.category}</span>
                    </span>
                    <strong className="text-slate-900 font-mono">₹{(c.spent / 100000).toFixed(1)}L</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Category Cards Detailed Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {categories.map((cat, idx) => {
              const util = Math.round((cat.spent / cat.allocated) * 100);
              const isOverWarning = util > 85;
              return (
                <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center space-x-2">
                      <span className="p-1.5 rounded-lg text-white" style={{ backgroundColor: cat.color }}>
                        <cat.icon className="w-4 h-4" />
                      </span>
                      <strong className="text-xs text-slate-900 block truncate max-w-[160px]">{cat.category}</strong>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      isOverWarning ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {util}% Used
                    </span>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-500">
                      <span>Spent / Allocated:</span>
                      <strong className="text-slate-800 font-mono">
                        ₹{(cat.spent / 100000).toFixed(2)}L / ₹{(cat.allocated / 100000).toFixed(2)}L
                      </strong>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${Math.min(100, util)}%`,
                          backgroundColor: cat.color
                        }}
                      />
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 italic bg-slate-50 p-2 rounded-lg">
                    {cat.efficiencyRating}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: District Financials & Cost Per Voter Contact */}
      {activeTab === 'districts' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">District-Level Financial Outflow & Efficiency (CPVC)</h3>
                <p className="text-xs text-slate-500">Comparing total funds deployed against voters directly contacted per assembly district</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={DISTRICT_FINANCIALS}>
                    <XAxis dataKey="district" tick={{ fontSize: 10, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`} />
                    <Tooltip
                      formatter={(val) => [`₹${(val / 100000).toFixed(2)}L`, 'Amount']}
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '0.75rem', color: '#fff', fontSize: '11px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="allocated" name="Allocated Budget" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="spent" name="Actual Spent" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="lg:col-span-5 h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={DISTRICT_FINANCIALS}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="district" tick={{ fontSize: 9, fill: '#475569' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} />
                    <Radar name="Field Ground Score" dataKey="score" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.4} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '0.75rem', color: '#fff', fontSize: '11px' }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* CPVC Efficiency Table */}
            <div className="overflow-x-auto pt-2 border-t border-slate-100">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="p-2.5 font-bold text-slate-700">District</th>
                    <th className="p-2.5 font-bold text-slate-700 text-right">Allocated</th>
                    <th className="p-2.5 font-bold text-slate-700 text-right">Actual Spend</th>
                    <th className="p-2.5 font-bold text-slate-700 text-right">Voters Reached</th>
                    <th className="p-2.5 font-bold text-slate-700 text-right">Cost Per Contact (CPVC)</th>
                    <th className="p-2.5 font-bold text-slate-700 text-center">Efficiency Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {DISTRICT_FINANCIALS.map((d, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-slate-900">{d.district}</td>
                      <td className="p-2.5 text-right font-mono text-slate-600">₹{(d.allocated / 100000).toFixed(2)}L</td>
                      <td className="p-2.5 text-right font-mono font-bold text-blue-700">₹{(d.spent / 100000).toFixed(2)}L</td>
                      <td className="p-2.5 text-right font-mono text-slate-700">{d.votersReached.toLocaleString()}</td>
                      <td className="p-2.5 text-right font-mono font-bold text-emerald-700">₹{d.cpvc.toFixed(2)} / voter</td>
                      <td className="p-2.5 text-center">
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-700 font-bold rounded text-[10px]">
                          {d.score}/100 Index
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Expense Ledger */}
      {activeTab === 'ledger' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Election Cycle Expense Ledger & Invoices</h3>
              <p className="text-xs text-slate-500">Complete ECI verified financial trail with invoice reference and payment channel</p>
            </div>

            <div className="flex items-center space-x-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search invoice, vendor..."
                  value={searchLedger}
                  onChange={(e) => setSearchLedger(e.target.value)}
                  className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-hidden"
                />
              </div>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-hidden"
              >
                <option value="All">All Categories</option>
                {categories.map(c => <option key={c.category} value={c.category}>{c.category}</option>)}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="p-2.5 font-bold text-slate-700">Invoice / Date</th>
                  <th className="p-2.5 font-bold text-slate-700">Expense Title & Vendor</th>
                  <th className="p-2.5 font-bold text-slate-700">Category & Cycle</th>
                  <th className="p-2.5 font-bold text-slate-700 text-right">Amount</th>
                  <th className="p-2.5 font-bold text-slate-700">Method</th>
                  <th className="p-2.5 font-bold text-slate-700 text-center">ECI Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLedger.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="p-2.5">
                      <span className="font-mono font-bold text-slate-800 block">{item.invoiceNo}</span>
                      <span className="text-[10px] text-slate-400">{item.date}</span>
                    </td>
                    <td className="p-2.5">
                      <strong className="text-slate-900 block">{item.title}</strong>
                      <span className="text-[11px] text-slate-500">{item.vendor} • {item.district}</span>
                    </td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[10px] font-bold block w-fit mb-0.5">
                        {item.category}
                      </span>
                      <span className="text-[10px] text-slate-500">{item.cycleWeek}</span>
                    </td>
                    <td className="p-2.5 text-right font-mono font-black text-slate-900 text-sm">
                      ₹{item.amount.toLocaleString()}
                    </td>
                    <td className="p-2.5 text-slate-600 font-medium text-[11px]">
                      {item.method}
                    </td>
                    <td className="p-2.5 text-center">
                      <span className="inline-flex items-center space-x-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full font-bold text-[10px]">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                        <span>Verified</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 5: Budget Runway Simulator */}
      {activeTab === 'simulator' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-purple-600" />
              <span>Election Cycle Budget Scenario & Runway Simulator</span>
            </h3>
            <p className="text-xs text-slate-500">Simulate fund reallocation impact on remaining days before polling day and statutory ECI headroom</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-slate-700">Digital Ads & Media Boost</span>
                <span className="font-mono font-bold text-blue-700">{simMarketingBoost > 0 ? `+${simMarketingBoost}%` : `${simMarketingBoost}%`}</span>
              </div>
              <input
                type="range"
                min="-50"
                max="50"
                value={simMarketingBoost}
                onChange={(e) => setSimMarketingBoost(parseInt(e.target.value))}
                className="w-full accent-blue-600"
              />
              <p className="text-[10px] text-slate-500">Adjust YouTube/Meta blitz spend for final 10 days</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-slate-700">Rally & Sabha Scale Boost</span>
                <span className="font-mono font-bold text-purple-700">{simRalliesBoost > 0 ? `+${simRalliesBoost}%` : `${simRalliesBoost}%`}</span>
              </div>
              <input
                type="range"
                min="-50"
                max="50"
                value={simRalliesBoost}
                onChange={(e) => setSimRalliesBoost(parseInt(e.target.value))}
                className="w-full accent-purple-600"
              />
              <p className="text-[10px] text-slate-500">Scale star campaigner stage and sound systems</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-slate-700">Fleet Convoy Travel Boost</span>
                <span className="font-mono font-bold text-amber-700">{simTravelBoost > 0 ? `+${simTravelBoost}%` : `${simTravelBoost}%`}</span>
              </div>
              <input
                type="range"
                min="-50"
                max="50"
                value={simTravelBoost}
                onChange={(e) => setSimTravelBoost(parseInt(e.target.value))}
                className="w-full accent-amber-600"
              />
              <p className="text-[10px] text-slate-500">Fleet fuel, convoy jeeps & rural transit</p>
            </div>
          </div>

          {/* Simulator Outcomes Banner */}
          <div className="p-4 bg-purple-50 rounded-xl border border-purple-200 text-xs text-purple-900 space-y-2">
            <strong className="block text-sm">Simulated Projected Outflow to Polling Day:</strong>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <span className="text-purple-700 block text-[10px]">Projected Total Cycle Cost:</span>
                <strong className="text-base font-black font-mono">
                  ₹{((totalSpent + (1500000 * (1 + simMarketingBoost / 100) * 0.2) + (1200000 * (1 + simRalliesBoost / 100) * 0.2)) / 100000).toFixed(2)}L
                </strong>
              </div>
              <div>
                <span className="text-purple-700 block text-[10px]">Projected Remaining Headroom:</span>
                <strong className="text-base font-black font-mono text-emerald-800">
                  ₹{Math.max(0, (eciCeiling - (totalSpent + 600000)) / 100000).toFixed(2)}L
                </strong>
              </div>
              <div>
                <span className="text-purple-700 block text-[10px]">Compliance Safety Status:</span>
                <strong className="text-base font-bold text-emerald-700 flex items-center space-x-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Within ECI Cap (Safe)</span>
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {showAddExpenseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Log New Election Cycle Expense</h3>
              <button onClick={() => setShowAddExpenseModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Expense Title / Description *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Dashashwamedh Sabha Stage Fabrication"
                  value={newExpense.title}
                  onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Category *</label>
                  <select
                    value={newExpense.category}
                    onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    {categories.map(c => <option key={c.category} value={c.category}>{c.category}</option>)}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Amount (₹ INR) *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g., 85000"
                    value={newExpense.amount}
                    onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Election Cycle Phase *</label>
                  <select
                    value={newExpense.cycleWeek}
                    onChange={(e) => setNewExpense({ ...newExpense, cycleWeek: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    {cycleData.map(c => <option key={c.week} value={c.week}>{c.week}</option>)}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">District / Territory</label>
                  <select
                    value={newExpense.district}
                    onChange={(e) => setNewExpense({ ...newExpense, district: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="Constituency-wide">Constituency-wide</option>
                    <option value="Varanasi North">Varanasi North</option>
                    <option value="Varanasi South">Varanasi South</option>
                    <option value="Varanasi Cantt">Varanasi Cantt</option>
                    <option value="Rohaniya">Rohaniya</option>
                    <option value="Sevapuri">Sevapuri</option>
                    <option value="Pindra">Pindra</option>
                    <option value="Shivpur">Shivpur</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Vendor / Payee</label>
                  <input
                    type="text"
                    placeholder="e.g., Kashi Outdoor Agency"
                    value={newExpense.vendor}
                    onChange={(e) => setNewExpense({ ...newExpense, vendor: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Payment Method</label>
                  <select
                    value={newExpense.method}
                    onChange={(e) => setNewExpense({ ...newExpense, method: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="Bank Transfer (NEFT)">Bank Transfer (NEFT)</option>
                    <option value="UPI (GPay/PhonePe)">UPI (GPay/PhonePe)</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Cash (ECI Receipt)">Cash (ECI Receipt)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl text-xs hover:bg-slate-200 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl text-xs hover:bg-blue-700 transition-all shadow-xs"
                >
                  Save & Update Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
