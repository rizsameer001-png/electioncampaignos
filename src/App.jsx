import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { SearchProvider } from './context/SearchContext.jsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';
import ToastContainer from './components/common/ToastContainer.jsx';
import { GlobalSearchModal } from './components/search/GlobalSearchModal.jsx';
import { AuthContainer } from './components/AuthContainer.jsx';
import useNavigationState from './hooks/useNavigationState.js';
import { Navbar } from './components/layout/Navbar.jsx';
import { Sidebar } from './components/layout/Sidebar.jsx';
import { AuthModal } from './components/auth/AuthModal.jsx';
import { CandidateDashboard } from './components/dashboard/CandidateDashboard.jsx';
import { LiveCommandCenter } from './components/dashboard/LiveCommandCenter.jsx';
import { CentralDashboard } from './components/dashboard/CentralDashboard.jsx';
import { AiCampaignPlanner } from './components/planner/AiCampaignPlanner.jsx';
import { AiToolsHub } from './components/ai/AiToolsHub.jsx';
import { ReadinessEngine } from './components/readiness/ReadinessEngine.jsx';
import { FundraisingTracker } from './components/fundraising/FundraisingTracker.jsx';
import { VolunteerDirectory } from './components/volunteers/VolunteerDirectory.jsx';
import { VolunteerDashboardRoot } from './components/volunteers/VolunteerDashboardRoot.jsx';
import CampaignTaskManagementModule from './components/tasks/CampaignTaskManagementModule.jsx';
import ConstituencyIntelModule from './components/constituency/ConstituencyIntelModule.jsx';
import { PublicLandingPage } from './components/public/PublicLandingPage.jsx';
import { PublicPolicyPage } from './components/public/PublicPolicyPage.jsx';
import { DynamicLogo } from './components/common/DynamicLogo.jsx';
import { BackToTop } from './components/common/BackToTop.jsx';
import { AdminPanel } from './components/admin/AdminPanel.jsx';
import { GrievanceManagement } from './components/admin/GrievanceManagement.jsx';
import { PublicPagesCMS } from './components/admin/cms/PublicPagesCMS.jsx';
import { ContactMessagesManagement } from './components/admin/ContactMessagesManagement.jsx';
import { SubscribersManagement } from './components/admin/SubscribersManagement.jsx';
import { UserManagement } from './components/admin/UserManagement.jsx';
import { SystemSettings } from './components/admin/SystemSettings.jsx';
import { CandidateProfileManager } from './components/auth/CandidateProfileManager.jsx';
import { CampaignRoadmapTimeline } from './components/roadmap/CampaignRoadmapTimeline.jsx';
import VotersManagementModule from './components/voters/VotersManagementModule.jsx';
import FieldTelemetryDashboard from './components/telemetry/FieldTelemetryDashboard.jsx';
import { BoothCanvassingIntelligence } from './components/telemetry/BoothCanvassingIntelligence.jsx';
import VolunteerGpsTrackingModule from './components/gps/VolunteerGpsTrackingModule.jsx';
import ElectoralDistrictHeatmap from './components/analytics/ElectoralDistrictHeatmap.jsx';
import CampaignFinancialDashboard from './components/finance/CampaignFinancialDashboard.jsx';
import CampaignManagerHub from './components/campaign_manager/CampaignManagerHub.jsx';
import { CampaignAdminRoot } from './components/campaign_admin/CampaignAdminRoot.jsx';
import { InteractiveUserManual } from './components/manual/InteractiveUserManual.jsx';
import { ElectoralDataHub } from './components/electoral/ElectoralDataHub.jsx';
import { PartyLifecycleBoard } from './components/electoral/PartyLifecycleBoard.jsx';
import { ElectoralImportCenter } from './components/electoral/ElectoralImportCenter.jsx';
import { CandidateManagementView } from './components/candidate/CandidateManagementView.jsx';
import { CandidatePublicProfile } from './components/public/CandidatePublicProfile.jsx';
import PublicCitizenBoothFinder from './components/voters/PublicCitizenBoothFinder.jsx';
import { PermissionGuard } from './components/auth/PermissionGuard.jsx';
import {
  INITIAL_SERVICES,
  INITIAL_LEADS,
  INITIAL_VOLUNTEERS,
  INITIAL_TASKS
} from './data/mockData.js';
import {
  generateSpeechApi,
  generateManifestoApi,
  generateSocialPostApi,
  generateCampaignPlanApi,
  generateOppositionApi
} from './services/api.js';
import {
  Sparkles,
  MapPin,
  Briefcase,
  Users,
  BarChart3,
  Building,
  Settings as SettingsIcon,
  Send,
  FileText,
  Share2,
  Calendar,
  CheckCircle,
  Clock,
  Search,
  Plus,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

/* -------------------------------------------------------------------------- */
/* Sub-view: AI Tools Hub                                                     */
/* -------------------------------------------------------------------------- */
const AiHubView = () => {
  const { currentUser } = useAuth();
  const [activeTool, setActiveTool] = useState('speech');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [quotaUsed, setQuotaUsed] = useState(24);
  const [quotaMax] = useState(30);

  // Speech form state
  const [topic, setTopic] = useState('Local Development, Handloom Welfare & Jobs');
  const [audience, setAudience] = useState('Public Rally & Ground Workers');
  const [tone, setTone] = useState('Inspirational & High Energy');
  const [language, setLanguage] = useState('Hinglish (Hindi + English)');
  const [duration, setDuration] = useState('5 Minutes');
  const [constituency, setConstituency] = useState(currentUser?.constituency || currentUser?.constituencyName || '');

  // Manifesto form state
  const [party, setParty] = useState(currentUser?.party || currentUser?.party_affiliation || 'Independent');
  const [focusAreas, setFocusAreas] = useState(['Youth Jobs', 'Infrastructure', 'Artisan Welfare']);

  // Social post state
  const [platform, setPlatform] = useState('Twitter / X & WhatsApp');

  // Opposition state
  const [opponentName, setOpponentName] = useState('Rajesh Sharma');
  const [opponentParty, setOpponentParty] = useState('Janata Vikas Party');
  const [recentClaims, setRecentClaims] = useState('Promising unfeasible tax waivers and criticizing recent ward road paving');

  const handleGenerateSpeech = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await generateSpeechApi({ topic, audience, tone, language, duration, constituency });
      setResult(res.speech);
      setQuotaUsed(prev => Math.min(prev + 1, quotaMax));
    } catch (err) {
      setError(err.message || 'Failed to generate speech');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateManifesto = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await generateManifestoApi({ constituency, party, focusAreas, customIssues: 'Waterlogging & weaver insurance' });
      setResult(res.manifesto);
      setQuotaUsed(prev => Math.min(prev + 1, quotaMax));
    } catch (err) {
      setError(err.message || 'Failed to generate manifesto');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateSocial = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await generateSocialPostApi({ topic, platform, tone, language });
      setResult(res.data);
      setQuotaUsed(prev => Math.min(prev + 1, quotaMax));
    } catch (err) {
      setError(err.message || 'Failed to generate social posts');
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePlan = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await generateCampaignPlanApi({ budget: 1500000, electionType: 'Assembly', state: 'Uttar Pradesh', constituency, daysUntilElection: 42 });
      setResult(res.plan);
      setQuotaUsed(prev => Math.min(prev + 1, quotaMax));
    } catch (err) {
      setError(err.message || 'Failed to generate campaign plan');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateOpposition = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await generateOppositionApi({ opponentName, party: opponentParty, constituency, recentClaims });
      setResult(res.intel);
      setQuotaUsed(prev => Math.min(prev + 1, quotaMax));
    } catch (err) {
      setError(err.message || 'Failed to generate opposition intelligence');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-blue-600" />
            <span>AI Campaign Strategy & Content Hub</span>
          </h1>
          <p className="text-xs text-slate-500">Powered by server-side Gemini 3.6 LLM for election messaging</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <button
            onClick={() => { setActiveTool('speech'); setResult(null); }}
            className={`px-3 py-1.5 rounded-xl transition-all ${activeTool === 'speech' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Speech Generator
          </button>
          <button
            onClick={() => { setActiveTool('manifesto'); setResult(null); }}
            className={`px-3 py-1.5 rounded-xl transition-all ${activeTool === 'manifesto' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Manifesto Builder
          </button>
          <button
            onClick={() => { setActiveTool('opposition'); setResult(null); }}
            className={`px-3 py-1.5 rounded-xl transition-all ${activeTool === 'opposition' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Opposition Tracker
          </button>
          <button
            onClick={() => { setActiveTool('social'); setResult(null); }}
            className={`px-3 py-1.5 rounded-xl transition-all ${activeTool === 'social' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Social Posts
          </button>
          <button
            onClick={() => { setActiveTool('plan'); setResult(null); }}
            className={`px-3 py-1.5 rounded-xl transition-all ${activeTool === 'plan' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            4-Week Blueprint
          </button>
        </div>
      </div>

      {/* AI Quota Usage Tracking Alert (Requirement 4.8.5) */}
      <div className={`p-4 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        ((quotaUsed || 0) / (quotaMax || 1)) >= 0.8 ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-blue-50 border-blue-200 text-blue-900'
      }`}>
        <div className="flex items-center space-x-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-amber-600" />
          <div>
            <span className="font-bold">Monthly AI Generation Quota (Candidate Tier): </span>
            <span>{quotaUsed || 0} of {quotaMax || 30} requests used ({Math.round(((quotaUsed || 0) / (quotaMax || 1)) * 100)}%)</span>
            {((quotaUsed || 0) / (quotaMax || 1)) >= 0.8 && (
              <span className="block font-semibold text-amber-700 mt-0.5">⚠️ Quota notice: You have passed 80% usage limit for this billing period.</span>
            )}
          </div>
        </div>
        <div className="w-full sm:w-36 bg-slate-200 h-2.5 rounded-full overflow-hidden border border-slate-300">
          <div className={`h-full rounded-full ${
            ((quotaUsed || 0) / (quotaMax || 1)) >= 0.8 ? 'bg-amber-600' : 'bg-blue-600'
          }`} style={{ width: `${Math.min(100, Math.round(((quotaUsed || 0) / (quotaMax || 1)) * 100))}%` }} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Controls */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            {activeTool === 'speech' && 'Configure Speech Parameters'}
            {activeTool === 'manifesto' && 'Configure Manifesto Directives'}
            {activeTool === 'opposition' && 'Configure Opposition Intel'}
            {activeTool === 'social' && 'Configure Social Posts'}
            {activeTool === 'plan' && 'Configure Campaign Roadmap'}
          </h3>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
              {error}
            </div>
          )}

          {activeTool === 'speech' && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Constituency</label>
                <input type="text" value={constituency} onChange={(e) => setConstituency(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Speech Theme / Topic</label>
                <input type="text" value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Audience</label>
                <input type="text" value={audience} onChange={(e) => setAudience(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tone of Speech</label>
                <select value={tone} onChange={(e) => setTone(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg">
                  <option value="Inspirational & High Energy">Inspirational & High Energy</option>
                  <option value="Factual & Policy-Oriented">Factual & Policy-Oriented</option>
                  <option value="Emotional & Personal Appeal">Emotional & Personal Appeal</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Language</label>
                <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg">
                  <option value="Hinglish (Hindi + English)">Hinglish (Hindi + English)</option>
                  <option value="Hindi">Hindi (Pure Devanagari Script)</option>
                  <option value="English">English</option>
                </select>
              </div>
              <button
                onClick={handleGenerateSpeech}
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all disabled:opacity-50"
              >
                {loading ? 'Writing Speech...' : 'Generate AI Speech'}
              </button>
            </div>
          )}

          {activeTool === 'manifesto' && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Constituency</label>
                <input type="text" value={constituency} onChange={(e) => setConstituency(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Party / Banner</label>
                <input type="text" value={party} onChange={(e) => setParty(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
              </div>
              <button
                onClick={handleGenerateManifesto}
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all disabled:opacity-50"
              >
                {loading ? 'Building Charter...' : 'Generate 7-Point Manifesto'}
              </button>
            </div>
          )}

          {activeTool === 'opposition' && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Opponent Candidate Name</label>
                <input type="text" value={opponentName} onChange={(e) => setOpponentName(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Opposing Party</label>
                <input type="text" value={opponentParty} onChange={(e) => setOpponentParty(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Recent Claims / Speeches</label>
                <textarea rows={3} value={recentClaims} onChange={(e) => setRecentClaims(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
              </div>
              <button
                onClick={handleGenerateOpposition}
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all disabled:opacity-50"
              >
                {loading ? 'Analyzing Opposition...' : 'Analyze & Build Counter-Narrative'}
              </button>
            </div>
          )}

          {activeTool === 'social' && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Topic</label>
                <input type="text" value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Platform</label>
                <input type="text" value={platform} onChange={(e) => setPlatform(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
              </div>
              <button
                onClick={handleGenerateSocial}
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all disabled:opacity-50"
              >
                {loading ? 'Generating Content...' : 'Generate Social Posts & Media Prompts'}
              </button>
            </div>
          )}

          {activeTool === 'plan' && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Constituency</label>
                <input type="text" value={constituency} onChange={(e) => setConstituency(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
              </div>
              <button
                onClick={handleGeneratePlan}
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all disabled:opacity-50"
              >
                {loading ? 'Optimizing Plan...' : 'Generate 4-Week Victory Blueprint'}
              </button>
            </div>
          )}
        </div>

        {/* Output Display */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs min-h-[350px]">
          {!result && !loading && (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
              <Sparkles className="w-10 h-10 text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-600">Select parameters and click generate</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Generates political speeches, manifestos, opposition rebuttals, social content, and campaign tactical plans instantly using LLM APIs.
              </p>
            </div>
          )}

          {loading && (
            <div className="h-full flex flex-col items-center justify-center text-center p-8">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-xs font-bold text-slate-700">Synthesizing AI Electoral Assets...</p>
            </div>
          )}

          {result && activeTool === 'speech' && (
            <div className="space-y-4 text-xs">
              <div className="border-b border-slate-100 pb-3 flex justify-between items-start">
                <div>
                  <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[10px] font-bold">SPEECH DRAFT</span>
                  <h2 className="text-base font-bold text-slate-900 mt-1">{result.title}</h2>
                </div>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl italic text-slate-800">
                "{result.greeting}"
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900">
                <strong>Opening Hook:</strong> {result.openingHook}
              </div>
              <div className="space-y-2">
                <strong className="text-slate-700">Speech Paragraphs:</strong>
                {result.keyPoints?.map((p, idx) => (
                  <p key={idx} className="p-3 bg-slate-50 rounded-xl text-slate-700 leading-relaxed border border-slate-100">
                    {p}
                  </p>
                ))}
              </div>
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 font-semibold">
                <strong>Call To Action:</strong> {result.callToAction}
              </div>
              {result.suggestedSlogans && (
                <div>
                  <strong className="text-slate-700 block mb-1">Rally Slogans:</strong>
                  <div className="flex flex-wrap gap-1.5">
                    {result.suggestedSlogans.map((s, idx) => (
                      <span key={idx} className="px-2.5 py-1 bg-blue-100 text-blue-800 rounded-lg text-[11px] font-bold">
                        📣 {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {result && activeTool === 'manifesto' && (
            <div className="space-y-4 text-xs">
              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[10px] font-bold">MANIFESTO CHARTER</span>
              <h2 className="text-base font-bold text-slate-900">{result.title}</h2>
              <p className="p-3 bg-slate-50 rounded-xl text-slate-700 italic border border-slate-200">{result.visionStatement}</p>
              <div className="space-y-3">
                <h4 className="font-bold text-slate-900">Core Pillars:</h4>
                {result.pillars?.map((p, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold text-blue-600 uppercase">{p.category}</span>
                    <h5 className="font-bold text-slate-900">{p.headline}</h5>
                    <ul className="list-disc list-inside text-slate-600 space-y-0.5">
                      {p.commitments?.map((c, cidx) => (
                        <li key={cidx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result && activeTool === 'opposition' && (
            <div className="space-y-4 text-xs">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <span className="px-2 py-0.5 bg-rose-50 text-rose-700 rounded text-[10px] font-bold">OPPOSITION INTELLIGENCE REPORT</span>
                <span className="px-2.5 py-0.5 bg-rose-100 text-rose-800 font-bold rounded-full text-[10px]">
                  Vulnerability: {result.vulnerabilityRating}
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900">Analysis on {result.opponentName}</h2>

              <div className="space-y-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <strong className="text-slate-800 block mb-1">Key Electoral Weaknesses:</strong>
                  <ul className="list-disc list-inside text-slate-600 space-y-1">
                    {result.keyWeaknesses?.map((w, idx) => <li key={idx}>{w}</li>)}
                  </ul>
                </div>

                <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-rose-900">
                  <strong className="block mb-1">Recent Controversies & Flip-flops:</strong>
                  <ul className="list-disc list-inside text-rose-800 space-y-1">
                    {result.recentControversies?.map((c, idx) => <li key={idx}>{c}</li>)}
                  </ul>
                </div>

                <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 text-blue-900">
                  <strong className="block mb-1">Recommended Counter-Narratives:</strong>
                  <ul className="list-disc list-inside text-blue-800 space-y-1">
                    {result.counterNarratives?.map((cn, idx) => <li key={idx}>{cn}</li>)}
                  </ul>
                </div>

                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900">
                  <strong className="block mb-1">Rally & Media Rebuttals:</strong>
                  <ul className="list-disc list-inside text-emerald-800 space-y-1">
                    {result.rallyRebuttals?.map((rr, idx) => <li key={idx}>{rr}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {result && activeTool === 'social' && (
            <div className="space-y-4 text-xs">
              <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-[10px] font-bold">SOCIAL CONTENT</span>
              {result.posts?.map((post, idx) => (
                <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <span className="font-bold text-blue-600 block">{post.variantName}</span>
                  <p className="text-slate-800 whitespace-pre-wrap font-medium">{post.content}</p>
                  <div className="flex flex-wrap gap-1 text-[10px] text-blue-600 font-semibold">
                    {post.hashtags?.map((h, hidx) => <span key={hidx}>{h}</span>)}
                  </div>
                  {post.imagePrompt && (
                    <div className="p-2 bg-slate-100 rounded text-[11px] text-slate-600">
                      <strong>AI Image Prompt:</strong> {post.imagePrompt}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {result && activeTool === 'plan' && (
            <div className="space-y-4 text-xs">
              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[10px] font-bold">4-WEEK ROADMAP</span>
              <h2 className="text-base font-bold text-slate-900">{result.title}</h2>
              <div className="grid grid-cols-1 gap-3">
                {result.weeks?.map((week, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                    <h4 className="font-bold text-slate-900">Week {week.weekNumber}: {week.theme}</h4>
                    <p className="text-slate-600"><strong>Digital:</strong> {week.digitalActions?.join(', ')}</p>
                    <p className="text-slate-600"><strong>Ground:</strong> {week.groundActions?.join(', ')}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Sub-view: Constituency Intelligence                                         */
/* -------------------------------------------------------------------------- */
const ConstituencyIntelView = () => {
  return <ConstituencyIntelModule />;
};

/* -------------------------------------------------------------------------- */
/* Sub-view: Public Services Catalog                                           */
/* -------------------------------------------------------------------------- */
const PublicServicesView = () => {
  const [services] = useState(INITIAL_SERVICES);
  const [selectedService, setSelectedService] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
          <Briefcase className="w-5 h-5 text-blue-600" />
          <span>Platform Services Catalog & Deployment Solutions</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">Professional election strategy, digital AI suites & ground volunteer infrastructure</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {services.map((srv) => (
          <div key={srv.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex justify-between items-start">
                <span className="px-2.5 py-1 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-lg uppercase">
                  {srv.category}
                </span>
                <span className="font-extrabold text-slate-900 text-xs">{srv.priceInfo}</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 mt-2">{srv.title}</h3>
              <p className="text-xs text-slate-600 mt-1">{srv.description}</p>

              <div className="mt-4 space-y-1 text-xs">
                <strong className="text-slate-700 block mb-1">Included Modules:</strong>
                {srv.features.map((feat, idx) => (
                  <div key={idx} className="flex items-center space-x-2 text-slate-600">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => { setSelectedService(srv); setSubmitted(false); }}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all"
            >
              Inquire / Request Deployment
            </button>
          </div>
        ))}
      </div>

      {selectedService && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 relative">
            <h3 className="text-base font-bold text-slate-900">Inquire about {selectedService.title}</h3>

            {submitted ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 space-y-2">
                <p className="font-bold">Inquiry Submitted Successfully!</p>
                <p>An Admin strategist will call your team back within 2 hours.</p>
                <button
                  onClick={() => setSelectedService(null)}
                  className="mt-2 px-4 py-1.5 bg-emerald-700 text-white rounded-lg font-bold"
                >
                  Close
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }}
                className="space-y-3 text-xs"
              >
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Your Name</label>
                  <input type="text" required placeholder="Candidate / Manager Name" className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input type="tel" required placeholder="+91 98765 43210" className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Constituency & State</label>
                  <input type="text" required placeholder="Varanasi, Uttar Pradesh" className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg" />
                </div>
                <div className="flex justify-end space-x-2 pt-2">
                  <button type="button" onClick={() => setSelectedService(null)} className="px-3 py-2 bg-slate-100 text-slate-600 rounded-lg font-bold">
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold">
                    Submit Inquiry
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Sub-view: Volunteers & Booth Tasks                                          */
/* -------------------------------------------------------------------------- */
const VolunteersView = () => {
  return <VolunteerDirectory />;
};

/* -------------------------------------------------------------------------- */
/* Sub-view: Analytics & Reports                                              */
/* -------------------------------------------------------------------------- */
const AnalyticsView = () => (
  <div className="space-y-6">
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
      <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
        <BarChart3 className="w-5 h-5 text-blue-600" />
        <span>Campaign Analytics & Voter Telemetry</span>
      </h1>
      <p className="text-xs text-slate-500">Real-time data metrics, expenditure breakdown & sentiment tracking</p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <span className="text-slate-500 font-bold uppercase">Total Digital Impressions</span>
        <p className="text-2xl font-black text-slate-900 mt-1">185,000</p>
        <span className="text-emerald-600 font-semibold">+18.4% growth</span>
      </div>
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <span className="text-slate-500 font-bold uppercase">Door-to-Door Surveys</span>
        <p className="text-2xl font-black text-slate-900 mt-1">4,280</p>
        <span className="text-blue-600 font-semibold">12 Wards Covered</span>
      </div>
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <span className="text-slate-500 font-bold uppercase">Fund Utilization</span>
        <p className="text-2xl font-black text-slate-900 mt-1">64.2%</p>
        <span className="text-slate-500 font-semibold">₹15L Budget Allocated</span>
      </div>
    </div>
  </div>
);

/* -------------------------------------------------------------------------- */
/* Sub-view: Admin CRM & Leads                                                */
/* -------------------------------------------------------------------------- */
const CrmView = () => {
  const { allUsers, approveCandidate } = useAuth();
  const [leads] = useState(INITIAL_LEADS);

  const pendingCandidates = allUsers.filter((u) => u.status === 'pending_approval');

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
          <Building className="w-5 h-5 text-blue-600" />
          <span>Admin Operations & Candidate Approvals</span>
        </h1>
        <p className="text-xs text-slate-500">Manage campaign inquiries, CRM leads & new candidate registrations</p>
      </div>

      {pendingCandidates.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-amber-200 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-amber-900 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <span>Pending Candidate Registrations ({pendingCandidates.length})</span>
          </h3>

          <div className="space-y-2 text-xs">
            {pendingCandidates.map((cand) => (
              <div key={cand.id} className="p-3 bg-amber-50/50 border border-amber-100 rounded-xl flex justify-between items-center">
                <div>
                  <strong className="text-slate-900 text-sm block">{cand.name}</strong>
                  <span className="text-slate-600">{cand.email} | {cand.constituencyName} ({cand.state})</span>
                </div>
                <button
                  onClick={() => approveCandidate(cand.id)}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition-colors"
                >
                  Approve Profile
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Platform Inquiries & CRM Leads</h3>
        <div className="space-y-3 text-xs">
          {leads.map((ld) => (
            <div key={ld.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <div className="flex justify-between items-center">
                <strong className="text-slate-900 text-sm">{ld.name}</strong>
                <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-bold rounded text-[10px]">{ld.status}</span>
              </div>
              <p className="text-slate-600"><strong>Interest:</strong> {ld.serviceInterest}</p>
              <p className="text-slate-600"><strong>Message:</strong> {ld.message}</p>
              <p className="text-[10px] text-slate-400">Phone: {ld.phone} | Email: {ld.email}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Sub-view: Settings                                                         */
/* -------------------------------------------------------------------------- */
const SettingsView = () => {
  const { platformBranding, updatePlatformBranding, role } = useAuth();
  const [settingsTab, setSettingsTab] = useState(role === 'candidate' ? 'profile' : 'branding');
  
  // Branding state
  const [formBrand, setFormBrand] = useState(platformBranding?.brandName || 'AI Campaign OS');
  const [formTagline, setFormTagline] = useState(platformBranding?.tagline || 'Empowering Leader');
  const [formLogoIcon, setFormLogoIcon] = useState(platformBranding?.logoIcon || 'Vote');
  const [formLogoUrl, setFormLogoUrl] = useState(platformBranding?.logoUrl || '');

  // Hero Section state
  const [formHeroBadge, setFormHeroBadge] = useState(platformBranding?.heroBadge || '⚡ NEXT-GEN AI ELECTION CAMPAIGN ENGINE 2026');
  const [formHeroHeadline, setFormHeroHeadline] = useState(platformBranding?.heroHeadline || 'Win Elections with Data Intelligence & Real-Time AI Micro-Targeting');
  const [formHeroSubheadline, setFormHeroSubheadline] = useState(platformBranding?.heroSubheadline || 'Empower your constituency campaign with booth-level AI analytics, automated voter sentiment tracking, targeted outreach, speech generation, and smart volunteer coordination.');
  const [formHeroCtaText, setFormHeroCtaText] = useState(platformBranding?.heroCtaText || 'Launch Candidate Campaign');
  const [formHeroSecondaryCtaText, setFormHeroSecondaryCtaText] = useState(platformBranding?.heroSecondaryCtaText || 'System Login (Admin & Volunteer)');

  const [savedToast, setSavedToast] = useState(false);

  const handleSaveBranding = (e) => {
    e.preventDefault();
    updatePlatformBranding({
      brandName: formBrand,
      tagline: formTagline,
      logoIcon: formLogoIcon,
      logoUrl: formLogoUrl,
      heroBadge: formHeroBadge,
      heroHeadline: formHeroHeadline,
      heroSubheadline: formHeroSubheadline,
      heroCtaText: formHeroCtaText,
      heroSecondaryCtaText: formHeroSecondaryCtaText
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <SettingsIcon className="w-5 h-5 text-blue-600" />
            <span>Campaign & Platform Settings Hub</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Candidate profile details, security credentials, active sessions, and dynamic system branding
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs font-bold bg-slate-100 p-1.5 rounded-xl border border-slate-200">
          <button
            onClick={() => setSettingsTab('profile')}
            className={`px-3.5 py-1.5 rounded-lg transition-all ${
              settingsTab === 'profile' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Candidate Profile & Security
          </button>
          <button
            onClick={() => setSettingsTab('branding')}
            className={`px-3.5 py-1.5 rounded-lg transition-all ${
              settingsTab === 'branding' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Platform Branding & Infrastructure
          </button>
        </div>
      </div>

      {settingsTab === 'profile' ? (
        <CandidateProfileManager />
      ) : (
        <div className="space-y-6">
          {savedToast && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center space-x-2 animate-in fade-in duration-200">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>✨ Dynamic logo & Hero landing section updated successfully! All public views refreshed live.</span>
            </div>
          )}

      {/* Super Admin Dynamic Controls Form */}
      <form onSubmit={handleSaveBranding} className="space-y-6 text-xs">
        
        {/* SECTION 1: LOGO & BRANDING CONTROLS */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <span>Super Admin Dynamic Logo & Brand Controls</span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Customize platform logo text, tagline, icon & optional custom image logo displayed across headers, footers & landing pages.
              </p>
            </div>
            <span className="px-2.5 py-1 bg-purple-100 text-purple-800 text-[10px] font-black rounded-lg uppercase">
              {role === 'super_admin' ? 'Super Admin Access' : 'Active Settings'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Platform Brand Name *</label>
              <input
                type="text"
                required
                value={formBrand}
                onChange={(e) => setFormBrand(e.target.value)}
                placeholder="e.g. AI Election Campaign"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Dynamic Tagline *</label>
              <input
                type="text"
                required
                value={formTagline}
                onChange={(e) => setFormTagline(e.target.value)}
                placeholder="e.g. Empowering Democratic Elections"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Select Vector Logo Icon</label>
              <select
                value={formLogoIcon}
                onChange={(e) => setFormLogoIcon(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
              >
                <option value="Vote">🗳️ Vote Box (Default)</option>
                <option value="Sparkles">✨ Sparkles AI</option>
                <option value="Shield">🛡️ Shield Security</option>
                <option value="Award">🏆 Award Seal</option>
                <option value="Flag">🚩 Flag Emblem</option>
                <option value="Globe">🌐 Globe World</option>
                <option value="Zap">⚡ Zap Energy</option>
                <option value="Crown">👑 Crown Leader</option>
                <option value="Target">🎯 Target Precision</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Custom Image Logo URL (Optional)</label>
              <input
                type="url"
                value={formLogoUrl}
                onChange={(e) => setFormLogoUrl(e.target.value)}
                placeholder="https://example.com/logo.png"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Leave empty to use the selected vector logo icon.</span>
            </div>
          </div>

          {/* Live Logo Preview Box */}
          <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Live Logo Header Preview</span>
            <DynamicLogo
              logoIcon={formLogoIcon}
              logoUrl={formLogoUrl}
              brandName={formBrand}
              tagline={formTagline}
              size="lg"
              dark={true}
            />
          </div>
        </div>

        {/* SECTION 2: LANDING PAGE HERO SECTION CONTROLS */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <span>Super Admin Hero Section & Headline Controls</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Control the main hero section badge, AI-driven primary headline, subheadline description, and CTA button text on the public landing page.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Hero Eyebrow / Feature Badge *</label>
              <input
                type="text"
                required
                value={formHeroBadge}
                onChange={(e) => setFormHeroBadge(e.target.value)}
                placeholder="e.g. ⚡ NEXT-GEN AI ELECTION CAMPAIGN ENGINE 2026"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-blue-700 focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Primary Hero Headline (AI-Driven Campaign Focus) *</label>
              <textarea
                required
                rows={2}
                value={formHeroHeadline}
                onChange={(e) => setFormHeroHeadline(e.target.value)}
                placeholder="e.g. Win Elections with Data Intelligence & Real-Time AI Micro-Targeting"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-black text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Hero Subheadline & Value Proposition *</label>
              <textarea
                required
                rows={3}
                value={formHeroSubheadline}
                onChange={(e) => setFormHeroSubheadline(e.target.value)}
                placeholder="Describe campaign capabilities, voter analytics, AI content generation, etc."
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Primary Call to Action (CTA) Button Text *</label>
                <input
                  type="text"
                  required
                  value={formHeroCtaText}
                  onChange={(e) => setFormHeroCtaText(e.target.value)}
                  placeholder="e.g. Launch Candidate Campaign"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Secondary Button Text *</label>
                <input
                  type="text"
                  required
                  value={formHeroSecondaryCtaText}
                  onChange={(e) => setFormHeroSecondaryCtaText(e.target.value)}
                  placeholder="e.g. System Staff Login"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* Live Hero Section Card Preview */}
          <div className="p-6 bg-slate-950 rounded-2xl border border-slate-800 text-white space-y-4 text-center relative overflow-hidden">
            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block text-left">
              Live Landing Page Hero Preview
            </span>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{formHeroBadge}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white leading-tight max-w-xl mx-auto">
              {formHeroHeadline}
            </h2>
            <p className="text-xs text-slate-300 max-w-lg mx-auto font-medium">
              {formHeroSubheadline}
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <div className="px-4 py-2 bg-blue-600 text-white font-bold rounded-xl text-xs shadow-md">
                {formHeroCtaText} →
              </div>
              <div className="px-4 py-2 bg-slate-800 text-slate-200 font-bold rounded-xl text-xs border border-slate-700">
                {formHeroSecondaryCtaText}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-md transition-all flex items-center space-x-2 text-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>Save & Publish Dynamic Hero Settings</span>
            </button>
          </div>
        </div>
      </form>

      {/* System Infrastructure Details */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 text-xs">
        <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">System Infrastructure & AI Engines</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
            <div>
              <strong className="text-slate-900 block">Gemini 3.6 LLM Engine</strong>
              <span className="text-slate-500">Server-side proxy active via Express API</span>
            </div>
            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-md">Active / Ready</span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
            <div>
              <strong className="text-slate-900 block">Development Framework</strong>
              <span className="text-slate-500">React 19 + Tailwind CSS</span>
            </div>
            <span className="px-2.5 py-1 bg-blue-100 text-blue-800 font-bold rounded-md">Vite + React</span>
          </div>
        </div>
      </div>
      </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Main Application Layout Wrapper                                            */
/* -------------------------------------------------------------------------- */
function MainApp() {
  const { switchRole, role } = useAuth();
  const { activeView, setActiveView, isTransitioning } = useNavigationState('public-landing', role);
  const [candidateDashboardTabRequest, setCandidateDashboardTabRequest] = useState(null);

  const handleStartCampaign = () => {
    switchRole('candidate');
    setActiveView('dashboard');
  };

  const handleOpenMyCampaignTeam = () => {
    if ((role || '').toLowerCase() === 'candidate') {
      setCandidateDashboardTabRequest({ tab: 'team', fromCampaignAdmin: true, nonce: Date.now() });
      setActiveView('dashboard');
    } else {
      setActiveView('candidate-management');
    }
  };

  const renderCurrentView = () => {
    switch (activeView) {
      case 'public-landing':
        return (
          <PublicLandingPage
            onStartCampaign={handleStartCampaign}
            onRequestDemo={() => setActiveView('dashboard')}
          />
        );
      case 'privacy-policy':
        return <PublicPolicyPage slug="privacy-policy" onNavigateHome={() => setActiveView('public-landing')} />;
      case 'cookies-policy':
        return <PublicPolicyPage slug="cookies-policy" onNavigateHome={() => setActiveView('public-landing')} />;
      case 'terms-and-conditions':
        return <PublicPolicyPage slug="terms-and-conditions" onNavigateHome={() => setActiveView('public-landing')} />;
      case 'dashboard':
        if (role === 'volunteer') {
          return <VolunteerDashboardRoot initialTab="overview" onTabRouteChange={(viewId) => setActiveView(viewId)} />;
        }
        if (role === 'super_admin' || role === 'admin' || role === 'superadmin') {
          return <LiveCommandCenter setActiveView={setActiveView} />;
        }
        if (role === 'candidate') {
          return (
            <CandidateDashboard
              setActiveView={setActiveView}
              requestedTab={candidateDashboardTabRequest}
              onClearRequestedTab={() => setCandidateDashboardTabRequest(null)}
            />
          );
        }
        return <LiveCommandCenter setActiveView={setActiveView} />;
      case 'campaign-kpis':
      case 'kpis':
      case 'central-kpi-dashboard':
      case 'central-dashboard':
        return <CentralDashboard onNavigateTab={(view) => setActiveView(view)} />;
      case 'volunteer-dashboard':
      case 'volunteer_dashboard':
        return <VolunteerDashboardRoot initialTab="overview" onTabRouteChange={(viewId) => setActiveView(viewId)} />;
      case 'volunteer-tasks':
        return ((role || '').toLowerCase() === 'volunteer') ? <VolunteerDashboardRoot initialTab="tasks" onTabRouteChange={(viewId) => setActiveView(viewId)} /> : <CampaignTaskManagementModule />;
      case 'volunteer-surveys':
      case 'surveys':
        return ((role || '').toLowerCase() === 'volunteer') ? <VolunteerDashboardRoot initialTab="surveys" onTabRouteChange={(viewId) => setActiveView(viewId)} /> : <CandidateDashboard setActiveView={setActiveView} />;
      case 'volunteer-events':
      case 'events':
        return ((role || '').toLowerCase() === 'volunteer') ? <VolunteerDashboardRoot initialTab="events" onTabRouteChange={(viewId) => setActiveView(viewId)} /> : <CandidateDashboard setActiveView={setActiveView} />;
      case 'volunteer-booth':
      case 'my-booth':
      case 'booth':
        return ((role || '').toLowerCase() === 'volunteer') ? (
          <VolunteerDashboardRoot initialTab="booth" onTabRouteChange={(viewId) => setActiveView(viewId)} />
        ) : (
          <PermissionGuard module="constituency_intel" allowedRoles={['super_admin', 'admin', 'candidate', 'campaign_manager']}>
            <ConstituencyIntelView />
          </PermissionGuard>
        );
      case 'volunteer-activity':
      case 'field-activity':
        return ((role || '').toLowerCase() === 'volunteer') ? <VolunteerDashboardRoot initialTab="activity" onTabRouteChange={(viewId) => setActiveView(viewId)} /> : <FieldTelemetryDashboard />;
      case 'volunteer-reports':
      case 'reports':
        return ((role || '').toLowerCase() === 'volunteer') ? <VolunteerDashboardRoot initialTab="reports" onTabRouteChange={(viewId) => setActiveView(viewId)} /> : <AnalyticsView />;
      case 'volunteer-profile':
      case 'profile':
        return ((role || '').toLowerCase() === 'volunteer') ? <VolunteerDashboardRoot initialTab="profile" onTabRouteChange={(viewId) => setActiveView(viewId)} /> : <SettingsView />;
      case 'campaign-admin':
      case 'campaign_admin':
      case 'campaign-admin-dashboard':
        return (
          <PermissionGuard module="campaign_admin_dashboard" allowedRoles={['super_admin', 'admin', 'candidate']}>
            <CampaignAdminRoot
              onNavigateGlobal={(view) => setActiveView(view)}
              onOpenMyCampaignTeam={handleOpenMyCampaignTeam}
            />
          </PermissionGuard>
        );
      case 'electoral-data-hub':
      case 'electoral_data_hub':
      case 'national-electoral-hub':
      case 'electoral-hub':
        return (
          <PermissionGuard module="electoral_data_hub" allowedRoles={['super_admin']}>
            <ElectoralDataHub />
          </PermissionGuard>
        );
      case 'party-lifecycle':
      case 'party_lifecycle':
      case 'candidate-lifecycle':
      case 'nominations':
        return (
          <PermissionGuard module="party_lifecycle" allowedRoles={['super_admin', 'admin']}>
            <PartyLifecycleBoard onNavigateToModule={(view) => setActiveView(view)} />
          </PermissionGuard>
        );
      case 'candidate-management':
      case 'candidate_management':
      case 'candidates':
      case 'candidate-directory':
      case 'candidate-roster':
        return (
          <PermissionGuard module="party_lifecycle" allowedRoles={['super_admin', 'admin', 'candidate']}>
            <CandidateManagementView onNavigateToModule={(view) => setActiveView(view)} />
          </PermissionGuard>
        );
      case 'candidate-public-profile':
      case 'candidate-public':
        return (
          <div className="p-4 sm:p-6 lg:p-8">
            <div className="max-w-4xl mx-auto mb-4 flex items-center justify-between">
              <button
                onClick={() => setActiveView(role === 'candidate' ? 'dashboard' : 'live-command')}
                className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <span>← Back to Dashboard</span>
              </button>
            </div>
            <CandidatePublicProfile isPreview={false} />
          </div>
        );
      case 'electoral-import':
      case 'electoral_import':
      case 'roll-ingestion':
        return (
          <PermissionGuard module="universal_data_importer" action="write" allowedRoles={['super_admin']}>
            <ElectoralImportCenter />
          </PermissionGuard>
        );
      case 'campaign-manager':
      case 'campaign_manager':
      case 'campaign-manager-hub':
      case 'campaign-manager-os':
        return <CampaignManagerHub />;
      case 'gps-tracking':
      case 'volunteer-gps':
      case 'field-tracking':
      case 'live-gps':
        return (
          <VolunteerGpsTrackingModule
            onNavigateToTasks={(wardId) => setActiveView('volunteer-tasks')}
            onNavigateToVoters={(wardId) => setActiveView('voters')}
          />
        );
      case 'electoral-heatmap':
      case 'heatmap':
      case 'district-heatmap':
        return <ElectoralDistrictHeatmap />;
      case 'financial-dashboard':
      case 'campaign-finance':
      case 'budget-finance':
      case 'campaign-budget':
        return <CampaignFinancialDashboard />;
      case 'field-telemetry':
      case 'telemetry':
      case 'field-map':
        return (
          <FieldTelemetryDashboard
            onNavigateToTasks={(wardId) => setActiveView('volunteer-tasks')}
            onNavigateToVoters={(wardId) => setActiveView('voters')}
          />
        );
      case 'booth-canvassing':
      case 'booth_canvassing':
      case 'booth-forecast':
      case 'canvassing-run-sheets':
        return <BoothCanvassingIntelligence />;
      case 'voters':
      case 'voter-database':
        return <VotersManagementModule />;
      case 'campaign-roadmap':
      case 'roadmap':
      case 'elections':
      case 'elections-master':
      case 'election-dashboard':
      case 'elections-directory':
      case 'polling-phases':
      case 'phase-timeline':
      case 'election-calendar':
      case 'statutory-calendar':
        return <CampaignRoadmapTimeline activeViewId={activeView} />;
      case 'campaign-planner':
        return <AiCampaignPlanner />;
      case 'fundraising':
        return <FundraisingTracker />;
      case 'readiness':
        return <ReadinessEngine />;
      case 'ai-hub':
        return <AiToolsHub />;
      case 'constituencies':
      case 'constituency-intel':
      case 'booth-map-intel':
      case 'booth-mapping':
      case 'booth-intel':
      case 'booths':
        return (
          <PermissionGuard module="constituency_intel" allowedRoles={['super_admin', 'admin', 'candidate', 'campaign_manager']}>
            <ConstituencyIntelView />
          </PermissionGuard>
        );
      case 'system-settings':
        return <SystemSettings />;
      case 'public-citizen-booth-finder':
      case 'polling-booth-locator':
      case 'citizen-booth-search':
      case 'citizen-booth-locator':
      case 'booth-locator':
        return <PublicCitizenBoothFinder />;
      case 'public-services':
        return <PublicServicesView />;
      case 'volunteers':
        return <VolunteerDirectory />;
      case 'volunteer-roster':
      case 'roster':
      case 'volunteer-roster-table':
        return <VolunteerDirectory defaultTab="roster" />;
      case 'volunteer-roles':
      case 'volunteer-charter':
      case 'volunteer-permissions':
        return <VolunteerDirectory defaultTab="roles" />;
      case 'task-assignment':
      case 'campaign-actions':
        return <CampaignTaskManagementModule />;
      case 'analytics':
        return <AnalyticsView />;
      case 'cms':
      case 'public-pages-cms':
      case 'cms-blogs':
      case 'cms-policies':
      case 'cms-faqs':
        return <PublicPagesCMS onOpenPublicTab={(tabKey) => { setActiveView('public-landing'); }} />;
      case 'citizen-grievances':
      case 'citizen_grievances':
      case 'grievance-management':
      case 'grievances':
      case 'ward-grievances':
        return <GrievanceManagement onOpenPublicPortal={() => setActiveView('public-landing')} />;
      case 'contact-messages':
      case 'contact_messages':
      case 'contact-inquiries':
      case 'messages':
        return <ContactMessagesManagement onOpenPublicContact={() => setActiveView('public-landing')} />;
      case 'subscribers':
      case 'newsletter-subscribers':
      case 'newsletter':
        return <SubscribersManagement onOpenPublicNewsletter={() => setActiveView('public-landing')} />;
      case 'crm':
        return <AdminPanel setActiveView={setActiveView} />;
      case 'user-management':
      case 'users':
      case 'admin-management':
        return <UserManagement />;
      case 'user-manual':
      case 'manual':
      case 'guide':
      case 'documentation':
        return <InteractiveUserManual currentView={activeView} onNavigateToModule={(view) => setActiveView(view)} />;
      case 'settings':
        return <SettingsView />;
      default:
        if (role === 'volunteer') {
          return <VolunteerDashboardRoot initialTab="overview" />;
        }
        if (role === 'super_admin' || role === 'admin' || role === 'superadmin') {
          return <LiveCommandCenter setActiveView={setActiveView} />;
        }
        if (role === 'candidate') {
          return <CandidateDashboard setActiveView={setActiveView} />;
        }
        return <LiveCommandCenter setActiveView={setActiveView} />;
    }
  };

  return (
    <AuthContainer activeView={activeView} setActiveView={setActiveView}>
      <ErrorBoundary key={activeView}>
        <div className={`transition-all duration-200 ease-in-out ${isTransitioning ? 'opacity-30 scale-[0.995] pointer-events-none' : 'opacity-100 scale-100'}`}>
          {renderCurrentView()}
        </div>
      </ErrorBoundary>
      <GlobalSearchModal onNavigateGlobal={setActiveView} />
    </AuthContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <ToastProvider>
          <SearchProvider>
            <MainApp />
            <ToastContainer />
            <BackToTop />
          </SearchProvider>
        </ToastProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
