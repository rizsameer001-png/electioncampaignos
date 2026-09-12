import React, { useState, useMemo } from 'react';
import {
  Wallet,
  TrendingUp,
  AlertTriangle,
  ChevronRight,
  Receipt,
  PieChart as PieIcon,
  ShieldCheck,
  ArrowUpRight,
  Sparkles,
  Info,
  DollarSign,
  Layers,
  CheckCircle2,
  Megaphone,
  PartyPopper,
  Car,
  Briefcase,
  Users,
  Shield,
  Tag,
  Calendar
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';

// Category metadata with icons & badge colors
const CATEGORY_META = {
  Marketing: { color: '#3b82f6', barColor: 'bg-blue-600', lightBg: 'bg-blue-50 text-blue-700 border-blue-200', icon: Megaphone },
  Events: { color: '#8b5cf6', barColor: 'bg-purple-600', lightBg: 'bg-purple-50 text-purple-700 border-purple-200', icon: PartyPopper },
  Travel: { color: '#f59e0b', barColor: 'bg-amber-500', lightBg: 'bg-amber-50 text-amber-700 border-amber-200', icon: Car },
  'War Room': { color: '#10b981', barColor: 'bg-emerald-600', lightBg: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Briefcase },
  'Volunteer Kits': { color: '#ec4899', barColor: 'bg-pink-600', lightBg: 'bg-pink-50 text-pink-700 border-pink-200', icon: Users },
  'Legal & ECI': { color: '#6366f1', barColor: 'bg-indigo-600', lightBg: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: Shield },
  Other: { color: '#64748b', barColor: 'bg-slate-600', lightBg: 'bg-slate-50 text-slate-700 border-slate-200', icon: Tag }
};

// Default campaign budget data
const DEFAULT_CATEGORIES = [
  { id: 'cat-1', name: 'Marketing', spent: 1275000, allocated: 1500000, note: 'Digital ads, hoardings & pamphlets' },
  { id: 'cat-2', name: 'Events', spent: 960000, allocated: 1200000, note: 'Rallies, sound & stage works' },
  { id: 'cat-3', name: 'Travel', spent: 765000, allocated: 800000, note: 'Candidate convoy & fleet fuel' },
  { id: 'cat-4', name: 'War Room', spent: 485000, allocated: 700000, note: 'Office, internet & call center' },
  { id: 'cat-5', name: 'Volunteer Kits', spent: 360000, allocated: 500000, note: 'Scarves, caps & voter slips' },
  { id: 'cat-6', name: 'Legal & ECI', spent: 185000, allocated: 300000, note: 'Audit, legal & ECI filing' }
];

const DEFAULT_MAJOR_EXPENSES = [
  { id: 'exp-1', title: 'Assi Ghat Grand Rally Mega Stage & LED', category: 'Events', amount: 320000, vendor: 'Varanasi Stage Works', date: 'Aug 08' },
  { id: 'exp-2', title: 'Meta & YouTube Targeted Video Ads (Phase 1)', category: 'Marketing', amount: 450000, vendor: 'Digital Kashi Media', date: 'Aug 06' },
  { id: 'exp-3', title: 'City-wide Prime Billboard Hoardings', category: 'Marketing', amount: 380000, vendor: 'Kashi Outdoor Media', date: 'Aug 09' },
  { id: 'exp-4', title: '5x SUV Convoy Fleet Rental & Fuel', category: 'Travel', amount: 210000, vendor: 'Kashi Fleet Logistics', date: 'Aug 05' },
  { id: 'exp-5', title: '10,000 Volunteer Scarves, Caps & Kits', category: 'Volunteer Kits', amount: 180000, vendor: 'Godowlia Textile Printers', date: 'Aug 03' },
  { id: 'exp-6', title: 'War Room High-Speed Servers & IT', category: 'War Room', amount: 145000, vendor: 'Airtel Enterprise', date: 'Aug 04' },
  { id: 'exp-7', title: '25,000 Door-to-Door Manifesto Pamphlets', category: 'Marketing', amount: 125000, vendor: 'Banaras Offset Printers', date: 'Aug 01' },
  { id: 'exp-8', title: 'ECI Legal Affidavit & Counsel Filing', category: 'Legal & ECI', amount: 75000, vendor: 'Adv. S. N. Mishra & Assoc.', date: 'Aug 02' }
];

export function BudgetMonitorWidget({
  allocatedBudget = 5000000,
  initialSpent,
  categories = DEFAULT_CATEGORIES,
  majorExpenses = DEFAULT_MAJOR_EXPENSES,
  eciCap = 9500000,
  onNavigate
}) {
  const { hasPermission } = useAuth();
  const [activeTab, setActiveTab] = useState('categories'); // 'categories' | 'expenses'
  const [showComplianceModal, setShowComplianceModal] = useState(false);

  // Compute live spending from categories if not passed
  const totalSpent = useMemo(() => {
    if (initialSpent !== undefined) return initialSpent;
    return categories.reduce((sum, c) => sum + (c.spent || 0), 0);
  }, [initialSpent, categories]);

  const spentPercentage = Math.min(100, Math.round((totalSpent / allocatedBudget) * 100));
  const remainingBudget = Math.max(0, allocatedBudget - totalSpent);
  const eciUtilization = Math.round((totalSpent / eciCap) * 100);

  // Determine progress bar color theme based on spending percentage
  const getProgressColor = (pct) => {
    if (pct >= 90) return 'from-rose-500 to-red-600';
    if (pct >= 75) return 'from-amber-500 to-orange-600';
    return 'from-blue-600 to-indigo-600';
  };

  const formatLakhs = (val) => {
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} L`;
    return `₹${val.toLocaleString('en-IN')}`;
  };

  return (
    <>
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between space-y-3.5">
        {/* Header Bar */}
        <div className="flex justify-between items-start">
          <div className="space-y-0.5">
            <div className="flex items-center space-x-1.5">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Budget Monitor
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">
                ECI Compliant
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium">
              Campaign Spending vs. Allocated Cap
            </span>
          </div>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => setShowComplianceModal(true)}
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
              title="ECI Compliance & Ceiling Details"
            >
              <Info className="w-4 h-4" />
            </button>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Total Spending vs. Allocated Budget Display */}
        <div className="space-y-2">
          <div className="flex justify-between items-baseline">
            <div>
              <span className="text-2xl font-black text-slate-900 tracking-tight">
                {formatLakhs(totalSpent)}
              </span>
              <span className="text-xs text-slate-500 font-medium ml-1.5">
                of <strong className="text-slate-800 font-bold">{formatLakhs(allocatedBudget)}</strong>
              </span>
            </div>

            <div className="text-right">
              <span
                className={`text-xs font-black px-2 py-0.5 rounded-full ${
                  spentPercentage >= 90
                    ? 'bg-rose-100 text-rose-700'
                    : spentPercentage >= 75
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-blue-100 text-blue-700'
                }`}
              >
                {spentPercentage}% Used
              </span>
            </div>
          </div>

          {/* Master Progress Bar */}
          <div className="space-y-1">
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-200/80">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${getProgressColor(
                  spentPercentage
                )} transition-all duration-500`}
                style={{ width: `${spentPercentage}%` }}
              />
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-500 font-medium pt-0.5">
              <span>
                Remaining: <strong className="text-emerald-700 font-bold">{formatLakhs(remainingBudget)}</strong>
              </span>
              <span className="text-slate-400">
                ECI Cap: {formatLakhs(eciCap)} ({eciUtilization}%)
              </span>
            </div>
          </div>
        </div>

        {/* View Toggle Tabs */}
        <div className="flex justify-between items-center pt-1 border-t border-slate-100">
          <div className="flex space-x-1 bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
            <button
              onClick={() => setActiveTab('categories')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                activeTab === 'categories'
                  ? 'bg-white text-blue-600 shadow-2xs font-extrabold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Categories ({categories.length})
            </button>
            <button
              onClick={() => setActiveTab('expenses')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                activeTab === 'expenses'
                  ? 'bg-white text-blue-600 shadow-2xs font-extrabold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Major Expenses ({majorExpenses.length})
            </button>
          </div>

          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
            Breakdown
          </span>
        </div>

        {/* Breakdown List with 'premium-sidebar-scroll' */}
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1.5 premium-sidebar-scroll">
          {activeTab === 'categories' ? (
            // Categories Breakdown
            categories.map((cat) => {
              const meta = CATEGORY_META[cat.name] || CATEGORY_META.Other;
              const IconComp = meta.icon;
              const catPct = Math.round((cat.spent / (cat.allocated || 1)) * 100);
              const isOverWarning = catPct >= 85;

              return (
                <div
                  key={cat.id || cat.name}
                  className="p-2 bg-slate-50/80 hover:bg-slate-100/80 rounded-xl border border-slate-100 transition-colors space-y-1.5"
                >
                  <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center space-x-1.5 min-w-0">
                      <div
                        className="p-1 rounded-md text-white shrink-0"
                        style={{ backgroundColor: meta.color }}
                      >
                        <IconComp className="w-3 h-3" />
                      </div>
                      <span className="font-bold text-slate-800 truncate text-[11px]">
                        {cat.name}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5 shrink-0 text-right">
                      {isOverWarning && (
                        <AlertTriangle
                          className="w-3 h-3 text-amber-500"
                          title="Near Category Ceiling (>85%)"
                        />
                      )}
                      <span className="font-black text-slate-900 text-[11px]">
                        {formatLakhs(cat.spent)}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        / {formatLakhs(cat.allocated)}
                      </span>
                    </div>
                  </div>

                  {/* Category Progress Bar */}
                  <div className="w-full bg-slate-200/80 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, catPct)}%`,
                        backgroundColor: isOverWarning ? '#f59e0b' : meta.color
                      }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            // Major Expenses Breakdown
            majorExpenses.map((exp) => {
              const meta = CATEGORY_META[exp.category] || CATEGORY_META.Other;
              const IconComp = meta.icon;

              return (
                <div
                  key={exp.id}
                  className="p-2 bg-slate-50/80 hover:bg-slate-100/80 rounded-xl border border-slate-100 transition-colors flex items-center justify-between gap-2"
                >
                  <div className="flex items-center space-x-2 min-w-0">
                    <div
                      className="p-1.5 rounded-lg text-white shrink-0"
                      style={{ backgroundColor: meta.color }}
                    >
                      <IconComp className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 text-[11px] truncate">
                        {exp.title}
                      </p>
                      <div className="flex items-center space-x-1.5 text-[10px] text-slate-500">
                        <span className="font-medium">{exp.vendor}</span>
                        <span>•</span>
                        <span className="font-semibold text-slate-400">{exp.date}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-black text-slate-900 text-xs block">
                      ₹{exp.amount.toLocaleString('en-IN')}
                    </span>
                    <span
                      className="text-[9px] font-bold px-1.5 py-0.2 rounded"
                      style={{ backgroundColor: `${meta.color}15`, color: meta.color }}
                    >
                      {exp.category}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Quick Action */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 font-medium">
            Daily Burn Rate: <strong className="text-slate-800">~₹48.5K / day</strong>
          </span>

          <button
            onClick={() => onNavigate?.('budget')}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center space-x-1 hover:underline cursor-pointer"
          >
            <span>Full Ledger</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ECI Compliance & Budget Audit Modal */}
      {showComplianceModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-scaleUp">
            <div className="p-5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex justify-between items-center">
              <div>
                <h3 className="font-black text-sm">ECI Election Expenditure Audit Monitor</h3>
                <p className="text-[11px] text-blue-100">Statutory spending limits & ledger compliance overview</p>
              </div>
              <button
                onClick={() => setShowComplianceModal(false)}
                className="p-1.5 text-blue-100 hover:text-white rounded-lg hover:bg-white/10 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">ECI Legal Ceiling</span>
                  <p className="text-lg font-black text-slate-900">{formatLakhs(eciCap)}</p>
                  <p className="text-[10px] text-emerald-600 font-bold mt-0.5">₹{(eciCap - totalSpent).toLocaleString('en-IN')} Headroom</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Internal Budget Target</span>
                  <p className="text-lg font-black text-slate-900">{formatLakhs(allocatedBudget)}</p>
                  <p className="text-[10px] text-blue-600 font-bold mt-0.5">{spentPercentage}% Disbursed</p>
                </div>
              </div>

              <div className="p-3.5 bg-blue-50 rounded-2xl border border-blue-200 space-y-1.5 text-slate-700">
                <div className="flex items-center space-x-1.5 font-bold text-blue-900">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <span>Statutory Compliance Checklist</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  All expenditures above ₹10,000 are routed via dedicated election bank account with verified invoices and vouchers ready for the ECI Returning Officer inspection.
                </p>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowComplianceModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowComplianceModal(false);
                    onNavigate?.('budget');
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl cursor-pointer flex items-center space-x-1"
                >
                  <span>Open Campaign Budget Module</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default BudgetMonitorWidget;
