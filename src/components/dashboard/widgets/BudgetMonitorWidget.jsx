import React, { useState, useMemo, useEffect } from 'react';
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
  Calendar,
  Inbox
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { campaignFinanceService } from '../../../services/campaignFinanceService.js';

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

export function BudgetMonitorWidget({
  allocatedBudget: propAllocated,
  initialSpent: propSpent,
  categories: propCategories,
  majorExpenses: propExpenses,
  eciCap = 9500000,
  onNavigate
}) {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('categories');
  const [showComplianceModal, setShowComplianceModal] = useState(false);

  const [liveFinance, setLiveFinance] = useState({
    allocated: propAllocated ?? null,
    spent: propSpent ?? 0,
    categories: Array.isArray(propCategories) ? propCategories : [],
    expenses: Array.isArray(propExpenses) ? propExpenses : [],
    isLoaded: false,
    error: null
  });

  useEffect(() => {
    let isMounted = true;
    async function loadFinance() {
      try {
        const candidateId = currentUser?.candidateId || currentUser?.assignedCandidateId || currentUser?.id;
        const res = await campaignFinanceService.getSummary({ candidateId });
        if (isMounted && res && res.success) {
          setLiveFinance({
            allocated: res.reconciliation?.totalBudgetAllocated ?? null,
            spent: res.expenditure?.totalSpent ?? 0,
            categories: res.expenditure?.categories ?? [],
            expenses: [],
            isLoaded: true,
            error: null
          });
        }
      } catch (err) {
        if (isMounted) {
          setLiveFinance(prev => ({ ...prev, isLoaded: true, error: err.message }));
        }
      }
    }
    loadFinance();
    return () => { isMounted = false; };
  }, [currentUser]);

  const allocatedBudget = liveFinance.allocated ?? propAllocated ?? null;
  const totalSpent = liveFinance.spent ?? propSpent ?? 0;
  const categories = liveFinance.categories.length > 0 ? liveFinance.categories : (Array.isArray(propCategories) ? propCategories : []);
  const majorExpenses = liveFinance.expenses.length > 0 ? liveFinance.expenses : (Array.isArray(propExpenses) ? propExpenses : []);

  const spentPercentage = allocatedBudget && allocatedBudget > 0 ? Math.min(100, Math.round((totalSpent / allocatedBudget) * 100)) : 0;
  const remainingBudget = allocatedBudget !== null ? Math.max(0, allocatedBudget - totalSpent) : null;
  const eciUtilization = eciCap > 0 ? Math.round((totalSpent / eciCap) * 100) : 0;

  const getProgressColor = (pct) => {
    if (pct >= 90) return 'from-rose-500 to-red-600';
    if (pct >= 75) return 'from-amber-500 to-orange-600';
    return 'from-blue-600 to-indigo-600';
  };

  const formatLakhs = (val) => {
    if (val === null || val === undefined) return 'Not Set';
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
              {allocatedBudget ? (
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
              ) : (
                <span className="text-xs font-bold text-slate-400">Unbudgeted</span>
              )}
            </div>
          </div>

          {/* Master Progress Bar */}
          {allocatedBudget ? (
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
          ) : (
            <div className="text-[10px] text-slate-400 font-medium italic">
              Awaiting budget allocation in Campaign Finance.
            </div>
          )}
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

        {/* Breakdown List */}
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1.5 premium-sidebar-scroll">
          {activeTab === 'categories' ? (
            categories.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-xs">
                No recorded categories found.
              </div>
            ) : (
              categories.map((cat) => {
                const name = cat.name || cat.category;
                const spent = cat.spent || 0;
                const allocated = cat.allocated || 0;
                const pct = allocated > 0 ? Math.round((spent / allocated) * 100) : 0;
                return (
                  <div key={name || cat.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-800">{name}</span>
                      <span className="text-slate-500 font-mono text-[11px]">
                        {formatLakhs(spent)} {allocated > 0 ? `/ ${formatLakhs(allocated)}` : ''}
                      </span>
                    </div>
                    {allocated > 0 && (
                      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )
          ) : (
            majorExpenses.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-xs">
                No major expenses recorded.
              </div>
            ) : (
              majorExpenses.map((exp) => (
                <div key={exp.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs flex justify-between items-center">
                  <div>
                    <div className="font-bold text-slate-800">{exp.title || exp.description || 'Expense'}</div>
                    <div className="text-[10px] text-slate-400">{exp.vendor || exp.vendor_name || 'Vendor'} • {exp.date || 'Recent'}</div>
                  </div>
                  <div className="font-black text-rose-600 font-mono">
                    {formatLakhs(exp.amount)}
                  </div>
                </div>
              ))
            )
          )}
        </div>
      </div>
    </>
  );
}
