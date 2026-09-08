import React, { useState } from 'react';
import { CampaignBudgetModule } from '../budget/CampaignBudgetModule.jsx';
import CampaignFinancialDashboard from '../finance/CampaignFinancialDashboard.jsx';
import {
  DollarSign,
  TrendingUp,
  Target,
  Users,
  Award,
  Plus,
  Share2,
  Download,
  Filter,
  CheckCircle,
  Clock,
  Heart,
  Calendar,
  Sparkles,
  Search,
  ArrowUpRight,
  PieChart,
  ShieldCheck,
  Zap,
  Receipt,
  Layers
} from 'lucide-react';

const INITIAL_DONATIONS = [
  {
    id: 'don-001',
    donorName: 'Godowlia Traders Association',
    amount: 150000,
    category: 'Major Patron',
    paymentMethod: 'Bank Transfer (NEFT)',
    ward: 'Ward #12 - Godowlia',
    date: '2026-08-04T14:20:00Z',
    status: 'Verified',
    note: 'Support for handloom weaver insurance promise'
  },
  {
    id: 'don-002',
    donorName: 'Rameshwar Prasad Yadav',
    amount: 5000,
    category: 'Mid-Tier Community',
    paymentMethod: 'UPI (PhonePe)',
    ward: 'Ward #8 - Lanka Chowk',
    date: '2026-08-04T10:15:00Z',
    status: 'Verified',
    note: 'For youth skill development centers'
  },
  {
    id: 'don-003',
    donorName: 'Kashi Handloom Workers Collective',
    amount: 45000,
    category: 'Major Patron',
    paymentMethod: 'Cheque',
    ward: 'Ward #14 - Madanpura',
    date: '2026-08-03T18:45:00Z',
    status: 'Verified',
    note: 'Artisan welfare pledge'
  },
  {
    id: 'don-004',
    donorName: 'Ananya Youth Volunteer Brigade',
    amount: 12500,
    category: 'Mid-Tier Community',
    paymentMethod: 'UPI (GPay)',
    ward: 'Ward #5 - Assi Ghat',
    date: '2026-08-03T11:30:00Z',
    status: 'Verified',
    note: 'Crowdfunded by college students'
  },
  {
    id: 'don-005',
    donorName: 'Dr. S. K. Mukherjee',
    amount: 25000,
    category: 'Major Patron',
    paymentMethod: 'Net Banking',
    ward: 'Ward #2 - BHU Campus',
    date: '2026-08-02T16:10:00Z',
    status: 'Verified',
    note: 'Healthcare & hospital cleanliness campaign'
  },
  {
    id: 'don-006',
    donorName: 'Sunita Devi',
    amount: 1100,
    category: 'Grassroots Supporter',
    paymentMethod: 'UPI (Paytm)',
    ward: 'Ward #18 - Dashashwamedh',
    date: '2026-08-02T09:00:00Z',
    status: 'Verified',
    note: 'Jai Hind! Best wishes for victory'
  },
  {
    id: 'don-007',
    donorName: 'Varanasi Auto Drivers Union',
    amount: 21000,
    category: 'Mid-Tier Community',
    paymentMethod: 'Cash (Collected at Sabha)',
    ward: 'Ward #10 - Cantt Station',
    date: '2026-08-01T20:00:00Z',
    status: 'Verified',
    note: 'Traffic regulation & stand welfare'
  }
];

