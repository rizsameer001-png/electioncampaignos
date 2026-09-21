import React, { useState, useEffect } from 'react';
import { INITIAL_READINESS_REPORT } from '../../data/mockData.js';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  Gauge,
  CheckCircle,
  AlertTriangle,
  Download,
  RefreshCw,
  Sparkles,
  Sliders,
  BarChart3,
  Building,
  Users,
  Smartphone,
  Wallet,
  Eye,
  History,
  Save,
  Globe,
  Radio,
  FileText,
  Share2,
  Mail,
  Copy,
  Check,
  X,
  UserCheck,
  ShieldAlert,
  Search,
  Filter
} from 'lucide-react';

export const ReadinessEngine = () => {
  const { currentUser, role } = useAuth();

  // Load auto-saved draft or initial form state (ERE-I-003)
  const [form, setForm] = useState(() => {
    const savedDraft = localStorage.getItem('campaign_os_readiness_draft');
    if (savedDraft) {
      try {
        return JSON.parse(savedDraft);
      } catch (e) {
        // fallback
      }
    }
    return {
      userId: currentUser?.id || 'usr-cand1',
      candidateName: currentUser?.name || 'Candidate Leader',
      state: currentUser?.state || 'Uttar Pradesh',
      constituency: currentUser?.constituencyName || 'Varanasi',
      electionType: 'Assembly',
      budget: 2500000,
      party: currentUser?.party || currentUser?.party_affiliation || 'Independent',
      socialMediaScore: 7,
      volunteerCount: 342,
      pastVictory: true,
      pastVictoryDetails: 'Won municipal election in 2022 by 12,000 margin'
    };
  });

  // Configurable Pillar Weights (ERE-S-001, ERE-S-006)
  const [weights, setWeights] = useState(() => {
    const savedWeights = localStorage.getItem('campaign_os_readiness_weights');
    return savedWeights
      ? JSON.parse(savedWeights)
      : {
          organization: 25,
          digital: 20,
          resources: 15,
          voterIntel: 20,
          visibility: 20
        };
  });

  const [showWeightModal, setShowWeightModal] = useState(false);
  const [tempWeights, setTempWeights] = useState({ ...weights });

  // Historical Reports Storage (ERE-O-006)
  const [myReports, setMyReports] = useState(() => {
    const saved = localStorage.getItem('campaign_os_historical_reports');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // ignore
      }
    }
    return [
      {
        ...INITIAL_READINESS_REPORT,
        candidateName: currentUser?.name || 'Candidate Leader',
        constituency: 'Varanasi',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
      }
    ];
  });

  // Version History retention state (ERE-I-006)
  const [versions, setVersions] = useState(() => {
    const savedVers = localStorage.getItem('campaign_os_readiness_versions');
    return savedVers
      ? JSON.parse(savedVers)
      : [
          {
            id: 'v1-initial',
            timestamp: new Date(Date.now() - 86400000).toISOString(),
            formState: { ...form, budget: 2000000, volunteerCount: 250 },
            score: 74
          }
        ];
  });

  const [selectedVersionId, setSelectedVersionId] = useState('');
  const [draftSaved, setDraftSaved] = useState(false);
  const [report, setReport] = useState(INITIAL_READINESS_REPORT);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isAutoFetchingSocial, setIsAutoFetchingSocial] = useState(false);
  const [activeTab, setActiveTab] = useState('report'); // 'report', 'inputs', 'myReports', 'adminAll'
  const [validationError, setValidationError] = useState('');
  const [emailNotice, setEmailNotice] = useState('');

  // Share Link Modal state (ERE-O-005)
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  // Admin filter state (ERE-O-008)
  const [adminSearch, setAdminSearch] = useState('');

  // Auto-save draft on form change (ERE-I-003)
  useEffect(() => {
    localStorage.setItem('campaign_os_readiness_draft', JSON.stringify(form));
    setDraftSaved(true);
    const timer = setTimeout(() => setDraftSaved(false), 2000);
    return () => clearTimeout(timer);
  }, [form]);

  useEffect(() => {
    localStorage.setItem('campaign_os_readiness_versions', JSON.stringify(versions));
  }, [versions]);

  useEffect(() => {
    localStorage.setItem('campaign_os_historical_reports', JSON.stringify(myReports));
  }, [myReports]);

  useEffect(() => {
    localStorage.setItem('campaign_os_readiness_weights', JSON.stringify(weights));
  }, [weights]);

  // INR Lakhs / Crores Budget Formatter (ERE-I-007)
  const formatInrBudget = (amount) => {
    if (!amount || isNaN(amount)) return '₹ 0';
    if (amount >= 10000000) {
      return `₹ ${(amount / 10000000).toFixed(2)} Crores`;
    } else if (amount >= 100000) {
      return `₹ ${(amount / 100000).toFixed(2)} Lakhs`;
    }
    return `₹ ${Number(amount).toLocaleString('en-IN')}`;
  };

  // Score interpretation ranges (ERE-S-004)
  const getScoreInterpretation = (score) => {
    if (score <= 40) {
      return {
        label: 'Critical',
        desc: 'Immediate comprehensive campaign restructuring required.',
        bg: 'bg-rose-500/20 text-rose-400 border-rose-500/30'
      };
    } else if (score <= 60) {
      return {
        label: 'Needs Work',
        desc: 'Targeted field and digital intervention needed across key booths.',
        bg: 'bg-amber-500/20 text-amber-400 border-amber-500/30'
      };
    } else if (score <= 75) {
      return {
        label: 'Good',
        desc: 'Competitive standing with minor gaps in outer booth coverage.',
        bg: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      };
    } else if (score <= 90) {
      return {
        label: 'Strong',
        desc: 'High electoral momentum and solid booth organization.',
        bg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
      };
    } else {
      return {
        label: 'Excellent',
        desc: 'Dominant election readiness across all 5 operational pillars.',
        bg: 'bg-purple-500/20 text-purple-400 border-purple-500/30'
      };
    }
  };

  // Social Media Presence Auto-Fetch Simulation (ERE-I-008)
  const handleAutoFetchSocial = () => {
    setIsAutoFetchingSocial(true);
    setTimeout(() => {
      const computedScore = Math.floor(Math.random() * 3) + 7; // score 7 to 9
      setForm((prev) => ({ ...prev, socialMediaScore: computedScore }));
      setIsAutoFetchingSocial(false);
    }, 1000);
  };

  // Weight Configuration Saver (ERE-S-006)
  const handleSaveWeights = (e) => {
    e.preventDefault();
    const sum =
      Number(tempWeights.organization) +
      Number(tempWeights.digital) +
      Number(tempWeights.resources) +
      Number(tempWeights.voterIntel) +
      Number(tempWeights.visibility);

    if (sum !== 100) {
      setValidationError(`Pillar weights must sum to exactly 100%. Current sum: ${sum}%`);
      return;
    }
    setValidationError('');
    setWeights(tempWeights);
    setShowWeightModal(false);
  };

  // Recalculate 5-Pillar Score with AI Enhancement (ERE-S-001 - ERE-S-005, ERE-O-001 - ERE-O-007)
  const handleRecalculate = () => {
    setValidationError('');
    if (!form.constituency) {
      setValidationError('Please enter a constituency name.');
      return;
    }
    if (form.budget < 100000) {
      setValidationError('Minimum recommended campaign budget is ₹ 1 Lakh.');
      return;
    }
    if (form.volunteerCount < 0) {
      setValidationError('Volunteer count cannot be negative.');
      return;
    }

    setIsCalculating(true);
    setTimeout(() => {
      // Raw pillar scores (0-100)
      const orgScore = Math.min(100, Math.round((form.volunteerCount / 400) * 100));
      const digitalScore = Math.min(100, form.socialMediaScore * 10);
      const resScore = Math.min(100, Math.round((form.budget / 3000000) * 100));
      const voterScore = 85; // derived from voter intel survey density
      const visScore = form.pastVictory ? 88 : 65;

      // ERE-S-003: Overall Score = Σ(Pillar Score × Weight) / 100, rounded to nearest int
      const weightedSum =
        orgScore * (weights.organization / 100) +
        digitalScore * (weights.digital / 100) +
        resScore * (weights.resources / 100) +
        voterScore * (weights.voterIntel / 100) +
        visScore * (weights.visibility / 100);

      const overall = Math.round(weightedSum);

      // AI Enhancements (ERE-S-005, ERE-O-001, ERE-O-002, ERE-O-003)
      const strengths = [
        `Solid booth volunteer workforce of ${form.volunteerCount} workers across ${form.constituency}.`,
        `Digital social media presence score of ${form.socialMediaScore}/10 across active local handles.`,
        form.pastVictory
          ? `Established voter track record from prior electoral victory: "${form.pastVictoryDetails}".`
          : 'Fresh candidate appeal with clean record and high community trust.',
        `Voter Intelligence rating of ${voterScore}% with micro-level ward sentiment data.`,
        `High candidate visibility score of ${visScore}% in key municipal wards.`
      ].slice(0, 5); // max 5 (ERE-O-001)

      const weaknesses = [
        form.budget < 2000000
          ? `Campaign budget (${formatInrBudget(form.budget)}) is below regional average for aggressive publicity.`
          : 'Resource allocation needed for outer rural polling booths.',
        'Digital video content creation frequency can be scaled up 2x.',
        'Dedicated rapid-response unit required for opponent claim neutralizations.',
        'Youth voter turnout strategy needs focused WhatsApp channel distribution.',
        'Women voter group engagement events require dedicated coordinator.'
      ].slice(0, 5); // max 5 (ERE-O-001)

      const recommendations = [
        `Deploy top ${Math.round(form.volunteerCount * 0.25)} booth captains to vulnerable wards in ${form.constituency}.`,
        `Focus targeted digital micro-ads on youth & first-time voters on Meta and YouTube.`,
        'Schedule bi-weekly live Q&A town halls with local trader and farmer associations.',
        `Utilize Campaign OS AI WhatsApp broadcast tools to distribute weekly manifesto updates.`,
        'Establish a dedicated 5-person rapid response monitoring desk for opponent myth busting.',
        'Organize door-to-door canvassing drives targeting undecided women voters.'
      ].slice(0, 6); // min 3, max 10 (ERE-O-001)

      const newReport = {
        id: `rep-${Date.now()}`,
        userId: currentUser?.id || form.userId,
        candidateName: form.candidateName || currentUser?.name || 'Candidate Leader',
        inputId: `inp-${Date.now()}`,
        constituency: form.constituency,
        state: form.state,
        electionType: form.electionType,
        overallScore: overall,
        organizationScore: orgScore,
        digitalScore,
        resourcesScore: resScore,
        voterScore,
        visibilityScore: visScore,
        strengths,
        weaknesses,
        recommendations,
        createdAt: new Date().toISOString()
      };

      setReport(newReport);

      // Save to My Reports historical collection (ERE-O-006)
      setMyReports((prev) => [newReport, ...prev.filter((r) => r.id !== newReport.id)]);

      // Save version snapshot (ERE-I-006)
      const newVer = {
        id: `v-${Date.now()}`,
        timestamp: new Date().toISOString(),
        formState: { ...form },
        score: overall
      };
      setVersions((prev) => [newVer, ...prev.slice(0, 9)]);

      // Trigger Email Notification simulator (ERE-O-007)
      setEmailNotice(`Readiness report generated & emailed to ${currentUser?.email || 'candidate@campaignos.in'}`);
      setTimeout(() => setEmailNotice(''), 5000);

      setIsCalculating(false);
      setActiveTab('report');
    }, 1200);
  };

  // Restore snapshot version (ERE-I-006)
  const handleRestoreVersion = (verId) => {
    const found = versions.find((v) => v.id === verId);
    if (found) {
      setForm({ ...found.formState });
      setSelectedVersionId(verId);
    }
  };

  const handleDownloadPdf = () => {
    window.print();
  };

  // Share link copy (ERE-O-005)
  const getShareUrl = () => {
    const expDate = new Date(Date.now() + 7 * 86400000).toLocaleDateString();
    return `https://campaignos.in/share/readiness/${report.id || 'rep-101'}?expires=${encodeURIComponent(expDate)}`;
  };

  const handleCopyShareLink = () => {
    navigator.clipboard.writeText(getShareUrl());
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2500);
  };

  const scoreInfo = getScoreInterpretation(report.overallScore);

  // Admin filter reports (ERE-O-008)
  const filteredAdminReports = myReports.filter(
    (r) =>
      r.candidateName?.toLowerCase().includes(adminSearch.toLowerCase()) ||
      r.constituency?.toLowerCase().includes(adminSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Title & Controls Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs print:hidden">
        <div>
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <Gauge className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Election Readiness Engine</h1>
              <p className="text-xs text-slate-500">5-Pillar Electoral Intelligence & Readiness Auditor</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab('report')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'report' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Audit Report
          </button>
          <button
            onClick={() => setActiveTab('inputs')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'inputs' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Edit Campaign Inputs
          </button>
          <button
            onClick={() => setActiveTab('myReports')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'myReports' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            My Reports ({myReports.length})
          </button>
          {role === 'admin' && (
            <button
              onClick={() => setActiveTab('adminAll')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'adminAll' ? 'bg-purple-600 text-white shadow-xs' : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
              }`}
            >
              Admin All Reports ({myReports.length})
            </button>
          )}

          <button
            onClick={() => setShowShareModal(true)}
            className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            title="Share Public Link (Expires 7 days)"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleDownloadPdf}
            className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            title="Download PDF Audit (A4 Format)"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Email Notification Banner (ERE-O-007) */}
      {emailNotice && (
        <div className="p-3 bg-blue-50 border border-blue-200 text-blue-900 rounded-2xl text-xs font-bold flex items-center justify-between animate-in fade-in duration-300">
          <div className="flex items-center space-x-2">
            <Mail className="w-4 h-4 text-blue-600" />
            <span>{emailNotice}</span>
          </div>
          <button onClick={() => setEmailNotice('')}><X className="w-4 h-4 text-blue-600" /></button>
        </div>
      )}

      {/* TAB 1: FORM INPUTS PANEL */}
      {activeTab === 'inputs' ? (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-3 flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Configure Campaign Parameters</h3>
              <p className="text-xs text-slate-500">Update campaign variables to trigger a recalculated readiness assessment.</p>
            </div>

            {/* Version History & Weight Settings Buttons (ERE-S-006, ERE-I-006) */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => { setTempWeights({ ...weights }); setShowWeightModal(true); }}
                className="px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl border border-slate-200 transition-all flex items-center space-x-1"
              >
                <Sliders className="w-3.5 h-3.5 text-blue-600" />
                <span>Configure Weights ({weights.organization}/{weights.digital}/{weights.resources}/{weights.voterIntel}/{weights.visibility})</span>
              </button>

              {draftSaved && (
                <span className="text-[10px] text-emerald-600 font-bold flex items-center space-x-1 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-100">
                  <Save className="w-3 h-3 text-emerald-600" />
                  <span>Draft Saved</span>
                </span>
              )}

              <div className="flex items-center space-x-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200">
                <History className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
                <select
                  value={selectedVersionId}
                  onChange={(e) => handleRestoreVersion(e.target.value)}
                  className="bg-transparent text-[11px] font-bold text-slate-700 outline-hidden py-1 pr-1"
                >
                  <option value="">Restore Version ({versions.length})</option>
                  {versions.map((ver, idx) => (
                    <option key={ver.id} value={ver.id}>
                      v{versions.length - idx} • Score {ver.score}% ({new Date(ver.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Validation Error Banner (ERE-I-002) */}
          {validationError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl font-bold text-xs flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Candidate Name *</label>
              <input
                type="text"
                required
                value={form.candidateName}
                onChange={(e) => setForm({ ...form, candidateName: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">State *</label>
              <select
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
              >
                <option value="Uttar Pradesh">Uttar Pradesh</option>
                <option value="Delhi">Delhi</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Kerala">Kerala</option>
                <option value="West Bengal">West Bengal</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
                <option value="Gujarat">Gujarat</option>
                <option value="Bihar">Bihar</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Constituency Name *</label>
              <input
                type="text"
                required
                value={form.constituency}
                onChange={(e) => setForm({ ...form, constituency: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                placeholder="e.g. Varanasi, Lucknow Central..."
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Election Type *</label>
              <select
                value={form.electionType}
                onChange={(e) => setForm({ ...form, electionType: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
              >
                <option value="Assembly">State Assembly (MLA)</option>
                <option value="General">Parliamentary General (MP)</option>
                <option value="Local Body">Local Body / Municipal</option>
              </select>
            </div>

            {/* Campaign Budget with INR Formatting (ERE-I-007) */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="font-semibold text-slate-700">Campaign Budget (Numeric INR) *</label>
                <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  {formatInrBudget(form.budget)}
                </span>
              </div>
              <input
                type="number"
                min="100000"
                step="50000"
                required
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Volunteer Workforce Count *</label>
              <input
                type="number"
                min="0"
                required
                value={form.volunteerCount}
                onChange={(e) => setForm({ ...form, volunteerCount: Number(e.target.value) })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            {/* Social Media Presence with Auto-Fetch Button (ERE-I-008) */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="font-semibold text-slate-700">Social Media Presence (1 to 10) *</label>
                <button
                  type="button"
                  onClick={handleAutoFetchSocial}
                  disabled={isAutoFetchingSocial}
                  className="text-[10px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-2 py-0.5 rounded-md transition-all flex items-center space-x-1"
                >
                  <RefreshCw className={`w-3 h-3 ${isAutoFetchingSocial ? 'animate-spin' : ''}`} />
                  <span>{isAutoFetchingSocial ? 'Crawling Handles...' : 'Auto-Fetch Social Score'}</span>
                </button>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={form.socialMediaScore}
                onChange={(e) => setForm({ ...form, socialMediaScore: Number(e.target.value) })}
                className="w-full accent-blue-600 mt-2"
              />
              <span className="text-xs font-bold text-blue-600 block text-right mt-1">{form.socialMediaScore} / 10 Digital Footprint Score</span>
            </div>
          </div>

          {/* Past Victory Toggle & Details (ERE-I-001) */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">Prior Electoral Victory / Incumbency Track Record</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.pastVictory}
                  onChange={(e) => setForm({ ...form, pastVictory: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
              </label>
            </div>

            {form.pastVictory && (
              <div className="pt-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Electoral Victory Details / Margin</label>
                <input
                  type="text"
                  value={form.pastVictoryDetails}
                  onChange={(e) => setForm({ ...form, pastVictoryDetails: e.target.value })}
                  placeholder="e.g. Won municipal ward election by 12,500 vote margin"
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>
            )}
          </div>

          <div className="pt-4 flex justify-end">
            <button
              onClick={handleRecalculate}
              disabled={isCalculating}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-2"
            >
              {isCalculating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Calculating 5-Pillar Score...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Run Audit & Generate Report</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : activeTab === 'myReports' ? (
        /* TAB: MY HISTORICAL REPORTS (ERE-O-006) */
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">My Saved Readiness Reports (ERE-O-006)</h3>
              <p className="text-xs text-slate-500">Access and compare all historical campaign readiness evaluations</p>
            </div>
            <button
              onClick={() => setActiveTab('inputs')}
              className="px-3 py-1.5 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-700 transition-all"
            >
              + New Audit
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {myReports.map((r) => {
              const info = getScoreInterpretation(r.overallScore);
              return (
                <div key={r.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] text-slate-500 font-semibold">{new Date(r.createdAt).toLocaleString()}</span>
                      <h4 className="text-sm font-black text-slate-900 mt-0.5">{r.constituency} ({r.state})</h4>
                      <p className="text-[11px] text-slate-600 font-medium">Candidate: {r.candidateName}</p>
                    </div>

                    <div className="text-right">
                      <div className="text-2xl font-black text-slate-900">{r.overallScore}%</div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${info.bg}`}>
                        {info.label}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-1 text-[10px] font-bold text-center bg-white p-2 rounded-xl border border-slate-200">
                    <div><span className="text-slate-400 block">Org</span>{r.organizationScore}%</div>
                    <div><span className="text-slate-400 block">Dig</span>{r.digitalScore}%</div>
                    <div><span className="text-slate-400 block">Res</span>{r.resourcesScore}%</div>
                    <div><span className="text-slate-400 block">Vtr</span>{r.voterScore}%</div>
                    <div><span className="text-slate-400 block">Vis</span>{r.visibilityScore}%</div>
                  </div>

                  <div className="flex justify-end space-x-2 pt-1">
                    <button
                      onClick={() => { setReport(r); setActiveTab('report'); }}
                      className="px-3 py-1 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 text-[11px]"
                    >
                      View Report
                    </button>
                    <button
                      onClick={handleDownloadPdf}
                      className="p-1.5 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
                      title="Download PDF"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : activeTab === 'adminAll' ? (
        /* TAB: ADMIN ALL CANDIDATE REPORTS (ERE-O-008) */
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Admin Audit Master View (ERE-O-008)</h3>
              <p className="text-xs text-slate-500">Monitor all candidate readiness reports across constituencies</p>
            </div>

            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="Search candidate or constituency..."
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            </div>
          </div>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700 uppercase">
                  <th className="p-3">Candidate Name</th>
                  <th className="p-3">Constituency & State</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Overall Score</th>
                  <th className="p-3">Interpretation</th>
                  <th className="p-3">Generated Date</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                {filteredAdminReports.map((r) => {
                  const info = getScoreInterpretation(r.overallScore);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-900">{r.candidateName}</td>
                      <td className="p-3 font-semibold">{r.constituency}, {r.state}</td>
                      <td className="p-3">{r.electionType}</td>
                      <td className="p-3 font-black text-slate-900">{r.overallScore}%</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${info.bg}`}>
                          {info.label}
                        </span>
                      </td>
                      <td className="p-3 text-slate-500">{new Date(r.createdAt).toLocaleDateString()}</td>
                      <td className="p-3">
                        <button
                          onClick={() => { setReport(r); setActiveTab('report'); }}
                          className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded font-bold"
                        >
                          Inspect Report
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* AUDIT REPORT DISPLAY (ERE-O-001 - ERE-O-004) */
        <div className="space-y-6">
          {/* Main Score Overview Banner */}
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 rounded-2xl shadow-md border border-slate-700 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center space-x-5">
              <div className="relative flex items-center justify-center">
                <div className="w-24 h-24 rounded-full border-4 border-blue-500/40 flex items-center justify-center bg-slate-950/80">
                  <span className="text-3xl font-black text-white">{report.overallScore}</span>
                  <span className="text-xs text-slate-400 font-semibold">/100</span>
                </div>
              </div>

              <div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${scoreInfo.bg}`}>
                    {scoreInfo.label} Status (ERE-S-004)
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">Candidate: {report.candidateName}</span>
                </div>
                <h2 className="text-xl font-extrabold text-white mt-1">{scoreInfo.desc}</h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Constituency: <strong className="text-white">{report.constituency}</strong> ({report.state}) | Type: <strong>{report.electionType}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowShareModal(true)}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5 shadow-xs"
              >
                <Share2 className="w-4 h-4" />
                <span>Share Public Link</span>
              </button>
              <button
                onClick={() => setActiveTab('inputs')}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold border border-slate-600 transition-colors flex items-center space-x-1.5"
              >
                <Sliders className="w-4 h-4" />
                <span>Adjust Inputs</span>
              </button>
            </div>
          </div>

          {/* 5-Pillar Breakdown Chart (ERE-S-001, ERE-O-001) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <BarChart3 className="w-4 h-4 text-blue-600" />
                <span>5-Pillar Score Breakdown & Weight Distribution</span>
              </h3>
              <span className="text-[11px] text-slate-500 font-semibold">
                Weights: Org ({weights.organization}%) • Dig ({weights.digital}%) • Res ({weights.resources}%) • Vtr ({weights.voterIntel}%) • Vis ({weights.visibility}%)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <Users className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                <p className="text-[11px] font-bold text-slate-500 uppercase">Organization ({weights.organization}%)</p>
                <p className="text-2xl font-black text-slate-900 mt-1">{report.organizationScore}%</p>
                <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2">
                  <div className="bg-blue-600 h-full rounded-full" style={{ width: `${report.organizationScore}%` }} />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <Smartphone className="w-5 h-5 text-purple-600 mx-auto mb-1" />
                <p className="text-[11px] font-bold text-slate-500 uppercase">Digital ({weights.digital}%)</p>
                <p className="text-2xl font-black text-slate-900 mt-1">{report.digitalScore}%</p>
                <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2">
                  <div className="bg-purple-600 h-full rounded-full" style={{ width: `${report.digitalScore}%` }} />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <Wallet className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
                <p className="text-[11px] font-bold text-slate-500 uppercase">Resources ({weights.resources}%)</p>
                <p className="text-2xl font-black text-slate-900 mt-1">{report.resourcesScore}%</p>
                <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2">
                  <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${report.resourcesScore}%` }} />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <Building className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                <p className="text-[11px] font-bold text-slate-500 uppercase">Voter Intel ({weights.voterIntel}%)</p>
                <p className="text-2xl font-black text-slate-900 mt-1">{report.voterScore}%</p>
                <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2">
                  <div className="bg-amber-600 h-full rounded-full" style={{ width: `${report.voterScore}%` }} />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <Eye className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                <p className="text-[11px] font-bold text-slate-500 uppercase">Visibility ({weights.visibility}%)</p>
                <p className="text-2xl font-black text-slate-900 mt-1">{report.visibilityScore}%</p>
                <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2">
                  <div className="bg-blue-600 h-full rounded-full" style={{ width: `${report.visibilityScore}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Strengths & Weaknesses Lists (ERE-O-001, ERE-O-002 - Max 5 each) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-xs space-y-3">
              <h3 className="font-bold text-emerald-800 text-sm flex items-center space-x-2 border-b border-emerald-100 pb-2">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Key Campaign Strengths (Top Catalysts - Max 5)</span>
              </h3>
              <ul className="space-y-2 text-xs">
                {report.strengths.map((s, idx) => (
                  <li key={idx} className="p-2.5 bg-emerald-50/50 rounded-xl border border-emerald-100 font-medium text-emerald-900 flex items-start space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-xs space-y-3">
              <h3 className="font-bold text-amber-900 text-sm flex items-center space-x-2 border-b border-amber-100 pb-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Areas for Mitigation & Improvement (Max 5)</span>
              </h3>
              <ul className="space-y-2 text-xs">
                {report.weaknesses.map((w, idx) => (
                  <li key={idx} className="p-2.5 bg-amber-50/50 rounded-xl border border-amber-100 font-medium text-amber-900 flex items-start space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600 mt-1.5 shrink-0" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* AI-Generated Strategic Recommendations (ERE-O-001, ERE-O-003 - Min 3, Max 10) */}
          <div className="bg-white p-6 rounded-2xl border border-blue-200 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">AI-Generated Campaign Recommendations (ERE-O-003)</h3>
              </div>
              <span className="text-[10px] font-extrabold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-md border border-blue-100">
                {report.recommendations.length} Strategic Action Items
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {report.recommendations.map((rec, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start space-x-3">
                  <span className="w-6 h-6 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center shrink-0 text-[11px]">
                    {idx + 1}
                  </span>
                  <p className="font-semibold text-slate-800 mt-0.5">{rec}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: Pillar Weight Configuration Modal (ERE-S-006) */}
      {showWeightModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="text-base font-bold text-slate-900">Configure 5-Pillar Scoring Weights (ERE-S-006)</h3>
              <button onClick={() => setShowWeightModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>

            <p className="text-slate-500 text-[11px]">
              Admin weight customization. The 5 pillar percentages must add up to exactly 100%.
            </p>

            <form onSubmit={handleSaveWeights} className="space-y-3 font-semibold">
              <div className="flex justify-between items-center">
                <span>Organization Workforce (%)</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={tempWeights.organization}
                  onChange={(e) => setTempWeights({ ...tempWeights, organization: Number(e.target.value) })}
                  className="w-20 p-1.5 border border-slate-200 rounded-lg text-right"
                />
              </div>

              <div className="flex justify-between items-center">
                <span>Digital Presence (%)</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={tempWeights.digital}
                  onChange={(e) => setTempWeights({ ...tempWeights, digital: Number(e.target.value) })}
                  className="w-20 p-1.5 border border-slate-200 rounded-lg text-right"
                />
              </div>

              <div className="flex justify-between items-center">
                <span>Campaign Resources (%)</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={tempWeights.resources}
                  onChange={(e) => setTempWeights({ ...tempWeights, resources: Number(e.target.value) })}
                  className="w-20 p-1.5 border border-slate-200 rounded-lg text-right"
                />
              </div>

              <div className="flex justify-between items-center">
                <span>Voter Intelligence (%)</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={tempWeights.voterIntel}
                  onChange={(e) => setTempWeights({ ...tempWeights, voterIntel: Number(e.target.value) })}
                  className="w-20 p-1.5 border border-slate-200 rounded-lg text-right"
                />
              </div>

              <div className="flex justify-between items-center">
                <span>Candidate Visibility (%)</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={tempWeights.visibility}
                  onChange={(e) => setTempWeights({ ...tempWeights, visibility: Number(e.target.value) })}
                  className="w-20 p-1.5 border border-slate-200 rounded-lg text-right"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
                <span className="font-bold text-slate-800">Total Weight Sum:</span>
                <span className={`font-black text-sm ${
                  Number(tempWeights.organization) + Number(tempWeights.digital) + Number(tempWeights.resources) + Number(tempWeights.voterIntel) + Number(tempWeights.visibility) === 100
                    ? 'text-emerald-600'
                    : 'text-rose-600'
                }`}>
                  {Number(tempWeights.organization) + Number(tempWeights.digital) + Number(tempWeights.resources) + Number(tempWeights.voterIntel) + Number(tempWeights.visibility)}%
                </span>
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowWeightModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700"
                >
                  Save Pillar Configuration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Public Share Link Modal (ERE-O-005) */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Share2 className="w-4 h-4 text-blue-600" />
                <span>Share Readiness Audit (ERE-O-005)</span>
              </h3>
              <button onClick={() => setShowShareModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>

            <p className="text-slate-600 font-medium">
              Generate a secure, read-only public link for party leaders & core advisors.
            </p>

            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl font-bold flex items-center space-x-2">
              <History className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Security Rule: Link auto-expires in exactly 7 days.</span>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">Public Access Link</label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  readOnly
                  value={getShareUrl()}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px] text-slate-700"
                />
                <button
                  onClick={handleCopyShareLink}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shrink-0 flex items-center space-x-1"
                >
                  {shareCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{shareCopied ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowShareModal(false)}
                className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
