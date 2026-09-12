import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { generateCampaignPlanApi } from '../../services/api.js';
import { CampaignRoadmapTimeline } from '../roadmap/CampaignRoadmapTimeline.jsx';
import {
  Sparkles,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  Trash2,
  Download,
  Share2,
  RefreshCw,
  Sliders,
  DollarSign,
  TrendingUp,
  MapPin,
  Users,
  Target,
  FileText,
  Copy,
  Check,
  X,
  Shield,
  Layers,
  ChevronDown,
  ChevronUp,
  Award,
  Radio,
  ShieldCheck,
  Flag
} from 'lucide-react';

export const AiCampaignPlanner = () => {
  const { currentUser, role, authorizedConstituency, authorizedState, isCandidateRestricted } = useAuth();
  const isCandidate = role === 'candidate' || isCandidateRestricted;
  const candidateScopeConstituency = authorizedConstituency || currentUser?.constituencyName || 'Varanasi';
  const candidateScopeState = authorizedState || currentUser?.state || 'Uttar Pradesh';

  // Inputs state (ACP-G-001)
  const [form, setForm] = useState({
    budget: 1500000,
    electionType: 'Assembly',
    state: isCandidate ? candidateScopeState : (currentUser?.state || 'Uttar Pradesh'),
    constituency: isCandidate ? candidateScopeConstituency : (currentUser?.constituencyName || 'Varanasi'),
    daysUntilElection: 30,
    targetSegment: 'Youth & Small Business'
  });

  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shareModal, setShareModal] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Subscription AI Usage Tracking (ACP-M-005)
  // Tiers: 'free' (3 max), 'pro' (15 max), 'enterprise' (unlimited)
  const [activeSubTab, setActiveSubTab] = useState('roadmap'); // 'roadmap' | 'ai-blueprint'
  const subscriptionTier = currentUser?.subscriptionTier || 'free';
  const getTierMax = (tier) => {
    if (tier === 'pro') return 15;
    if (tier === 'enterprise') return 999;
    return 3;
  };
  const tierMax = getTierMax(subscriptionTier);

  const [usageCount, setUsageCount] = useState(() => {
    const saved = localStorage.getItem('campaign_os_acp_usage_count');
    return saved ? parseInt(saved, 10) : 1;
  });

  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  // Stored Campaign Plans with Versioning (ACP-G-008)
  const [plans, setPlans] = useState(() => {
    const saved = localStorage.getItem('campaign_os_campaign_plans');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // fallback
      }
    }
    return [
      {
        id: 'plan-v1',
        version: '1.0',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        title: `4-Week Victory Blueprint for Varanasi`,
        inputs: {
          budget: 1500000,
          electionType: 'Assembly',
          state: 'Uttar Pradesh',
          constituency: 'Varanasi',
          daysUntilElection: 30,
          targetSegment: 'Youth & Small Business'
        },
        allocatedBudgetCategories: {
          digital: 450000, // 30%
          ground: 600000,  // 40%
          events: 300000,  // 20%
          misc: 150000     // 10%
        },
        optimalRallyLocations: [
          { venue: 'Godowlia Chowk Crossing', rationale: 'High density footfall of merchants & handloom artisans', expectedVoters: '8,000+' },
          { venue: 'BHU Gate Lanka', rationale: 'Youth hub for first-time voter mobilization', expectedVoters: '12,000+' },
          { venue: 'Sarnath Ward 4 Community Center', rationale: 'Outer rural voter consolidation', expectedVoters: '5,000+' },
          { venue: 'Cantonment Grounds', rationale: 'Central mass rally location for constituency finale', expectedVoters: '25,000+' }
        ],
        weeks: [
          {
            weekNumber: 1,
            theme: 'Booth Activation & Data Mobilization',
            budgetAllocation: 375000,
            digitalActions: [
              { id: 'd11', text: 'Launch official WhatsApp candidate broadcast line', status: 'Completed' },
              { id: 'd12', text: 'Run targeted Meta ads for youth skill development manifesto', status: 'In Progress' }
            ],
            groundActions: [
              { id: 'g11', text: 'Appoint 342 Booth Captains across core wards', status: 'Completed' },
              { id: 'g12', text: 'Distribute 25,000 pamphlet drops in Wards 1 to 12', status: 'In Progress' }
            ],
            milestones: [
              { id: 'm11', text: '100% Booth Captain Mapping', status: 'Completed' },
              { id: 'm12', text: '5,000 Verified Voter Survey Entries', status: 'In Progress' }
            ]
          },
          {
            weekNumber: 2,
            theme: 'Manifesto Launch & Corner Meetings',
            budgetAllocation: 375000,
            digitalActions: [
              { id: 'd21', text: 'Release 2-minute video message on Weaver Welfare Scheme', status: 'Pending' },
              { id: 'd22', text: 'Host Facebook Live Q&A with Local Traders Association', status: 'Pending' }
            ],
            groundActions: [
              { id: 'g21', text: 'Conduct 15 Ward Nukkad Sabhas (Corner Meetings)', status: 'In Progress' },
              { id: 'g22', text: 'Deploy 5 Audio Mobile Campaign Vans with Jingle Playback', status: 'Pending' }
            ],
            milestones: [
              { id: 'm21', text: 'Manifesto Reached 50,000 Citizens', status: 'Pending' }
            ]
          },
          {
            weekNumber: 3,
            theme: 'Mass Rally & Opposition Rebuttal Blitz',
            budgetAllocation: 375000,
            digitalActions: [
              { id: 'd31', text: 'Publish daily video shorts debunking opponent tax claims', status: 'Pending' },
              { id: 'd32', text: 'WhatsApp broadcast campaign to 25,000 opted-in voters', status: 'Pending' }
            ],
            groundActions: [
              { id: 'g31', text: 'Organize Central Bike Rally covering 25km route', status: 'Pending' },
              { id: 'g32', text: 'Town Hall Meeting with Women Self-Help Groups', status: 'Pending' }
            ],
            milestones: [
              { id: 'm31', text: 'Central Rally Attendance > 10,000', status: 'Pending' }
            ]
          },
          {
            weekNumber: 4,
            theme: 'GOTV (Get Out The Vote) & Polling Day Blitz',
            budgetAllocation: 375000,
            digitalActions: [
              { id: 'd41', text: 'Send personalized "Vote Today" WhatsApp reminders', status: 'Pending' }
            ],
            groundActions: [
              { id: 'g41', text: '100% Voter Slip Delivery at Doorsteps', status: 'Pending' },
              { id: 'g42', text: 'Deploy 2 polling agents per booth with check-in app', status: 'Pending' }
            ],
            milestones: [
              { id: 'm41', text: 'Achieve 75%+ Voter Turnout in Core Booths', status: 'Pending' }
            ]
          }
        ]
      }
    ];
  });

  const [activePlanId, setActivePlanId] = useState(plans[0]?.id || '');
  const activePlan = plans.find((p) => p.id === activePlanId) || plans[0];

  const [expandedWeeks, setExpandedWeeks] = useState({ 1: true, 2: true, 3: true, 4: true });
  const [newCustomTask, setNewCustomTask] = useState({ weekNum: 1, type: 'groundActions', text: '' });

  // Update localStorage when plans change
  useEffect(() => {
    localStorage.setItem('campaign_os_campaign_plans', JSON.stringify(plans));

    // Calculate total completed tasks for Dashboard KPI sync (ACP-M-002)
    if (activePlan) {
      let total = 0;
      let completed = 0;
      activePlan.weeks.forEach((w) => {
        ['digitalActions', 'groundActions', 'milestones'].forEach((key) => {
          (w[key] || []).forEach((item) => {
            total++;
            if (item.status === 'Completed') completed++;
          });
        });
      });
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      localStorage.setItem('campaign_os_plan_progress', JSON.stringify({ pct, total, completed }));
    }
  }, [plans, activePlanId]);

  useEffect(() => {
    localStorage.setItem('campaign_os_acp_usage_count', usageCount.toString());
  }, [usageCount]);

  // INR Currency Formatter
  const formatInr = (val) => {
    if (!val || isNaN(val)) return '₹ 0';
    if (val >= 10000000) return `₹ ${(val / 10000000).toFixed(2)} Cr`;
    if (val >= 100000) return `₹ ${(val / 100000).toFixed(2)} Lakhs`;
    return `₹ ${Number(val).toLocaleString('en-IN')}`;
  };

  // Generate / Regenerate AI Plan (ACP-G-001 - ACP-G-008, ACP-M-005)
  const handleGeneratePlan = async () => {
    if (usageCount >= tierMax && subscriptionTier !== 'enterprise') {
      setShowUpgradeModal(true);
      return;
    }

    if (!form.constituency) {
      setError('Please enter a constituency name.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Call API
      const res = await generateCampaignPlanApi({
        budget: form.budget,
        electionType: form.electionType,
        state: form.state,
        constituency: form.constituency,
        daysUntilElection: form.daysUntilElection,
        targetSegment: form.targetSegment,
        feedback
      });

      const rawPlan = res.plan || {};
      const weeksCount = Math.max(2, Math.min(8, Math.ceil(form.daysUntilElection / 7)));

      // ACP-G-004 Auto Budget Allocation: Digital 30%, Ground 40%, Events 20%, Misc 10%
      const totalBudget = Number(form.budget) || 1500000;
      const budgetCategories = {
        digital: Math.round(totalBudget * 0.30),
        ground: Math.round(totalBudget * 0.40),
        events: Math.round(totalBudget * 0.20),
        misc: Math.round(totalBudget * 0.10)
      };

      // Formulate Week-wise actions with default structure (ACP-G-003)
      const weeklyBudget = Math.round(totalBudget / weeksCount);

      const generatedWeeks = Array.from({ length: weeksCount }, (_, i) => {
        const weekNum = i + 1;
        const defaultWeek = rawPlan.weeks && rawPlan.weeks[i] ? rawPlan.weeks[i] : {};

        return {
          weekNumber: weekNum,
          theme: defaultWeek.theme || (
            weekNum === 1 ? 'Booth Activation & Voter Mapping' :
            weekNum === 2 ? 'Manifesto Rollout & Micro-Meetings' :
            weekNum === 3 ? 'Mass Rally & Opposition Counter-Blitz' :
            'Get Out The Vote (GOTV) & Polling Day Blitz'
          ),
          budgetAllocation: weeklyBudget,
          digitalActions: (defaultWeek.digitalActions || [
            `Launch WhatsApp Broadcast Channel for ${form.constituency} Wards`,
            `Targeted Meta Video Ads focusing on ${form.targetSegment}`
          ]).map((text, idx) => ({ id: `d_${weekNum}_${idx}_${Date.now()}`, text, status: 'Pending' })),
          groundActions: (defaultWeek.groundActions || [
            `Deploy booth captains across ${form.constituency} polling stations`,
            `Door-to-door pamphlet drop in target wards`
          ]).map((text, idx) => ({ id: `g_${weekNum}_${idx}_${Date.now()}`, text, status: 'Pending' })),
          milestones: (defaultWeek.milestones || [
            `Achieve 100% booth captain coverage in Ward ${weekNum}`,
            `Reach 10,000+ voter contacts`
          ]).map((text, idx) => ({ id: `m_${weekNum}_${idx}_${Date.now()}`, text, status: 'Pending' }))
        };
      });

      // ACP-G-006 AI Suggested Optimal Rally Locations
      const rallyLocs = [
        { venue: `${form.constituency} Main Market Chowk`, rationale: 'Highest density footfall for merchant & artisan community', expectedVoters: '10,000+' },
        { venue: `${form.constituency} College / Youth Hub Ground`, rationale: 'Optimal venue for first-time voter engagement', expectedVoters: '8,000+' },
        { venue: `Ward #4 Community Field`, rationale: 'High density underserved voter cluster requiring direct outreach', expectedVoters: '6,000+' }
      ];

      const newVersionNum = (plans.length + 1).toFixed(1);
      const newPlanObj = {
        id: `plan-v${Date.now()}`,
        version: newVersionNum,
        createdAt: new Date().toISOString(),
        title: rawPlan.title || `${weeksCount}-Week Victory Blueprint for ${form.constituency}`,
        inputs: { ...form },
        allocatedBudgetCategories: budgetCategories,
        optimalRallyLocations: rallyLocs,
        weeks: generatedWeeks
      };

      setPlans([newPlanObj, ...plans]);
      setActivePlanId(newPlanObj.id);
      setUsageCount((prev) => prev + 1);
      setFeedback('');

      // Auto expand weeks
      const expMap = {};
      generatedWeeks.forEach((w) => { expMap[w.weekNumber] = true; });
      setExpandedWeeks(expMap);

    } catch (err) {
      setError(err.message || 'Failed to generate campaign plan.');
    } finally {
      setLoading(false);
    }
  };

  // ACP-M-001 Candidate can mark plan items as Completed, In-Progress, or Pending
  const handleToggleTaskStatus = (weekNum, categoryKey, itemId) => {
    setPlans((prevPlans) =>
      prevPlans.map((p) => {
        if (p.id !== activePlan.id) return p;
        return {
          ...p,
          weeks: p.weeks.map((w) => {
            if (w.weekNumber !== weekNum) return w;
            return {
              ...w,
              [categoryKey]: (w[categoryKey] || []).map((item) => {
                if (item.id !== itemId) return item;
                const nextStatus =
                  item.status === 'Pending' ? 'In Progress' :
                  item.status === 'In Progress' ? 'Completed' : 'Pending';
                return { ...item, status: nextStatus };
              })
            };
          })
        };
      })
    );
  };

  // ACP-M-003 Candidate can add custom tasks to AI plan
  const handleAddCustomTask = (e, weekNum) => {
    e.preventDefault();
    if (!newCustomTask.text.trim()) return;

    const newTaskObj = {
      id: `custom_${Date.now()}`,
      text: newCustomTask.text.trim(),
      status: 'Pending'
    };

    setPlans((prevPlans) =>
      prevPlans.map((p) => {
        if (p.id !== activePlan.id) return p;
        return {
          ...p,
          weeks: p.weeks.map((w) => {
            if (w.weekNumber !== weekNum) return w;
            return {
              ...w,
              [newCustomTask.type]: [...(w[newCustomTask.type] || []), newTaskObj]
            };
          })
        };
      })
    );

    setNewCustomTask({ weekNum, type: 'groundActions', text: '' });
  };

  // Delete task item
  const handleDeleteTask = (weekNum, categoryKey, itemId) => {
    setPlans((prevPlans) =>
      prevPlans.map((p) => {
        if (p.id !== activePlan.id) return p;
        return {
          ...p,
          weeks: p.weeks.map((w) => {
            if (w.weekNumber !== weekNum) return w;
            return {
              ...w,
              [categoryKey]: (w[categoryKey] || []).filter((i) => i.id !== itemId)
            };
          })
        };
      })
    );
  };

  // ACP-M-004 PDF Print Export
  const handlePrintPdf = () => {
    window.print();
  };

  // Copy share URL
  const handleCopyShareLink = () => {
    const shareUrl = `${window.location.origin}/share/plan/${activePlan?.id || 'v1'}`;
    navigator.clipboard.writeText(shareUrl);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2500);
  };

  // Calculate Overall Progress
  let totalTasksCount = 0;
  let completedTasksCount = 0;
  if (activePlan) {
    activePlan.weeks.forEach((w) => {
      ['digitalActions', 'groundActions', 'milestones'].forEach((key) => {
        (w[key] || []).forEach((i) => {
          totalTasksCount++;
          if (i.status === 'Completed') completedTasksCount++;
        });
      });
    });
  }
  const overallProgressPct = totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Header & AI Usage Counter (ACP-M-005) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600 border border-purple-100">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900">AI Campaign Planner (ACP)</h1>
              <p className="text-xs text-slate-500">Autonomous Week-Wise Tactical Strategy & Budget Allocation Engine</p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {/* AI Usage Quota Counter */}
          <div className="px-3.5 py-1.5 bg-purple-50 border border-purple-200 rounded-xl text-xs font-bold text-purple-900 flex items-center space-x-2">
            <Shield className="w-4 h-4 text-purple-600" />
            <span>
              AI Quota: <strong>{usageCount} / {tierMax === 999 ? '∞' : tierMax}</strong> ({subscriptionTier.toUpperCase()} Tier)
            </span>
            {subscriptionTier === 'free' && usageCount >= tierMax && (
              <button
                onClick={() => setShowUpgradeModal(true)}
                className="ml-2 px-2 py-0.5 bg-purple-600 text-white rounded text-[10px] font-extrabold uppercase hover:bg-purple-700 transition-colors"
              >
                Upgrade
              </button>
            )}
          </div>

          <button
            onClick={handlePrintPdf}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 transition-colors"
            title="Export Plan as PDF"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShareModal(true)}
            className="p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs transition-colors shadow-xs flex items-center space-x-1"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">Share Plan</span>
          </button>
        </div>
      </div>

      {/* Primary Sub-Tab Switcher: Interactive Roadmap vs AI Blueprint Generator */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-2 print:hidden">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveSubTab('roadmap')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer ${
              activeSubTab === 'roadmap'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Interactive Campaign Roadmap & Visual Timeline</span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${activeSubTab === 'roadmap' ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-700'}`}>
              Plot Deadlines & Debates
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('ai-blueprint')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer ${
              activeSubTab === 'ai-blueprint'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Autonomous AI Week-by-Week Tactical Generator</span>
          </button>
        </div>

        <div className="hidden md:flex items-center space-x-2 text-xs text-slate-500 pr-2">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <span>Real-time ECI Timeline & Strategy Hub</span>
        </div>
      </div>

      {/* ROADMAP TIMELINE VIEW */}
      {activeSubTab === 'roadmap' && (
        <CampaignRoadmapTimeline />
      )}

      {/* AI BLUEPRINT GENERATOR VIEW */}
      {activeSubTab === 'ai-blueprint' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: Input Configuration Form (ACP-G-001, ACP-G-005, ACP-G-007) */}
        <div className="lg:col-span-1 space-y-6 print:hidden">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 text-xs">
            <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-1.5">
                  <Sliders className="w-4 h-4 text-blue-600" />
                  <span>Campaign Parameters</span>
                </h3>
                <p className="text-[11px] text-slate-500">Inputs drive Gemini AI week-wise campaign roadmap</p>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl font-bold flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700">State *</label>
                  {isCandidate && (
                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 bg-indigo-100 text-indigo-800 rounded">
                      Authorized Scope
                    </span>
                  )}
                </div>
                {isCandidate ? (
                  <div className="w-full p-2.5 bg-indigo-50/70 border border-indigo-200 rounded-xl font-bold text-indigo-900 flex items-center justify-between">
                    <span>{form.state}</span>
                    <span className="text-[10px] text-indigo-600 font-extrabold">🔒 Locked</span>
                  </div>
                ) : (
                  <select
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Uttar Pradesh">Uttar Pradesh</option>
                    <option value="Delhi">Delhi</option>
                    <option value="Bihar">Bihar</option>
                    <option value="Maharashtra">Maharashtra</option>
                    <option value="Karnataka">Karnataka</option>
                    <option value="West Bengal">West Bengal</option>
                    <option value="Tamil Nadu">Tamil Nadu</option>
                    <option value="Gujarat">Gujarat</option>
                  </select>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700">Constituency Name *</label>
                  {isCandidate && (
                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 bg-indigo-100 text-indigo-800 rounded">
                      Authorized Scope
                    </span>
                  )}
                </div>
                {isCandidate ? (
                  <div className="w-full p-2.5 bg-indigo-50/70 border border-indigo-200 rounded-xl font-bold text-indigo-900 flex items-center justify-between">
                    <span>{form.constituency}</span>
                    <span className="text-[10px] text-indigo-600 font-extrabold">🔒 Locked</span>
                  </div>
                ) : (
                  <input
                    type="text"
                    required
                    value={form.constituency}
                    onChange={(e) => setForm({ ...form, constituency: e.target.value })}
                    placeholder="e.g. Varanasi, Lucknow Central..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Election Type *</label>
                <select
                  value={form.electionType}
                  onChange={(e) => setForm({ ...form, electionType: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Assembly">State Assembly (MLA)</option>
                  <option value="General">Parliamentary General (MP)</option>
                  <option value="Local Body">Local Body / Municipal</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="font-bold text-slate-700">Total Campaign Budget (INR) *</label>
                  <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {formatInr(form.budget)}
                  </span>
                </div>
                <input
                  type="number"
                  step="50000"
                  min="100000"
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Days Until Election *</label>
                <input
                  type="number"
                  min="7"
                  max="180"
                  value={form.daysUntilElection}
                  onChange={(e) => setForm({ ...form, daysUntilElection: Number(e.target.value) })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 outline-hidden focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Will generate {Math.max(2, Math.min(8, Math.ceil(form.daysUntilElection / 7)))} weekly strategy blocks.
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Target Voter Segment (Optional)</label>
                <select
                  value={form.targetSegment}
                  onChange={(e) => setForm({ ...form, targetSegment: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Youth & First-Time Voters">Youth & First-Time Voters (Gen Z)</option>
                  <option value="Youth & Small Business">Youth & Small Traders / Artisans</option>
                  <option value="Women & Self Help Groups">Women Voters & SHG Collectives</option>
                  <option value="Farmers & Rural Laborers">Farmers & Agricultural Workforce</option>
                  <option value="General Broad Campaign">General Broad Outreach</option>
                </select>
              </div>

              {/* Feedback / Instructions for Plan Regeneration (ACP-G-007) */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Custom Strategy Instructions / Feedback</label>
                <textarea
                  rows={2}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="e.g. Focus week 2 on handloom weaver subsidies and door-to-door pamphlet drop..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <button
              onClick={handleGeneratePlan}
              disabled={loading}
              className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs transition-all flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Campaign Plan...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{plans.length > 0 ? 'Regenerate Campaign Plan' : 'Generate AI Campaign Plan'}</span>
                </>
              )}
            </button>
          </div>

          {/* Version History Selector (ACP-G-008) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 text-xs">
            <h3 className="font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-100 pb-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>Saved Plan Versions ({plans.length})</span>
            </h3>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {plans.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setActivePlanId(p.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    p.id === activePlan?.id
                      ? 'bg-blue-50 border-blue-300 font-bold text-blue-900 shadow-2xs'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] text-slate-500 block">
                        v{p.version} • {new Date(p.createdAt).toLocaleDateString()}
                      </span>
                      <strong className="text-xs truncate block mt-0.5">{p.title}</strong>
                    </div>
                    <span className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-bold text-slate-600">
                      {p.inputs?.constituency}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Active Campaign Plan View (ACP-G-002 - ACP-G-006, ACP-M-001 - ACP-M-004) */}
        <div className="lg:col-span-2 space-y-6">
          {activePlan ? (
            <div className="space-y-6">
              {/* Plan Header Card & Progress Bar */}
              <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-purple-950 text-white p-6 rounded-2xl shadow-md border border-slate-700 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-500/30 text-purple-200 text-[10px] font-black border border-purple-400/30 uppercase">
                        AI Version {activePlan.version}
                      </span>
                      <span className="text-[11px] text-slate-300 font-semibold">
                        Generated {new Date(activePlan.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <h2 className="text-xl font-extrabold text-white mt-1">{activePlan.title}</h2>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Constituency: <strong>{activePlan.inputs?.constituency}</strong> ({activePlan.inputs?.state}) | Type: <strong>{activePlan.inputs?.electionType}</strong> | Budget: <strong>{formatInr(activePlan.inputs?.budget)}</strong>
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-2xl font-black text-emerald-400">{overallProgressPct}%</div>
                    <span className="text-[10px] text-slate-300 uppercase font-bold tracking-wider">Overall Execution</span>
                  </div>
                </div>

                {/* Overall Execution Progress Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-300">
                    <span>Campaign Deliverables Completed</span>
                    <span>{completedTasksCount} / {totalTasksCount} Action Items</span>
                  </div>
                  <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden border border-slate-700">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-emerald-400 h-full transition-all duration-500"
                      style={{ width: `${overallProgressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* ACP-G-004 Auto-Allocated Budget Category Breakdown */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    <span>Auto-Allocated Budget Distribution (ACP-G-004)</span>
                  </h3>
                  <span className="text-xs font-black text-emerald-700">
                    Total: {formatInr(activePlan.inputs?.budget)}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-100">
                    <span className="text-[10px] font-extrabold text-purple-700 uppercase block">Digital Ads & Media (30%)</span>
                    <p className="text-base font-black text-purple-900 mt-1">
                      {formatInr(activePlan.allocatedBudgetCategories?.digital)}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100">
                    <span className="text-[10px] font-extrabold text-blue-700 uppercase block">Ground & Booth Operations (40%)</span>
                    <p className="text-base font-black text-blue-900 mt-1">
                      {formatInr(activePlan.allocatedBudgetCategories?.ground)}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                    <span className="text-[10px] font-extrabold text-amber-700 uppercase block">Rallies & Events (20%)</span>
                    <p className="text-base font-black text-amber-900 mt-1">
                      {formatInr(activePlan.allocatedBudgetCategories?.events)}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-100 border border-slate-200">
                    <span className="text-[10px] font-extrabold text-slate-600 uppercase block">Contingency & Misc (10%)</span>
                    <p className="text-base font-black text-slate-900 mt-1">
                      {formatInr(activePlan.allocatedBudgetCategories?.misc)}
                    </p>
                  </div>
                </div>
              </div>

              {/* ACP-G-006 AI Suggested Optimal Rally Locations */}
              {activePlan.optimalRallyLocations && activePlan.optimalRallyLocations.length > 0 && (
                <div className="bg-white p-6 rounded-2xl border border-blue-200 shadow-xs space-y-3">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                      <MapPin className="w-4 h-4 text-rose-600" />
                      <span>AI Suggested Optimal Rally & Nukkad Sabha Venues (ACP-G-006)</span>
                    </h3>
                    <span className="text-[10px] font-bold bg-rose-50 text-rose-700 px-2 py-0.5 rounded border border-rose-100">
                      Voter Density Optimization
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {activePlan.optimalRallyLocations.map((loc, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                        <div className="flex justify-between items-center">
                          <strong className="text-slate-900 font-bold text-xs flex items-center space-x-1">
                            <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            <span>{loc.venue}</span>
                          </strong>
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-extrabold rounded">
                            {loc.expectedVoters} Voters
                          </span>
                        </div>
                        <p className="text-slate-600 text-[11px]">{loc.rationale}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ACP-G-002, ACP-G-003 Week-Wise Tactical Strategy Breakdown */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                    <Calendar className="w-5 h-5 text-blue-600" />
                    <span>Week-Wise Campaign Roadmap</span>
                  </h3>
                  <span className="text-xs text-slate-500 font-semibold">
                    Click items to toggle status (Pending → In Progress → Completed)
                  </span>
                </div>

                {activePlan.weeks?.map((week) => {
                  const isExpanded = expandedWeeks[week.weekNumber] !== false;

                  // Week progress
                  let weekTotal = 0;
                  let weekDone = 0;
                  ['digitalActions', 'groundActions', 'milestones'].forEach((k) => {
                    (week[k] || []).forEach((i) => {
                      weekTotal++;
                      if (i.status === 'Completed') weekDone++;
                    });
                  });
                  const weekPct = weekTotal > 0 ? Math.round((weekDone / weekTotal) * 100) : 0;

                  return (
                    <div
                      key={week.weekNumber}
                      className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition-all"
                    >
                      {/* Week Header Accordion Bar */}
                      <div
                        onClick={() =>
                          setExpandedWeeks({
                            ...expandedWeeks,
                            [week.weekNumber]: !isExpanded
                          })
                        }
                        className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-100 transition-colors"
                      >
                        <div className="flex items-center space-x-3">
                          <span className="w-8 h-8 rounded-xl bg-purple-600 text-white font-extrabold flex items-center justify-center text-xs shadow-2xs">
                            W{week.weekNumber}
                          </span>
                          <div>
                            <h4 className="text-sm font-extrabold text-slate-900">
                              Week {week.weekNumber}: {week.theme}
                            </h4>
                            <span className="text-[11px] text-slate-500 font-medium">
                              Estimated Budget: {formatInr(week.budgetAllocation)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-4">
                          <div className="text-right hidden sm:block">
                            <span className="text-xs font-bold text-slate-900">{weekPct}% Complete</span>
                            <div className="w-20 bg-slate-200 h-1.5 rounded-full mt-1">
                              <div className="bg-purple-600 h-full rounded-full" style={{ width: `${weekPct}%` }} />
                            </div>
                          </div>

                          {isExpanded ? (
                            <ChevronUp className="w-5 h-5 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                      </div>

                      {/* Week Body Content */}
                      {isExpanded && (
                        <div className="p-5 space-y-5 text-xs">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {/* Category 1: Digital Actions */}
                            <div className="p-3.5 bg-purple-50/50 rounded-xl border border-purple-100 space-y-2">
                              <div className="flex justify-between items-center border-b border-purple-100 pb-1.5">
                                <span className="font-extrabold text-purple-900 uppercase text-[11px] flex items-center space-x-1">
                                  <span>📲 Digital Actions</span>
                                </span>
                                <span className="text-[10px] text-purple-700 font-bold">
                                  {(week.digitalActions || []).length} items
                                </span>
                              </div>

                              <ul className="space-y-2">
                                {(week.digitalActions || []).map((item) => (
                                  <li
                                    key={item.id}
                                    className="p-2 bg-white rounded-lg border border-purple-100 flex items-start justify-between gap-2 shadow-2xs"
                                  >
                                    <span
                                      onClick={() => handleToggleTaskStatus(week.weekNumber, 'digitalActions', item.id)}
                                      className={`font-medium cursor-pointer flex-1 ${
                                        item.status === 'Completed'
                                          ? 'line-through text-slate-400'
                                          : 'text-slate-800'
                                      }`}
                                    >
                                      {item.text}
                                    </span>

                                    <div className="flex items-center space-x-1 shrink-0">
                                      <button
                                        onClick={() => handleToggleTaskStatus(week.weekNumber, 'digitalActions', item.id)}
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                          item.status === 'Completed'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : item.status === 'In Progress'
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-slate-100 text-slate-600'
                                        }`}
                                      >
                                        {item.status}
                                      </button>
                                      <button
                                        onClick={() => handleDeleteTask(week.weekNumber, 'digitalActions', item.id)}
                                        className="text-slate-300 hover:text-rose-600 p-0.5"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Category 2: Ground Actions */}
                            <div className="p-3.5 bg-blue-50/50 rounded-xl border border-blue-100 space-y-2">
                              <div className="flex justify-between items-center border-b border-blue-100 pb-1.5">
                                <span className="font-extrabold text-blue-900 uppercase text-[11px] flex items-center space-x-1">
                                  <span>🚩 Ground Actions</span>
                                </span>
                                <span className="text-[10px] text-blue-700 font-bold">
                                  {(week.groundActions || []).length} items
                                </span>
                              </div>

                              <ul className="space-y-2">
                                {(week.groundActions || []).map((item) => (
                                  <li
                                    key={item.id}
                                    className="p-2 bg-white rounded-lg border border-blue-100 flex items-start justify-between gap-2 shadow-2xs"
                                  >
                                    <span
                                      onClick={() => handleToggleTaskStatus(week.weekNumber, 'groundActions', item.id)}
                                      className={`font-medium cursor-pointer flex-1 ${
                                        item.status === 'Completed'
                                          ? 'line-through text-slate-400'
                                          : 'text-slate-800'
                                      }`}
                                    >
                                      {item.text}
                                    </span>

                                    <div className="flex items-center space-x-1 shrink-0">
                                      <button
                                        onClick={() => handleToggleTaskStatus(week.weekNumber, 'groundActions', item.id)}
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                          item.status === 'Completed'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : item.status === 'In Progress'
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-slate-100 text-slate-600'
                                        }`}
                                      >
                                        {item.status}
                                      </button>
                                      <button
                                        onClick={() => handleDeleteTask(week.weekNumber, 'groundActions', item.id)}
                                        className="text-slate-300 hover:text-rose-600 p-0.5"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Category 3: Key Milestones */}
                            <div className="p-3.5 bg-emerald-50/50 rounded-xl border border-emerald-100 space-y-2">
                              <div className="flex justify-between items-center border-b border-emerald-100 pb-1.5">
                                <span className="font-extrabold text-emerald-900 uppercase text-[11px] flex items-center space-x-1">
                                  <span>🏆 Key Milestones</span>
                                </span>
                                <span className="text-[10px] text-emerald-700 font-bold">
                                  {(week.milestones || []).length} items
                                </span>
                              </div>

                              <ul className="space-y-2">
                                {(week.milestones || []).map((item) => (
                                  <li
                                    key={item.id}
                                    className="p-2 bg-white rounded-lg border border-emerald-100 flex items-start justify-between gap-2 shadow-2xs"
                                  >
                                    <span
                                      onClick={() => handleToggleTaskStatus(week.weekNumber, 'milestones', item.id)}
                                      className={`font-medium cursor-pointer flex-1 ${
                                        item.status === 'Completed'
                                          ? 'line-through text-slate-400'
                                          : 'text-slate-800'
                                      }`}
                                    >
                                      {item.text}
                                    </span>

                                    <div className="flex items-center space-x-1 shrink-0">
                                      <button
                                        onClick={() => handleToggleTaskStatus(week.weekNumber, 'milestones', item.id)}
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                          item.status === 'Completed'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : item.status === 'In Progress'
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-slate-100 text-slate-600'
                                        }`}
                                      >
                                        {item.status}
                                      </button>
                                      <button
                                        onClick={() => handleDeleteTask(week.weekNumber, 'milestones', item.id)}
                                        className="text-slate-300 hover:text-rose-600 p-0.5"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          {/* ACP-M-003 Add Custom Task Form */}
                          <form
                            onSubmit={(e) => handleAddCustomTask(e, week.weekNumber)}
                            className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-2"
                          >
                            <span className="text-slate-500 font-bold shrink-0 text-[11px]">Add Custom Item:</span>
                            <select
                              value={newCustomTask.weekNum === week.weekNumber ? newCustomTask.type : 'groundActions'}
                              onChange={(e) => setNewCustomTask({ weekNum: week.weekNumber, type: e.target.value, text: newCustomTask.text })}
                              className="p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                            >
                              <option value="groundActions">Ground Action</option>
                              <option value="digitalActions">Digital Action</option>
                              <option value="milestones">Milestone</option>
                            </select>
                            <input
                              type="text"
                              placeholder="e.g. Meet Weaver Union Representatives in Ward 8..."
                              value={newCustomTask.weekNum === week.weekNumber ? newCustomTask.text : ''}
                              onChange={(e) => setNewCustomTask({ weekNum: week.weekNumber, type: newCustomTask.type || 'groundActions', text: e.target.value })}
                              className="flex-1 p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                            />
                            <button
                              type="submit"
                              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shrink-0"
                            >
                              + Add Task
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
              <Sparkles className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No AI Campaign Plan Generated Yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Fill in the campaign parameters on the left and click "Generate AI Campaign Plan" to produce a 4-week tactical roadmap.
              </p>
            </div>
          )}
        </div>
      </div>
      )}

      {/* SHARE MODAL (ACP-M-004) */}
      {shareModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="text-base font-bold text-slate-900">Share AI Campaign Plan</h3>
              <button onClick={() => setShareModal(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <p className="text-slate-600">
              Share this week-by-week campaign blueprint with your campaign war room leads, booth managers, or candidate strategy team.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Public Shareable URL</label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    readOnly
                    value={`${window.location.origin}/share/plan/${activePlan?.id || 'v1'}`}
                    className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px]"
                  />
                  <button
                    onClick={handleCopyShareLink}
                    className="px-3 py-2 bg-blue-600 text-white rounded-xl font-bold flex items-center space-x-1"
                  >
                    {shareCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{shareCopied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
                <button
                  onClick={() => {
                    setEmailSent(true);
                    setTimeout(() => setEmailSent(false), 3000);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold"
                >
                  {emailSent ? '✓ Email Sent to Team' : 'Email Plan Summary'}
                </button>
                <button
                  onClick={handlePrintPdf}
                  className="px-4 py-2 bg-slate-900 text-white rounded-xl font-bold"
                >
                  Download PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UPGRADE MODAL FOR AI TIER LIMIT (ACP-M-005) */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs text-center">
            <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center mx-auto">
              <Award className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-black text-slate-900">AI Plan Generation Limit Reached</h3>
            <p className="text-slate-600">
              You have used <strong>{usageCount} / {tierMax}</strong> AI campaign plan generations on your current <strong>{subscriptionTier.toUpperCase()}</strong> plan.
            </p>

            <div className="p-4 bg-purple-50 rounded-xl border border-purple-200 text-left space-y-2">
              <span className="font-extrabold text-purple-900 block">Pro & Enterprise Features:</span>
              <ul className="space-y-1 text-purple-800 text-[11px]">
                <li>✓ Up to 15 (Pro) or Unlimited (Enterprise) AI Generations</li>
                <li>✓ Multi-Constituency Batch Planning</li>
                <li>✓ Direct WhatsApp & SMS Team Broadcast Integration</li>
              </ul>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  alert('Upgraded to Pro Tier with 15 AI Plan generations!');
                  setShowUpgradeModal(false);
                }}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs"
              >
                Upgrade to Pro (₹4,999/mo)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AiCampaignPlanner;
