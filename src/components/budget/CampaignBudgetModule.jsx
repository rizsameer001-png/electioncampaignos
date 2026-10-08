import React, { useState, useEffect } from 'react';
import { campaignFinanceService } from '../../services/campaignFinanceService.js';
import {
  DollarSign,
  PieChart as PieIcon,
  Plus,
  Trash2,
  Edit2,
  Download,
  Filter,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  AlertOctagon,
  TrendingUp,
  TrendingDown,
  Calendar,
  Sparkles,
  Search,
  Settings,
  Layers,
  Tag,
  Receipt,
  FileSpreadsheet,
  Check,
  X,
  Megaphone,
  PartyPopper,
  Car,
  Briefcase,
  Users,
  Shield,
  ShieldAlert,
  HelpCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Flame,
  ArrowUpRight,
  ArrowRightLeft,
  BellRing,
  SlidersHorizontal,
  Info
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

// Default Category Colors & Icons Map
const CATEGORY_META = {
  Marketing: { color: '#3b82f6', bg: 'bg-blue-50 text-blue-700 border-blue-200', icon: Megaphone },
  Events: { color: '#8b5cf6', bg: 'bg-purple-50 text-purple-700 border-purple-200', icon: PartyPopper },
  Travel: { color: '#f59e0b', bg: 'bg-amber-50 text-amber-700 border-amber-200', icon: Car },
  'War Room': { color: '#10b981', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Briefcase },
  'Volunteer Kits': { color: '#ec4899', bg: 'bg-pink-50 text-pink-700 border-pink-200', icon: Users },
  'Legal & ECI': { color: '#6366f1', bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: Shield },
  Other: { color: '#64748b', bg: 'bg-slate-50 text-slate-700 border-slate-200', icon: Tag }
};

// Default Initial Categories
const INITIAL_CATEGORIES = [
  { id: 'cat-1', name: 'Marketing', description: 'Digital ads, social media blitz, hoardings & print flyers', allocated: 1500000, color: '#3b82f6' },
  { id: 'cat-2', name: 'Events', description: 'Public sabhas, stage setup, sound systems & rally logistics', allocated: 1200000, color: '#8b5cf6' },
  { id: 'cat-3', name: 'Travel', description: 'Fleet fuel, convoy vehicles, candidate transit & lodging', allocated: 800000, color: '#f59e0b' },
  { id: 'cat-4', name: 'War Room', description: 'Office rent, IT infrastructure, tele-calling & data engines', allocated: 700000, color: '#10b981' },
  { id: 'cat-5', name: 'Volunteer Kits', description: 'Door-to-door scarves, caps, voter list printing & kits', allocated: 500000, color: '#ec4899' },
  { id: 'cat-6', name: 'Legal & ECI', description: 'ECI documentation, financial audits & legal counsel', allocated: 300000, color: '#6366f1' }
];

// Initial Expense Items (Engineered so Marketing is ~85% [Warning 80%+] and Travel is ~95.6% [Critical 95%+])
const INITIAL_EXPENSES = [
  {
    id: 'exp-101',
    title: 'Assi Ghat Grand Rally Stage & Mega LED Display',
    category: 'Events',
    amount: 320000,
    vendor: 'Varanasi Stage & Sound Works',
    date: '2026-08-08',
    status: 'Paid',
    method: 'Bank Transfer (NEFT)',
    invoiceNo: 'INV-2026-8812',
    notes: 'Approved by Campaign Manager for main candidate address'
  },
  {
    id: 'exp-102',
    title: 'Meta & YouTube Targeted Video Campaign (Phase 1)',
    category: 'Marketing',
    amount: 450000,
    vendor: 'Digital Kashi Media Agency',
    date: '2026-08-06',
    status: 'Paid',
    method: 'UPI (GPay)',
    invoiceNo: 'INV-DKM-902',
    notes: 'Micro-targeted ads across 45 urban booths'
  },
  {
    id: 'exp-103',
    title: '5x SUV Fleet Monthly Rental & Fuel Allowance',
    category: 'Travel',
    amount: 210000,
    vendor: 'Kashi Fleet Logistics',
    date: '2026-08-05',
    status: 'Paid',
    method: 'Cheque',
    invoiceNo: 'INV-KFL-401',
    notes: 'Constituency-wide candidate convoy'
  },
  {
    id: 'exp-104',
    title: 'War Room High-Speed Fiber Internet & Hardware',
    category: 'War Room',
    amount: 145000,
    vendor: 'Airtel Enterprise & Hardware Solutions',
    date: '2026-08-04',
    status: 'Paid',
    method: 'Bank Transfer (NEFT)',
    invoiceNo: 'INV-AIR-3301',
    notes: 'Core call center & voter data server setup'
  },
  {
    id: 'exp-105',
    title: '10,000 Campaign Scarves, Caps & Badges for Workers',
    category: 'Volunteer Kits',
    amount: 180000,
    vendor: 'Godowlia Textile Printers',
    date: '2026-08-03',
    status: 'Paid',
    method: 'Bank Transfer (NEFT)',
    invoiceNo: 'INV-GTP-1082',
    notes: 'Distributed to Ward #1-#20 volunteer captains'
  },
  {
    id: 'exp-106',
    title: 'High Court Legal Counsel & ECI Form Filing Fee',
    category: 'Legal & ECI',
    amount: 75000,
    vendor: 'Adv. S. N. Mishra & Associates',
    date: '2026-08-02',
    status: 'Paid',
    method: 'Cheque',
    invoiceNo: 'INV-LEG-004',
    notes: 'Nomination paper verification & affidavit filing'
  },
  {
    id: 'exp-107',
    title: '25,000 Door-to-Door Manifesto Pamphlets',
    category: 'Marketing',
    amount: 125000,
    vendor: 'Banaras Offset Printers',
    date: '2026-08-01',
    status: 'Paid',
    method: 'Bank Transfer (NEFT)',
    invoiceNo: 'INV-BOP-5021',
    notes: 'Printing for city campaign phase'
  },
  {
    id: 'exp-108',
    title: 'City-wide Prime Hoardings & Junction Billboard Fabrication',
    category: 'Marketing',
    amount: 380000,
    vendor: 'Kashi Outdoor Media Works',
    date: '2026-08-09',
    status: 'Paid',
    method: 'Bank Transfer (NEFT)',
    invoiceNo: 'INV-KOM-7721',
    notes: 'Major arterial road displays across 18 intersections'
  },
  {
    id: 'exp-109',
    title: 'FM Radio Prime-Time Jingle Broadcasting (10-Day Blitz)',
    category: 'Marketing',
    amount: 325000,
    vendor: 'Radio Mirchi & Big FM Network',
    date: '2026-08-11',
    status: 'Paid',
    method: 'Bank Transfer (NEFT)',
    invoiceNo: 'INV-FM-449',
    notes: 'Brings Marketing to ₹12.8L (85.3% -> 80%+ Warning Tier)'
  },
  {
    id: 'exp-110',
    title: 'Rural Block Transit Diesel & Toll Passes for 12 Support Jeeps',
    category: 'Travel',
    amount: 310000,
    vendor: 'Kashi Fleet Logistics',
    date: '2026-08-10',
    status: 'Paid',
    method: 'UPI (GPay)',
    invoiceNo: 'INV-KFL-512',
    notes: 'Covers outstation rallies in 3 rural assembly segments'
  },
  {
    id: 'exp-111',
    title: 'Helicopter Helipad Setup, Security Escort & Refueling',
    category: 'Travel',
    amount: 245000,
    vendor: 'Eastern Aviation Support Ltd.',
    date: '2026-08-12',
    status: 'Paid',
    method: 'Bank Transfer (NEFT)',
    invoiceNo: 'INV-VIP-991',
    notes: 'Brings Travel to ₹7.65L (95.6% -> 95%+ Critical Overburn Tier)'
  }
];

export function CampaignBudgetModule({ compact = false }) {
  // Budget & Categories State
  const [totalBudget, setTotalBudget] = useState(0);
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Alert Thresholds Configuration
  const [warningThreshold, setWarningThreshold] = useState(80); // 80%
  const [criticalThreshold, setCriticalThreshold] = useState(95); // 95%
  const [showAlertBanner, setShowAlertBanner] = useState(true);
  const [filterOnlyAlerted, setFilterOnlyAlerted] = useState(false);

  // Form toggles & modal states
  const [showTopExpenseForm, setShowTopExpenseForm] = useState(true);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showBudgetEditModal, setShowBudgetEditModal] = useState(false);
  const [showReallocateModal, setShowReallocateModal] = useState(false);
  const [showThresholdConfigModal, setShowThresholdConfigModal] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  // New Expense Form State
  const [newExpense, setNewExpense] = useState({
    title: '',
    category: '',
    amount: '',
    vendor: '',
    date: new Date().toISOString().split('T')[0],
    status: 'Paid',
    method: 'Bank Transfer (NEFT)',
    invoiceNo: '',
    notes: ''
  });

  // Reallocate Buffer State
  const [reallocateState, setReallocateState] = useState({
    fromCatId: '',
    toCatId: '',
    amount: 50000
  });

  // Category Edit / Add State
  const [editingCategory, setEditingCategory] = useState({
    id: '',
    name: '',
    description: '',
    allocated: ''
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const summaryRes = await campaignFinanceService.getSummary();
      if (summaryRes.success) {
        setTotalBudget(summaryRes.reconciliation?.totalBudgetAllocated || 0);
        const mappedCats = (summaryRes.expenditure?.categories || []).map((c, i) => ({
          id: c.id,
          name: c.name,
          description: c.description,
          allocated: c.allocated,
          spent: c.spent,
          color: Object.values(CATEGORY_META)[i % 6]?.color || '#3b82f6'
        }));
        setCategories(mappedCats);
      }

      const expRes = await campaignFinanceService.getExpenses();
      if (expRes.success) {
        const mappedExp = (expRes.data || []).map(e => ({
          id: e.id,
          title: e.description || e.category_name || 'Expense',
          category: e.category_name || 'General',
          amount: parseFloat(e.amount) || 0,
          vendor: e.vendor_name || 'Vendor',
          date: e.expense_date ? e.expense_date.split('T')[0] : '2026-10-01',
          status: e.status || 'Paid',
          method: e.payment_mode || 'Bank Transfer',
          invoiceNo: e.invoice_number || 'N/A',
          notes: e.description || ''
        }));
        setExpenses(mappedExp);
      }
    } catch (err) {
      console.error('Error loading campaign budget:', err);
      setError(err.message || 'Failed to load campaign expenses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Helper Currency Formatter
  const formatInr = (val) => {
    return '₹' + Number(val || 0).toLocaleString('en-IN');
  };

  // Aggregated Telemetry Calculations
  const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const totalAllocatedInCategories = categories.reduce((sum, c) => sum + Number(c.allocated), 0);
  const unallocatedBuffer = Math.max(0, totalBudget - totalAllocatedInCategories);
  const remainingBudget = totalBudget - totalSpent;
  const overallBurnPct = totalBudget > 0 ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0;

  // Category-wise Breakdown Calculations & Threshold Alert Categorization
  const categoryBreakdown = categories.map((cat) => {
    const spentInCat = expenses
      .filter((e) => e.category.toLowerCase() === cat.name.toLowerCase())
      .reduce((sum, e) => sum + Number(e.amount), 0);
    const catAllocated = Number(cat.allocated) || 0;
    const catRemaining = catAllocated - spentInCat;
    const catPct = catAllocated > 0 ? (spentInCat / catAllocated) * 100 : 0;
    const roundedPct = Math.round(catPct * 10) / 10;
    const count = expenses.filter((e) => e.category.toLowerCase() === cat.name.toLowerCase()).length;

    // Determine Alert Level
    let alertLevel = 'normal'; // 'normal', 'warning', 'critical', 'exceeded'
    if (catPct >= 100) {
      alertLevel = 'exceeded';
    } else if (catPct >= criticalThreshold) {
      alertLevel = 'critical';
    } else if (catPct >= warningThreshold) {
      alertLevel = 'warning';
    }

    return {
      ...cat,
      spent: spentInCat,
      remaining: catRemaining,
      percentage: roundedPct,
      alertLevel,
      count
    };
  });

  // Separate Alerted Categories
  const criticalCategories = categoryBreakdown.filter(c => c.alertLevel === 'critical' || c.alertLevel === 'exceeded');
  const warningCategories = categoryBreakdown.filter(c => c.alertLevel === 'warning');
  const alertedCategories = categoryBreakdown.filter(c => c.alertLevel !== 'normal');

  // Calculate Projected Utilization for Active Expense Form
  const selectedCategoryMeta = categoryBreakdown.find(c => c.name.toLowerCase() === newExpense.category.toLowerCase());
  const inputAmountNum = Number(newExpense.amount) || 0;
  const projectedSpent = selectedCategoryMeta ? selectedCategoryMeta.spent + inputAmountNum : 0;
  const projectedAllocated = selectedCategoryMeta ? selectedCategoryMeta.allocated : 1;
  const projectedPct = projectedAllocated > 0 ? Math.round((projectedSpent / projectedAllocated) * 100) : 0;

  let projectedAlert = null;
  if (selectedCategoryMeta && inputAmountNum > 0) {
    if (projectedPct >= 100) {
      projectedAlert = {
        level: 'exceeded',
        title: '🛑 Over-Allocation Breach!',
        msg: `Adding ${formatInr(inputAmountNum)} will exceed ${selectedCategoryMeta.name}'s budget by ${formatInr(projectedSpent - projectedAllocated)} (${projectedPct}% utilization).`,
        bg: 'bg-rose-50 text-rose-900 border-rose-300'
      };
    } else if (projectedPct >= criticalThreshold) {
      projectedAlert = {
        level: 'critical',
        title: `🚨 Critical ${criticalThreshold}%+ Overburn Trigger!`,
        msg: `Adding ${formatInr(inputAmountNum)} will push ${selectedCategoryMeta.name} to ${projectedPct}% of its cap (${formatInr(projectedAllocated - projectedSpent)} left).`,
        bg: 'bg-rose-50 text-rose-900 border-rose-300'
      };
    } else if (projectedPct >= warningThreshold) {
      projectedAlert = {
        level: 'warning',
        title: `⚠️ ${warningThreshold}%+ Budget Warning Trigger!`,
        msg: `Adding ${formatInr(inputAmountNum)} will push ${selectedCategoryMeta.name} to ${projectedPct}% of its budget (${formatInr(projectedAllocated - projectedSpent)} left).`,
        bg: 'bg-amber-50 text-amber-900 border-amber-300'
      };
    }
  }

  // Handle Add New Expense
  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!newExpense.title || !newExpense.amount || Number(newExpense.amount) <= 0) {
      triggerToast('⚠️ Please enter a valid expense title and amount!', 'warning');
      return;
    }

    const targetCat = categoryBreakdown.find(c => c.name.toLowerCase() === (newExpense.category || '').toLowerCase());

    try {
      const res = await campaignFinanceService.recordExpense({
        description: newExpense.title,
        categoryId: targetCat?.id || null,
        categoryName: newExpense.category || 'General Campaign Expense',
        amount: Number(newExpense.amount),
        vendorName: newExpense.vendor || 'Direct Vendor',
        invoiceNumber: newExpense.invoiceNo,
        paymentMode: newExpense.method || 'Bank Transfer',
        expenseDate: newExpense.date || new Date().toISOString().split('T')[0]
      });

      if (res.success) {
        if (res.preFlightAlert === 'CRITICAL' || res.preFlightAlert === 'OVER_BUDGET') {
          triggerToast(`🚨 PRE-FLIGHT ALERT: ${newExpense.category} reaches ${res.preFlightAlert} status!`, 'critical');
        } else if (res.preFlightAlert === 'WARNING') {
          triggerToast(`⚠️ PRE-FLIGHT WARNING: ${newExpense.category} exceeds 80% threshold!`, 'warning');
        } else {
          triggerToast(`✅ Recorded expense: ${formatInr(newExpense.amount)} under ${newExpense.category}`, 'success');
        }

        setNewExpense({
          title: '',
          category: newExpense.category,
          amount: '',
          vendor: '',
          date: new Date().toISOString().split('T')[0],
          status: 'Paid',
          method: 'Bank Transfer (NEFT)',
          invoiceNo: '',
          notes: ''
        });

        loadData();
      }
    } catch (err) {
      triggerToast(`❌ Failed to record expense: ${err.message}`, 'critical');
    }
  };

  // Handle Add / Edit Category
  const handleSaveCategory = (e) => {
    e.preventDefault();
    if (!editingCategory.name || !editingCategory.allocated) return;

    if (editingCategory.id) {
      // Update existing
      setCategories(categories.map(c => c.id === editingCategory.id ? {
        ...c,
        name: editingCategory.name,
        description: editingCategory.description,
        allocated: Number(editingCategory.allocated)
      } : c));
      triggerToast(`Updated category: ${editingCategory.name}`, 'success');
    } else {
      // Create new custom category
      const newCat = {
        id: `cat-${Date.now()}`,
        name: editingCategory.name,
        description: editingCategory.description || 'Custom campaign budget category',
        allocated: Number(editingCategory.allocated),
        color: '#' + Math.floor(Math.random()*16777215).toString(16)
      };
      setCategories([...categories, newCat]);
      triggerToast(`Created new category: ${newCat.name}`, 'success');
    }

    setShowCategoryModal(false);
    setEditingCategory({ id: '', name: '', description: '', allocated: '' });
  };

  // Handle Quick Fund Reallocation
  const handleReallocateFunds = async (e) => {
    e.preventDefault();
    const { fromCatId, toCatId, amount } = reallocateState;
    const transferAmount = Number(amount);

    if (!fromCatId || !toCatId || transferAmount <= 0) {
      triggerToast('⚠️ Please select both donor and receiver categories and a valid amount', 'warning');
      return;
    }
    if (fromCatId === toCatId) {
      triggerToast('⚠️ Donor and Receiver categories must be different', 'warning');
      return;
    }

    try {
      const res = await campaignFinanceService.reallocateBudget({
        sourceCategoryId: fromCatId,
        destinationCategoryId: toCatId,
        amount: transferAmount,
        reason: 'Budget Reallocation via Campaign OS'
      });

      if (res.success) {
        triggerToast(`✨ ${res.message}`, 'success');
        setShowReallocateModal(false);
        loadData();
      }
    } catch (err) {
      triggerToast(`⚠️ Reallocation Error: ${err.message}`, 'warning');
    }

    const fromCat = categories.find(c => c.id === fromCatId);
    const toCat = categories.find(c => c.id === toCatId);

    if (fromCat.allocated < transferAmount) {
      triggerToast(`⚠️ Cannot reallocate more than ${fromCat.name}'s total budget (${formatInr(fromCat.allocated)})`, 'warning');
      return;
    }

    setCategories(categories.map(c => {
      if (c.id === fromCatId) {
        return { ...c, allocated: c.allocated - transferAmount };
      }
      if (c.id === toCatId) {
        return { ...c, allocated: c.allocated + transferAmount };
      }
      return c;
    }));

    setShowReallocateModal(false);
    triggerToast(`✅ Reallocated ${formatInr(transferAmount)} from ${fromCat.name} to ${toCat.name}!`, 'success');
  };

  // Delete Expense
  const handleDeleteExpense = (id) => {
    if (window.confirm('Are you sure you want to remove this expense record?')) {
      setExpenses(expenses.filter(e => e.id !== id));
      triggerToast('Removed expense record.', 'info');
    }
  };

  // Toggle Expense Status
  const handleToggleExpenseStatus = (id) => {
    setExpenses(expenses.map(e => {
      if (e.id === id) {
        const nextStatus = e.status === 'Paid' ? 'Pending Approval' : 'Paid';
        return { ...e, status: nextStatus };
      }
      return e;
    }));
    triggerToast('Updated payment status.', 'info');
  };

  // Trigger Toast Notification
  const triggerToast = (msg, type = 'info') => {
    setToastMessage({ text: msg, type });
    setTimeout(() => setToastMessage(null), 4500);
  };

  // Filtered Expenses List
  const filteredExpenses = expenses.filter(e => {
    const matchesSearch =
      e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.vendor.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.invoiceNo.toLowerCase().includes(searchTerm.toLowerCase());
    
    let matchesCat = filterCategory === 'All' || e.category.toLowerCase() === filterCategory.toLowerCase();
    if (filterCategory === 'AlertedOnly') {
      const catObj = categoryBreakdown.find(c => c.name.toLowerCase() === e.category.toLowerCase());
      matchesCat = catObj && (catObj.alertLevel === 'warning' || catObj.alertLevel === 'critical' || catObj.alertLevel === 'exceeded');
    }

    const matchesStatus = filterStatus === 'All' || e.status === filterStatus;
    return matchesSearch && matchesCat && matchesStatus;
  });

  // Recharts Data Prep
  const pieChartData = categoryBreakdown.map(c => ({
    name: c.name,
    value: c.spent,
    allocated: c.allocated,
    color: c.color || '#3b82f6',
    alertLevel: c.alertLevel
  }));

  const barChartData = categoryBreakdown.map(c => ({
    name: c.name,
    Spent: c.spent,
    Allocated: c.allocated,
    percentage: c.percentage,
    alertLevel: c.alertLevel
  }));

  if (compact) {
    return (
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <PieIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-bold text-slate-900">Campaign Budget Utilization</h3>
                {criticalCategories.length > 0 && (
                  <span className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-black rounded-md flex items-center space-x-1 animate-pulse">
                    <Flame className="w-3 h-3" />
                    <span>{criticalCategories.length} Critical (95%+)</span>
                  </span>
                )}
                {warningCategories.length > 0 && criticalCategories.length === 0 && (
                  <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-black rounded-md flex items-center space-x-1">
                    <AlertTriangle className="w-3 h-3" />
                    <span>{warningCategories.length} Warning (80%+)</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500">Total Budget: {formatInr(totalBudget)}</p>
            </div>
          </div>
          <span className={`px-2.5 py-1 text-xs font-black rounded-lg ${
            overallBurnPct > 90 ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'
          }`}>
            {overallBurnPct}% Spent
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-slate-700">Spent: <strong className="text-slate-900 font-extrabold">{formatInr(totalSpent)}</strong></span>
            <span className="text-slate-500">Remaining: {formatInr(remainingBudget)}</span>
          </div>
          <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden p-0.5 border border-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                overallBurnPct > 90 ? 'bg-rose-600' : overallBurnPct > 80 ? 'bg-amber-500' : 'bg-blue-600'
              }`}
              style={{ width: `${overallBurnPct}%` }}
            />
          </div>
        </div>

        {alertedCategories.length > 0 && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
            {alertedCategories.map(c => (
              <span
                key={c.id}
                className={`px-2 py-0.5 rounded text-[10px] font-extrabold flex items-center space-x-1 ${
                  c.alertLevel === 'critical' || c.alertLevel === 'exceeded'
                    ? 'bg-rose-100 text-rose-800 border border-rose-200'
                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                }`}
              >
                {c.alertLevel === 'critical' || c.alertLevel === 'exceeded' ? (
                  <AlertOctagon className="w-3 h-3 text-rose-600" />
                ) : (
                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                )}
                <span>{c.name}: {c.percentage}%</span>
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Dynamic Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border flex items-center space-x-3 transition-all animate-bounce ${
            toastMessage.type === 'critical'
              ? 'bg-rose-950 text-white border-rose-600 ring-2 ring-rose-500/50'
              : toastMessage.type === 'warning'
              ? 'bg-amber-950 text-white border-amber-600 ring-2 ring-amber-500/50'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          {toastMessage.type === 'critical' ? (
            <AlertOctagon className="w-5 h-5 text-rose-400 shrink-0" />
          ) : toastMessage.type === 'warning' ? (
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          ) : (
            <Sparkles className="w-5 h-5 text-blue-400 shrink-0" />
          )}
          <span className="text-xs font-bold leading-tight">{toastMessage.text}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white ml-2 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Banner Control Center */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-500/20 via-transparent to-transparent pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase bg-blue-500/20 text-blue-400 border border-blue-500/30">
                ADMINISTRATION & EXPENDITURE ENGINE
              </span>
              <span className="text-xs text-slate-400">ECI Expenditure Audit Compliance</span>
              {alertedCategories.length > 0 && (
                <span className="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase bg-rose-500/30 text-rose-300 border border-rose-500/40 flex items-center space-x-1 animate-pulse">
                  <Flame className="w-3 h-3" />
                  <span>{alertedCategories.length} Threshold Alerts Active (80% / 95%)</span>
                </span>
              )}
            </div>
            <h1 className="text-2xl font-black text-white mt-2 flex items-center space-x-2">
              <DollarSign className="w-6 h-6 text-blue-400" />
              <span>Campaign Budget & Category Expense Tracker</span>
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Monitor category allocations vs actuals with real-time visual alerts when spending exceeds 80% (Warning) or 95% (Critical Overburn) thresholds.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowReallocateModal(true)}
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-xs flex items-center space-x-1.5 transition-all cursor-pointer"
              title="Transfer surplus buffer between categories"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Reallocate Buffer</span>
            </button>

            <button
              onClick={() => {
                setEditingCategory({ id: '', name: '', description: '', allocated: '' });
                setShowCategoryModal(true);
              }}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center space-x-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Custom Category</span>
            </button>

            <button
              onClick={() => setShowThresholdConfigModal(true)}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-colors cursor-pointer"
              title="Configure 80% and 95% alert thresholds"
            >
              <BellRing className="w-4 h-4 text-amber-400" />
              <span>Threshold Rules ({warningThreshold}% / {criticalThreshold}%)</span>
            </button>

            <button
              onClick={() => setShowBudgetEditModal(true)}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 text-blue-400" />
              <span>Adjust Limit</span>
            </button>

            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Ledger</span>
            </button>
          </div>
        </div>
      </div>

      {/* 🚨 VISUAL THRESHOLD ALERTS & OVERBURN HUB (QoL Feature) */}
      {showAlertBanner && alertedCategories.length > 0 && (
        <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-850 to-slate-900 border border-slate-700 shadow-md text-white space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl">
                <BellRing className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                  <h3 className="text-sm font-black text-white">
                    Active Budget Overburn & Threshold Alerts
                  </h3>
                  <span className="px-2 py-0.5 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded text-[10px] font-extrabold uppercase">
                    {alertedCategories.length} Categories Flagged
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Visual alert system actively tracking category spend against the <strong>{warningThreshold}% Warning</strong> and <strong>{criticalThreshold}% Critical Overburn</strong> limits.
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setFilterCategory(filterCategory === 'AlertedOnly' ? 'All' : 'AlertedOnly');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                  filterCategory === 'AlertedOnly'
                    ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                    : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>{filterCategory === 'AlertedOnly' ? 'Viewing Alerted Only' : 'Filter Ledger for Flagged'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowReallocateModal(true)}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center space-x-1 cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>Reallocate Funds</span>
              </button>
            </div>
          </div>

          {/* Cards Grid for Alerted Categories */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {alertedCategories.map((cat) => {
              const meta = CATEGORY_META[cat.name] || CATEGORY_META.Other;
              const isCritical = cat.alertLevel === 'critical' || cat.alertLevel === 'exceeded';
              const IconComp = meta.icon;

              return (
                <div
                  key={cat.id}
                  className={`p-4 rounded-xl border relative transition-all ${
                    isCritical
                      ? 'bg-rose-950/50 border-rose-500/50 text-rose-100 ring-1 ring-rose-500/30'
                      : 'bg-amber-950/40 border-amber-500/50 text-amber-100 ring-1 ring-amber-500/20'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2">
                      <div className={`p-1.5 rounded-lg ${isCritical ? 'bg-rose-900/60 text-rose-300' : 'bg-amber-900/60 text-amber-300'}`}>
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-xs text-white flex items-center space-x-1.5">
                          <span>{cat.name}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                            isCritical ? 'bg-rose-600 text-white' : 'bg-amber-500 text-slate-950'
                          }`}>
                            {isCritical ? `🚨 ${cat.percentage}% Critical (95%+)` : `⚠️ ${cat.percentage}% Warning (80%+)`}
                          </span>
                        </h4>
                        <p className="text-[10px] text-slate-300 mt-0.5">
                          Spent: <strong className="text-white">{formatInr(cat.spent)}</strong> / Limit: {formatInr(cat.allocated)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Progress visualization */}
                  <div className="mt-2.5 space-y-1">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className={isCritical ? 'text-rose-300' : 'text-amber-300'}>
                        Remaining Runway: <strong>{formatInr(cat.remaining)}</strong>
                      </span>
                      <span className="text-white font-mono">{cat.percentage}%</span>
                    </div>
                    <div className="w-full bg-slate-950/80 h-2 rounded-full overflow-hidden border border-slate-700 relative">
                      {/* 80% and 95% tick marks */}
                      <div className="absolute left-[80%] top-0 bottom-0 w-0.5 bg-amber-400 z-10 opacity-70" title="80% Threshold" />
                      <div className="absolute left-[95%] top-0 bottom-0 w-0.5 bg-rose-500 z-10 opacity-90" title="95% Threshold" />
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isCritical ? 'bg-rose-500 animate-pulse' : 'bg-amber-500'
                        }`}
                        style={{ width: `${Math.min(100, cat.percentage)}%` }}
                      />
                    </div>
                  </div>

                  {/* Action Quick Links */}
                  <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[10px]">
                    <button
                      type="button"
                      onClick={() => {
                        setFilterCategory(cat.name);
                        const tableEl = document.getElementById('expense-ledger-section');
                        if (tableEl) tableEl.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="text-blue-300 hover:text-white font-extrabold flex items-center space-x-0.5 cursor-pointer"
                    >
                      <span>Inspect {cat.count} Expenses</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setReallocateState({
                          fromCatId: categories.find(c => c.id !== cat.id)?.id || '',
                          toCatId: cat.id,
                          amount: 50000
                        });
                        setShowReallocateModal(true);
                      }}
                      className={`px-2 py-0.5 rounded font-bold cursor-pointer transition-colors ${
                        isCritical ? 'bg-rose-800 hover:bg-rose-700 text-white' : 'bg-amber-700 hover:bg-amber-600 text-white'
                      }`}
                    >
                      + Top Up Buffer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 🚀 TOP INLINE RECORD CAMPAIGN EXPENSE FORM WITH LIVE PRE-FLIGHT ALERT */}
      <div className="bg-white p-5 rounded-2xl border border-blue-200 shadow-xs space-y-4 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-blue-100 text-blue-700 rounded-xl shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-black text-slate-900">
                  Record Campaign Expense Form
                </h3>
                <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-[10px] font-extrabold uppercase">
                  Zero Scroll Quick Log
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Log new vendor bills, marketing disbursements, and travel costs. Pre-flight checks alert automatically before breaching 80% or 95% caps.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowTopExpenseForm(!showTopExpenseForm)}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer shrink-0"
          >
            {showTopExpenseForm ? 'Minimize Form' : 'Expand Expense Form'}
          </button>
        </div>

        {showTopExpenseForm && (
          <form onSubmit={handleAddExpense} className="space-y-4 pt-1 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Expense Title / Item Description *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ward #12 Public Sabha Stage & Sound Setup"
                  value={newExpense.title}
                  onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Category *</label>
                <select
                  value={newExpense.category}
                  onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                >
                  {categoryBreakdown.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name} ({formatInr(c.allocated)}) — {c.percentage}% Spent
                      {c.alertLevel === 'critical' || c.alertLevel === 'exceeded' ? ' 🚨 [95%+ CRITICAL]' : c.alertLevel === 'warning' ? ' ⚠️ [80%+ WARNING]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Expense Amount (₹ INR) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="e.g. 50000"
                  value={newExpense.amount}
                  onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Vendor / Payee Name</label>
                <input
                  type="text"
                  placeholder="e.g. Banaras Offset Printers / Kashi Sound Works"
                  value={newExpense.vendor}
                  onChange={(e) => setNewExpense({ ...newExpense, vendor: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Method & Status</label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newExpense.method}
                    onChange={(e) => setNewExpense({ ...newExpense, method: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="Bank Transfer (NEFT)">Bank Transfer (NEFT)</option>
                    <option value="UPI (GPay)">UPI (GPay)</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Cash">Cash</option>
                  </select>

                  <select
                    value={newExpense.status}
                    onChange={(e) => setNewExpense({ ...newExpense, status: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending Approval">Pending Approval</option>
                    <option value="Scheduled">Scheduled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Invoice # / Notes</label>
                <input
                  type="text"
                  placeholder="e.g. INV-9021 / Verified for ECI audit"
                  value={newExpense.notes}
                  onChange={(e) => setNewExpense({ ...newExpense, notes: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>
            </div>

            {/* Dynamic Pre-Flight Alert Callout */}
            {projectedAlert && (
              <div className={`p-3 rounded-xl border flex items-center space-x-3 transition-all ${projectedAlert.bg}`}>
                {projectedAlert.level === 'exceeded' || projectedAlert.level === 'critical' ? (
                  <AlertOctagon className="w-5 h-5 text-rose-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                )}
                <div>
                  <h5 className="font-extrabold text-xs">{projectedAlert.title}</h5>
                  <p className="text-[11px] font-medium opacity-90 mt-0.5">{projectedAlert.msg}</p>
                </div>
              </div>
            )}

            {/* Quick Presets & Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-500 mr-1">Quick Presets:</span>
                {[5000, 10000, 25000, 50000, 100000, 250000].map((preset) => (
                  <button
                    type="button"
                    key={preset}
                    onClick={() => setNewExpense({ ...newExpense, amount: String(preset) })}
                    className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200/60 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                  >
                    +₹{preset.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs transition-all cursor-pointer flex items-center space-x-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Log Expense Item</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Top Level Summary Cards with Alert Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>Total Campaign Budget</span>
            <DollarSign className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{formatInr(totalBudget)}</p>
          <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1 border-t border-slate-100">
            <span>Defined Limit</span>
            <button
              type="button"
              onClick={() => setShowBudgetEditModal(true)}
              className="text-blue-600 font-extrabold hover:underline cursor-pointer"
            >
              Edit Limit
            </button>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>Total Expenses Spent</span>
            <TrendingUp className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{formatInr(totalSpent)}</p>
          <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1 border-t border-slate-100">
            <span>Overall Burn: {overallBurnPct}%</span>
            <span className={`font-black ${overallBurnPct > 90 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {overallBurnPct > 90 ? 'High Burn' : 'On Track'}
            </span>
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-xs space-y-2 transition-all ${
          alertedCategories.length > 0
            ? 'bg-rose-50/70 border-rose-300 text-rose-900 ring-2 ring-rose-400/20'
            : 'bg-white border-slate-200 text-slate-900'
        }`}>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className={alertedCategories.length > 0 ? 'text-rose-700' : 'text-slate-500'}>
              Threshold Overburn Alerts
            </span>
            <BellRing className={`w-4 h-4 ${alertedCategories.length > 0 ? 'text-rose-600 animate-pulse' : 'text-slate-400'}`} />
          </div>
          <div className="flex items-baseline space-x-2">
            <p className="text-2xl font-black">{alertedCategories.length} Flagged</p>
            <span className="text-[11px] font-bold text-slate-500">Categories</span>
          </div>
          <div className="flex justify-between items-center text-[10px] pt-1 border-t border-rose-200/60 font-bold">
            <span className="text-rose-700">🚨 {criticalCategories.length} Critical (95%+)</span>
            <span className="text-amber-700">⚠️ {warningCategories.length} Warning (80%+)</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>Remaining Reserve</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-700">{formatInr(remainingBudget)}</p>
          <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1 border-t border-slate-100">
            <span>Unallocated Buffer</span>
            <span className="font-extrabold text-purple-700">{formatInr(unallocatedBuffer)}</span>
          </div>
        </div>
      </div>

      {/* Category Allocation & Expense Tracking Grid with Visual Flags */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <Layers className="w-5 h-5 text-blue-600" />
                <span>Defined Categories & Allocation Caps</span>
              </h2>
              {alertedCategories.length > 0 && (
                <span className="px-2 py-0.5 rounded text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                  {alertedCategories.length} Threshold Alerts Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Categories highlight automatically with visual warning badges and border rings when reaching <strong>{warningThreshold}% (Warning)</strong> or <strong>{criticalThreshold}% (Critical Overburn)</strong>.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                setEditingCategory({ id: '', name: '', description: '', allocated: '' });
                setShowCategoryModal(true);
              }}
              className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-extrabold rounded-xl text-xs flex items-center space-x-1 transition-all cursor-pointer shadow-2xs"
            >
              <Plus className="w-4 h-4 text-blue-600" />
              <span>Create Category</span>
            </button>
          </div>
        </div>

        {/* Categories Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categoryBreakdown.map((cat) => {
            const meta = CATEGORY_META[cat.name] || CATEGORY_META.Other;
            const IconComp = meta.icon;
            const isCritical = cat.alertLevel === 'critical' || cat.alertLevel === 'exceeded';
            const isWarning = cat.alertLevel === 'warning';

            return (
              <div
                key={cat.id}
                className={`p-4 rounded-2xl space-y-3 transition-all flex flex-col justify-between border relative overflow-hidden ${
                  isCritical
                    ? 'bg-rose-50/80 border-rose-300 ring-2 ring-rose-500/30 shadow-xs'
                    : isWarning
                    ? 'bg-amber-50/80 border-amber-300 ring-2 ring-amber-500/20 shadow-xs'
                    : 'bg-slate-50/70 border-slate-200 hover:border-blue-300'
                }`}
              >
                {/* Visual Flag Ribbon / Banner at Card Top */}
                {isCritical && (
                  <div className="flex items-center justify-between p-1.5 px-2.5 bg-rose-600 text-white rounded-lg text-[10px] font-black uppercase tracking-wider">
                    <span className="flex items-center space-x-1">
                      <Flame className="w-3.5 h-3.5 animate-pulse" />
                      <span>CRITICAL OVERBURN (≥{criticalThreshold}%)</span>
                    </span>
                    <span className="font-mono">{cat.percentage}%</span>
                  </div>
                )}

                {isWarning && (
                  <div className="flex items-center justify-between p-1.5 px-2.5 bg-amber-500 text-slate-950 rounded-lg text-[10px] font-black uppercase tracking-wider">
                    <span className="flex items-center space-x-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>BUDGET CAP WARNING (≥{warningThreshold}%)</span>
                    </span>
                    <span className="font-mono">{cat.percentage}%</span>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className={`p-2 rounded-xl ${meta.bg}`}>
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-sm text-slate-900 flex items-center space-x-1.5">
                          <span>{cat.name}</span>
                        </h3>
                        <p className="text-[10px] text-slate-500 line-clamp-1">{cat.description}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategory({
                          id: cat.id,
                          name: cat.name,
                          description: cat.description,
                          allocated: cat.allocated
                        });
                        setShowCategoryModal(true);
                      }}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-white rounded-lg transition-colors cursor-pointer"
                      title="Edit Category Allocation"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Allocation Numbers */}
                  <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-200/60 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold block">Allocated Limit</span>
                      <strong className="text-slate-900 font-black">{formatInr(cat.allocated)}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold block">Actual Spent</span>
                      <strong className={`font-black ${isCritical ? 'text-rose-700' : isWarning ? 'text-amber-700' : 'text-slate-800'}`}>
                        {formatInr(cat.spent)}
                      </strong>
                    </div>
                  </div>

                  {/* Utilization Progress Bar with Visual Threshold Markers at 80% and 95% */}
                  <div className="space-y-1.5 mt-3">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-slate-500">Utilization Rate</span>
                      <span className={isCritical ? 'text-rose-700 font-black' : isWarning ? 'text-amber-700 font-black' : 'text-blue-700 font-bold'}>
                        {cat.percentage}% ({cat.count} items)
                      </span>
                    </div>

                    <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden relative">
                      {/* Visual Tick Mark at 80% */}
                      <div
                        className="absolute left-[80%] top-0 bottom-0 w-0.5 bg-amber-600 z-10"
                        title="80% Warning Limit"
                      />
                      {/* Visual Tick Mark at 95% */}
                      <div
                        className="absolute left-[95%] top-0 bottom-0 w-0.5 bg-rose-600 z-10"
                        title="95% Critical Limit"
                      />
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          cat.percentage >= 100
                            ? 'bg-rose-700'
                            : isCritical
                            ? 'bg-rose-600'
                            : isWarning
                            ? 'bg-amber-500'
                            : 'bg-blue-600'
                        }`}
                        style={{ width: `${Math.min(100, cat.percentage)}%` }}
                      />
                    </div>

                    {/* Progress micro-legend */}
                    <div className="flex justify-between text-[8px] text-slate-400 font-mono px-0.5">
                      <span>0%</span>
                      <span className="text-amber-600 font-bold">80% Alert</span>
                      <span className="text-rose-600 font-bold">95% Overburn</span>
                      <span>100%</span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center text-[11px] pt-2.5 border-t border-slate-200/60 text-slate-600">
                  <span>
                    Remaining: <strong className={cat.remaining < 0 ? 'text-rose-600 font-black' : isCritical ? 'text-rose-700 font-black' : isWarning ? 'text-amber-700 font-black' : 'text-emerald-700 font-bold'}>
                      {formatInr(cat.remaining)}
                    </strong>
                  </span>

                  <div className="flex items-center space-x-2">
                    {isCritical && (
                      <button
                        type="button"
                        onClick={() => {
                          setReallocateState({
                            fromCatId: categories.find(c => c.id !== cat.id)?.id || '',
                            toCatId: cat.id,
                            amount: 50000
                          });
                          setShowReallocateModal(true);
                        }}
                        className="text-rose-700 font-extrabold text-[10px] bg-rose-100 hover:bg-rose-200 px-2 py-0.5 rounded cursor-pointer"
                      >
                        Reallocate
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setNewExpense({ ...newExpense, category: cat.name });
                        setShowTopExpenseForm(true);
                        window.scrollTo({ top: 180, behavior: 'smooth' });
                      }}
                      className="text-blue-600 font-extrabold hover:underline cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Visual Analytics Charts with Threshold Markers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Budget vs Actuals Bar Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">Category Budget vs Actual Expenditure</h3>
              <p className="text-[11px] text-slate-500">Comparing allocated limits against disbursed funds with overburn flags</p>
            </div>
            <PieIcon className="w-5 h-5 text-blue-600" />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(value) => formatInr(value)} />
                <Legend />
                <Bar dataKey="Allocated" fill="#93c5fd" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Spent" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Share Donut Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">Category Spending Distribution</h3>
              <p className="text-[11px] text-slate-500">Share of total campaign expenditure across departments</p>
            </div>
            <Sparkles className="w-5 h-5 text-purple-600" />
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatInr(value)} />
                <Legend layout="horizontal" verticalAlign="bottom" align="center" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Expenses Ledger & Search / Filter Table */}
      <div id="expense-ledger-section" className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <Receipt className="w-5 h-5 text-blue-600" />
                <span>Logged Campaign Expenses Ledger ({filteredExpenses.length})</span>
              </h2>
              {filterCategory === 'AlertedOnly' && (
                <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded-md text-[10px] font-black">
                  Filtered by 80%+/95%+ Alerted Categories
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">Itemized audit ledger of disbursements and invoices with category threshold tags.</p>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-44">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search vendor, item..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className={`p-1.5 border rounded-xl text-xs font-bold outline-hidden ${
                filterCategory === 'AlertedOnly'
                  ? 'bg-amber-100 border-amber-400 text-amber-900 font-black'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <option value="All">All Categories</option>
              <option value="AlertedOnly">⚠️ Alerted Categories Only (≥80%)</option>
              {categories.map(c => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="p-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-hidden"
            >
              <option value="All">All Payment Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Pending Approval">Pending Approval</option>
              <option value="Scheduled">Scheduled</option>
            </select>
          </div>
        </div>

        {/* Expenses Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-extrabold uppercase text-[10px]">
                <th className="p-3">Expense Item / Vendor</th>
                <th className="p-3">Category & Alert Flag</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Payment Method</th>
                <th className="p-3">Date & Invoice</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 font-bold text-xs">
                    No expense records found matching your current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((exp) => {
                  const meta = CATEGORY_META[exp.category] || CATEGORY_META.Other;
                  const catObj = categoryBreakdown.find(c => c.name.toLowerCase() === exp.category.toLowerCase());
                  const isCritical = catObj && (catObj.alertLevel === 'critical' || catObj.alertLevel === 'exceeded');
                  const isWarning = catObj && catObj.alertLevel === 'warning';

                  return (
                    <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3">
                        <span className="font-extrabold text-slate-900 block">{exp.title}</span>
                        <span className="text-[10px] text-slate-500">Payee: {exp.vendor}</span>
                      </td>

                      <td className="p-3">
                        <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                          <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase ${meta.bg}`}>
                            {exp.category}
                          </span>
                          {isCritical && (
                            <span className="px-1.5 py-0.5 bg-rose-100 text-rose-800 rounded text-[9px] font-black flex items-center space-x-0.5 animate-pulse">
                              <AlertOctagon className="w-2.5 h-2.5" />
                              <span>{catObj.percentage}% CRITICAL</span>
                            </span>
                          )}
                          {isWarning && (
                            <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[9px] font-black flex items-center space-x-0.5">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              <span>{catObj.percentage}% WARNING</span>
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-3 font-black text-slate-900 text-sm">
                        {formatInr(exp.amount)}
                      </td>

                      <td className="p-3 text-slate-600 font-medium">
                        {exp.method}
                      </td>

                      <td className="p-3">
                        <span className="font-bold text-slate-800 block">{exp.date}</span>
                        <span className="text-[10px] font-mono text-slate-400">{exp.invoiceNo}</span>
                      </td>

                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => handleToggleExpenseStatus(exp.id)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center space-x-1 cursor-pointer transition-all ${
                            exp.status === 'Paid'
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          <span>{exp.status}</span>
                        </button>
                      </td>

                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete Expense Item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal 1: Add/Edit Category Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 flex items-center space-x-2">
                <Layers className="w-5 h-5 text-blue-600" />
                <span>{editingCategory.id ? 'Edit Category Allocation' : 'Create Custom Budget Category'}</span>
              </h3>
              <button onClick={() => setShowCategoryModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Legal & Compliance / PR Relations"
                  value={editingCategory.name}
                  onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Allocated Budget Limit (₹ INR) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="e.g. 500000"
                  value={editingCategory.allocated}
                  onChange={(e) => setEditingCategory({ ...editingCategory, allocated: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description / Scope</label>
                <textarea
                  rows={2}
                  placeholder="Describe what expenses belong in this category..."
                  value={editingCategory.description}
                  onChange={(e) => setEditingCategory({ ...editingCategory, description: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs cursor-pointer"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Edit Total Campaign Budget Modal */}
      {showBudgetEditModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white max-w-sm w-full rounded-2xl p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 flex items-center space-x-2">
                <Settings className="w-5 h-5 text-blue-600" />
                <span>Adjust Total Campaign Budget</span>
              </h3>
              <button onClick={() => setShowBudgetEditModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block font-bold text-slate-700">Total Campaign Budget (₹ INR) *</label>
              <input
                type="number"
                value={totalBudget}
                onChange={(e) => setTotalBudget(Number(e.target.value))}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-black text-slate-900 text-base focus:ring-2 focus:ring-blue-500 outline-hidden"
              />

              <div className="p-3 bg-blue-50 text-blue-900 rounded-xl border border-blue-200 space-y-1">
                <p className="font-bold">💡 Preset Quick Tiers:</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[2500000, 5000000, 10000000, 25000000].map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setTotalBudget(tier)}
                      className="px-2.5 py-1 bg-white hover:bg-blue-100 text-blue-800 font-bold border border-blue-300 rounded-lg text-[10px] cursor-pointer"
                    >
                      ₹{(tier / 100000).toFixed(0)} Lakhs
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowBudgetEditModal(false);
                    triggerToast(`Updated total budget to ${formatInr(totalBudget)}`, 'success');
                  }}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs cursor-pointer"
                >
                  Confirm Budget
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Quick Buffer Reallocation Modal */}
      {showReallocateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 flex items-center space-x-2">
                <ArrowRightLeft className="w-5 h-5 text-emerald-600" />
                <span>Reallocate Category Buffer</span>
              </h3>
              <button onClick={() => setShowReallocateModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Shift surplus allocation from low-utilization departments to categories experiencing high burn or threshold breaches.
            </p>

            <form onSubmit={handleReallocateFunds} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Transfer From (Surplus Donor Category) *</label>
                <select
                  required
                  value={reallocateState.fromCatId}
                  onChange={(e) => setReallocateState({ ...reallocateState, fromCatId: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                >
                  <option value="">Select Donor Category...</option>
                  {categoryBreakdown.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — Buffer Left: {formatInr(c.remaining)} ({c.percentage}% spent)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Transfer To (Stressed / Overburn Category) *</label>
                <select
                  required
                  value={reallocateState.toCatId}
                  onChange={(e) => setReallocateState({ ...reallocateState, toCatId: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                >
                  <option value="">Select Target Category...</option>
                  {categoryBreakdown.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — Current: {c.percentage}% Spent
                      {c.alertLevel === 'critical' ? ' 🚨 [95%+ CRITICAL]' : c.alertLevel === 'warning' ? ' ⚠️ [80%+ WARNING]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Reallocation Amount (₹ INR) *</label>
                <input
                  type="number"
                  required
                  min="5000"
                  step="5000"
                  value={reallocateState.amount}
                  onChange={(e) => setReallocateState({ ...reallocateState, amount: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowReallocateModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl shadow-xs cursor-pointer"
                >
                  Execute Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 4: Configure Threshold Rules Modal */}
      {showThresholdConfigModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white max-w-sm w-full rounded-2xl p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 flex items-center space-x-2">
                <BellRing className="w-5 h-5 text-amber-500" />
                <span>Threshold Alert Rules</span>
              </h3>
              <button onClick={() => setShowThresholdConfigModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Configure the visual alert trigger percentages for budget category monitoring across the OS.
            </p>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-amber-900">⚠️ Warning Threshold Level:</span>
                  <span className="font-mono font-black text-amber-800 text-sm">{warningThreshold}%</span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="90"
                  step="5"
                  value={warningThreshold}
                  onChange={(e) => setWarningThreshold(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <p className="text-[10px] text-amber-700">Triggers amber warning banners & card highlighting when category spend crosses this %.</p>
              </div>

              <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-rose-900">🚨 Critical Overburn Level:</span>
                  <span className="font-mono font-black text-rose-800 text-sm">{criticalThreshold}%</span>
                </div>
                <input
                  type="range"
                  min="90"
                  max="100"
                  step="1"
                  value={criticalThreshold}
                  onChange={(e) => setCriticalThreshold(Number(e.target.value))}
                  className="w-full accent-rose-600 cursor-pointer"
                />
                <p className="text-[10px] text-rose-700">Triggers red pulsing alerts, card ring highlights, and urgent reallocation flags.</p>
              </div>

              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setWarningThreshold(80);
                    setCriticalThreshold(95);
                    triggerToast('Reset thresholds to default 80% / 95%', 'info');
                  }}
                  className="text-[11px] text-slate-500 hover:text-slate-800 font-bold underline cursor-pointer"
                >
                  Reset Defaults (80% / 95%)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowThresholdConfigModal(false);
                    triggerToast(`Updated thresholds: Warning @ ${warningThreshold}%, Critical @ ${criticalThreshold}%`, 'success');
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs cursor-pointer"
                >
                  Apply Rules
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CampaignBudgetModule;