export const FundraisingTracker = ({ compact = false }) => {
  const [activeFinanceTab, setActiveFinanceTab] = useState('donations'); // 'donations' or 'budget'
  const [goalAmount, setGoalAmount] = useState(2500000); // ₹25,000,000 INR campaign target
  const [donations, setDonations] = useState(INITIAL_DONATIONS);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTopForm, setShowTopForm] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [toastMessage, setToastMessage] = useState('');

  // Form state for adding new donation
  const [newDonor, setNewDonor] = useState({
    donorName: '',
    amount: '',
    category: 'Grassroots Supporter',
    paymentMethod: 'UPI (GPay/PhonePe)',
    ward: 'Ward #12 - Godowlia',
    note: ''
  });

  // Calculate telemetry aggregations
  const totalRaised = donations.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const percentage = (goalAmount || 0) > 0 ? Math.min(100, Number(((totalRaised / goalAmount) * 100).toFixed(1))) : 0;
  const remaining = Math.max(0, (goalAmount || 0) - totalRaised);
  const totalDonors = donations.length + 1420; // 1420 baseline previous backers
  const avgDonation = donations.length > 0 ? Math.round(totalRaised / donations.length) : 0;

  // Milestones
  const milestones = [
    { percent: 25, title: 'Seed Operations', target: goalAmount * 0.25, status: percentage >= 25 ? 'Reached' : 'Upcoming' },
    { percent: 50, title: 'Ground Rally & Van Blitz', target: goalAmount * 0.5, status: percentage >= 50 ? 'Reached' : 'Upcoming' },
    { percent: 75, title: 'Digital & Media Push', target: goalAmount * 0.75, status: percentage >= 75 ? 'Reached' : 'Upcoming' },
    { percent: 100, title: 'GOTV Victory Mobilization', target: goalAmount, status: percentage >= 100 ? 'Reached' : 'Upcoming' }
  ];

  const handleAddDonation = (e) => {
    e.preventDefault();
    if (!newDonor.donorName || !newDonor.amount || Number(newDonor.amount) <= 0) return;

    const addedItem = {
      id: `don-${Date.now()}`,
      donorName: newDonor.donorName,
      amount: Number(newDonor.amount),
      category: newDonor.category,
      paymentMethod: newDonor.paymentMethod,
      ward: newDonor.ward,
      date: new Date().toISOString(),
      status: 'Verified',
      note: newDonor.note || 'Contribution logged via Campaign OS'
    };

    setDonations([addedItem, ...donations]);
    setNewDonor({
      donorName: '',
      amount: '',
      category: 'Grassroots Supporter',
      paymentMethod: 'UPI (GPay/PhonePe)',
      ward: 'Ward #12 - Godowlia',
      note: ''
    });
    setShowAddModal(false);

    setToastMessage(`🎉 Contribution of ₹${Number(addedItem.amount).toLocaleString()} successfully recorded!`);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const filteredDonations = donations.filter((d) => {
    const matchesSearch =
      d.donorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.ward.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.paymentMethod.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = selectedCategory === 'All' || d.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const formatCurrency = (amt) => {
    return '₹' + Number(amt).toLocaleString('en-IN');
  };

  // If rendered as a compact widget inside another page (e.g. Candidate Dashboard)
  if (compact) {
    return (
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Campaign Fundraising Progress</h3>
              <p className="text-[11px] text-slate-500">Goal: {formatCurrency(goalAmount)}</p>
            </div>
          </div>
          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-black rounded-lg">
            {percentage}% Achieved
          </span>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-slate-700">Raised: <strong className="text-slate-900 font-extrabold">{formatCurrency(totalRaised)}</strong></span>
            <span className="text-slate-500">Target: {formatCurrency(goalAmount)}</span>
          </div>

          <div className="relative w-full bg-slate-100 h-4 rounded-full overflow-hidden p-0.5 border border-slate-200">
            <div
              className="bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-600 h-full rounded-full transition-all duration-700 ease-out shadow-xs"
              style={{ width: `${percentage}%` }}
            />
          </div>

          <div className="flex justify-between text-[11px] text-slate-500 pt-0.5">
            <span>Remaining: <strong className="text-slate-700">{formatCurrency(remaining)}</strong></span>
            <span>{totalDonors} Contributors</span>
          </div>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition-colors shadow-2xs"
        >
          <Plus className="w-4 h-4" />
          <span>Record New Contribution</span>
        </button>

        {/* Modal for compact mode */}
        {showAddModal && (
          <ModalForm
            newDonor={newDonor}
            setNewDonor={setNewDonor}
            handleAddDonation={handleAddDonation}
            onClose={() => setShowAddModal(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center space-x-2 animate-bounce">
          <Sparkles className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Sub-Navigation Module Selector */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 print:hidden">
        <button
          onClick={() => setActiveFinanceTab('donations')}
          className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center space-x-2 transition-all cursor-pointer ${
            activeFinanceTab === 'donations'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>1. Fundraising & Donor Progress Tracker</span>
        </button>

        <button
          onClick={() => setActiveFinanceTab('budget')}
          className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center space-x-2 transition-all cursor-pointer ${
            activeFinanceTab === 'budget'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>2. Campaign Budget & Expense Alerts</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-rose-500 text-white shadow-xs animate-pulse">
            🚨 80%+/95%+
          </span>
        </button>

        <button
          onClick={() => setActiveFinanceTab('recharts_finance')}
          className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center space-x-2 transition-all cursor-pointer ${
            activeFinanceTab === 'recharts_finance'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>3. Election Cycle Financial Dashboard (Recharts)</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-emerald-500 text-white shadow-xs">
            ECI Runway
          </span>
        </button>
      </div>

      {/* Render Selected View */}
      {activeFinanceTab === 'recharts_finance' ? (
        <CampaignFinancialDashboard />
      ) : activeFinanceTab === 'budget' ? (
        <CampaignBudgetModule />
      ) : (
        <>
          {/* Main Title Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-emerald-500/20 via-transparent to-transparent pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                CAMPAIGN FINANCE ENGINE
              </span>
              <span className="text-xs text-slate-400">Election Target 2026</span>
            </div>
            <h1 className="text-2xl font-black text-white mt-2 flex items-center space-x-2">
              <DollarSign className="w-6 h-6 text-emerald-400" />
              <span>Fundraising & Donor Progress Tracker</span>
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Real-time campaign contribution tracking, milestone breakdown & progress bar telemetry against targeted electoral budget goals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowTopForm(!showTopForm)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center space-x-2 transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showTopForm ? 'Minimize Top Form' : 'Record Contribution'}</span>
            </button>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 flex items-center space-x-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Audit Report</span>
            </button>
          </div>
        </div>
      </div>

      {/* 🚀 TOP INLINE RECORD CAMPAIGN CONTRIBUTION FORM (ZERO SCROLLING REQUIRED) */}
      <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-xs space-y-4 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-xl shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-black text-slate-900">
                  Record Campaign Contribution Form
                </h3>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-extrabold uppercase">
                  Top Form (Zero Scroll)
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Log new verified campaign micro-donations and major patron contributions immediately into the live financial ledger.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowTopForm(!showTopForm)}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer shrink-0"
          >
            {showTopForm ? 'Minimize Form' : 'Expand Form'}
          </button>
        </div>

        {showTopForm && (
          <form onSubmit={handleAddDonation} className="space-y-4 pt-1 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Donor / Association Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Varanasi Traders Guild / Rajesh Sharma"
                  value={newDonor.donorName}
                  onChange={(e) => setNewDonor({ ...newDonor, donorName: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Amount (₹ INR) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="e.g. 5000"
                  value={newDonor.amount}
                  onChange={(e) => setNewDonor({ ...newDonor, amount: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={newDonor.category}
                  onChange={(e) => setNewDonor({ ...newDonor, category: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
                >
                  <option value="Grassroots Supporter">Grassroots Supporter</option>
                  <option value="Mid-Tier Community">Mid-Tier Community</option>
                  <option value="Major Patron">Major Patron</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={newDonor.paymentMethod}
                  onChange={(e) => setNewDonor({ ...newDonor, paymentMethod: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
                >
                  <option value="UPI (GPay/PhonePe)">UPI (GPay / PhonePe / Paytm)</option>
                  <option value="Bank Transfer (NEFT)">Bank Transfer (NEFT / RTGS)</option>
                  <option value="Cheque">Cheque</option>
                  <option value="Cash (Sabha Collection)">Cash (Sabha Collection)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Ward / Booth Location</label>
                <input
                  type="text"
                  value={newDonor.ward}
                  onChange={(e) => setNewDonor({ ...newDonor, ward: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Optional Note / Message</label>
                <input
                  type="text"
                  placeholder="e.g. Support for handloom weaver insurance promise"
                  value={newDonor.note}
                  onChange={(e) => setNewDonor({ ...newDonor, note: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
                />
              </div>
            </div>

            {/* Amount Presets & Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-500 mr-1">Quick Add Presets:</span>
                {[500, 1000, 5000, 11000, 25000, 50000].map((preset) => (
                  <button
                    type="button"
                    key={preset}
                    onClick={() => setNewDonor({ ...newDonor, amount: String(preset) })}
                    className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/60 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                  >
                    +₹{preset.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl shadow-xs transition-all cursor-pointer flex items-center space-x-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Save & Log Contribution</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Primary Goal Progress Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Fundraising Overview</span>
            <div className="flex items-baseline space-x-3 mt-1">
              <span className="text-3xl font-black text-slate-900">{formatCurrency(totalRaised)}</span>
              <span className="text-sm font-bold text-slate-500">raised of <strong className="text-slate-800">{formatCurrency(goalAmount)}</strong> goal</span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="text-right">
              <span className="text-[11px] text-slate-500 font-semibold block">Target Completion</span>
              <span className="text-2xl font-black text-emerald-600">{percentage}%</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
              <Target className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Detailed Animated Progress Bar */}
        <div className="space-y-3">
          <div className="flex justify-between items-center text-xs font-bold">
            <span className="text-slate-700 flex items-center space-x-1.5">
              <Zap className="w-4 h-4 text-emerald-600" />
              <span>Progress Bar Status</span>
            </span>
            <span className="text-slate-500 font-semibold">
              Remaining to Target: <strong className="text-slate-900 font-bold">{formatCurrency(remaining)}</strong>
            </span>
          </div>

          {/* Main Progress Bar track */}
          <div className="relative w-full bg-slate-100 h-6 rounded-full overflow-hidden p-1 border border-slate-200 shadow-inner">
            <div
              className="bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-600 h-full rounded-full transition-all duration-1000 ease-out relative"
              style={{ width: `${percentage}%` }}
            >
              <div className="absolute right-2 top-0 bottom-0 flex items-center">
                <span className="text-[10px] font-black text-white px-1.5 bg-black/30 rounded-full">
                  {percentage}%
                </span>
              </div>
            </div>
          </div>

          {/* Milestone Tiers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
            {milestones.map((m, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl border text-xs space-y-1 ${
                  m.status === 'Reached'
                    ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold">{m.percent}% Milestone</span>
                  {m.status === 'Reached' ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Clock className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <p className="font-bold text-[11px] truncate">{m.title}</p>
                <p className="text-[10px] font-medium text-slate-500">{formatCurrency(m.target)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Telemetry Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Total Contributions</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">{formatCurrency(totalRaised)}</p>
          <div className="flex items-center space-x-1.5 mt-2 text-xs font-semibold text-emerald-600">
            <TrendingUp className="w-4 h-4" />
            <span>+14.2% from ground rallies</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Total Donors</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">{totalDonors.toLocaleString()}</p>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">Across 18 Electoral Wards</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Average Contribution</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">{formatCurrency(avgDonation)}</p>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">Strong Grassroots Base</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Target Deadline</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">24 Days Left</p>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">Target Date: Sep 1, 2026</p>
        </div>
      </div>

      {/* Filterable Contributions Feed & Ledger */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Contribution Log & Financial Ledger</h3>
            <p className="text-xs text-slate-500">Verified donations logged by campaign ward managers</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search donor or ward..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden w-48"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-hidden"
            >
              <option value="All">All Categories</option>
              <option value="Grassroots Supporter">Grassroots Supporter</option>
              <option value="Mid-Tier Community">Mid-Tier Community</option>
              <option value="Major Patron">Major Patron</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
              <tr>
                <th className="p-3 rounded-l-xl">Donor / Entity</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Category</th>
                <th className="p-3">Payment Method</th>
                <th className="p-3">Ward / Booth</th>
                <th className="p-3">Date</th>
                <th className="p-3 rounded-r-xl">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredDonations.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-6 text-center text-slate-400">
                    No contributions match search filters.
                  </td>
                </tr>
              ) : (
                filteredDonations.map((don) => (
                  <tr key={don.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-bold text-slate-900">
                      <div>{don.donorName}</div>
                      {don.note && <div className="text-[10px] text-slate-400 font-normal">{don.note}</div>}
                    </td>
                    <td className="p-3 font-black text-emerald-600 text-sm">
                      {formatCurrency(don.amount)}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          don.category === 'Major Patron'
                            ? 'bg-purple-100 text-purple-800'
                            : don.category === 'Mid-Tier Community'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {don.category}
                      </span>
                    </td>
                    <td className="p-3 text-slate-600">{don.paymentMethod}</td>
                    <td className="p-3 text-slate-600">{don.ward}</td>
                    <td className="p-3 text-slate-500">
                      {new Date(don.date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                    <td className="p-3">
                      <span className="inline-flex items-center space-x-1 text-emerald-600 font-bold text-[11px]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{don.status}</span>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for recording contribution */}
      {showAddModal && (
        <ModalForm
          newDonor={newDonor}
          setNewDonor={setNewDonor}
          handleAddDonation={handleAddDonation}
          onClose={() => setShowAddModal(false)}
        />
      )}
    </>
  )}
    </div>
  );
};

/* Modal Form Component */
const ModalForm = ({ newDonor, setNewDonor, handleAddDonation, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 relative shadow-2xl">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            <span>Record Campaign Contribution</span>
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 font-bold">
            ✕
          </button>
        </div>

        <form onSubmit={handleAddDonation} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Donor / Association Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Varanasi Traders Guild / Rajesh Sharma"
              value={newDonor.donorName}
              onChange={(e) => setNewDonor({ ...newDonor, donorName: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Amount (₹ INR) *</label>
            <input
              type="number"
              required
              min="1"
              placeholder="e.g. 5000"
              value={newDonor.amount}
              onChange={(e) => setNewDonor({ ...newDonor, amount: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
            {/* Quick amount shortcuts */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {[500, 1000, 5000, 11000, 25000, 50000].map((preset) => (
                <button
                  type="button"
                  key={preset}
                  onClick={() => setNewDonor({ ...newDonor, amount: String(preset) })}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-800 font-bold rounded-lg text-[11px] transition-colors"
                >
                  +₹{preset.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={newDonor.category}
                onChange={(e) => setNewDonor({ ...newDonor, category: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
              >
                <option value="Grassroots Supporter">Grassroots Supporter</option>
                <option value="Mid-Tier Community">Mid-Tier Community</option>
                <option value="Major Patron">Major Patron</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
              <select
                value={newDonor.paymentMethod}
                onChange={(e) => setNewDonor({ ...newDonor, paymentMethod: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
              >
                <option value="UPI (GPay/PhonePe)">UPI (GPay / PhonePe / Paytm)</option>
                <option value="Bank Transfer (NEFT)">Bank Transfer (NEFT / RTGS)</option>
                <option value="Cheque">Cheque</option>
                <option value="Cash (Sabha Collection)">Cash (Sabha Collection)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ward / Booth Location</label>
            <input
              type="text"
              value={newDonor.ward}
              onChange={(e) => setNewDonor({ ...newDonor, ward: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Optional Note / Message</label>
            <input
              type="text"
              placeholder="e.g. Pledge for handloom weaver insurance"
              value={newDonor.note}
              onChange={(e) => setNewDonor({ ...newDonor, note: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs"
            >
              Save & Log Contribution
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
