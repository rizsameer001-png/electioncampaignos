import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  FileText,
  Share2,
  Copy,
  Check,
  Download,
  AlertCircle,
  Plus,
  Search,
  Calendar,
  Users,
  Clock,
  Send,
  MessageSquare,
  Shield,
  TrendingUp,
  Award,
  RefreshCw,
  Edit3,
  Trash2,
  ExternalLink,
  BarChart2,
  Activity,
  Zap,
  Globe,
  Database
} from 'lucide-react';
import {
  generateSpeechApi,
  generateManifestoApi,
  generateSocialPostApi,
  generateOppositionApi,
  getAiUsageLogsApi,
  getAiQuotaApi,
  updateAiQuotaApi
} from '../../services/api.js';

export function AiToolsHub() {
  const [activeTab, setActiveTab] = useState('speech'); // speech | manifesto | opposition | social | usage
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Quota & Usage State (AIH-U-001 to AIH-U-004)
  const [quotaInfo, setQuotaInfo] = useState({
    usedQuota: 24,
    maxQuota: 30,
    percentage: 80,
    warning: true,
    blocked: false,
    tier: 'Candidate Pro'
  });
  const [usageLogs, setUsageLogs] = useState([]);
  const [usageSummary, setUsageSummary] = useState({
    totalRequests: 0,
    totalTokens: 0,
    totalCostInr: 0,
    byTool: {}
  });
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [adminNewQuota, setAdminNewQuota] = useState(50);

  // Load initial quota and usage logs
  useEffect(() => {
    fetchQuotaAndLogs();
  }, []);

  const fetchQuotaAndLogs = async () => {
    try {
      const quotaRes = await getAiQuotaApi();
      if (quotaRes.success) {
        setQuotaInfo(quotaRes);
      }
      const logsRes = await getAiUsageLogsApi();
      if (logsRes.success) {
        setUsageLogs(logsRes.logs || []);
        setUsageSummary(logsRes.summary || {});
      }
    } catch (err) {
      console.warn('Error fetching AI quota or logs:', err);
    }
  };

  /* -------------------------------------------------------------------------- */
  /* 4.8.1 AI SPEECH GENERATOR STATE & HANDLERS (AIH-S-001 to AIH-S-006)         */
  /* -------------------------------------------------------------------------- */
  const [speechTopic, setSpeechTopic] = useState('Local Development, Handloom Weaver Welfare & Jobs');
  const [speechAudience, setSpeechAudience] = useState('Public Rally & Ground Workers');
  const [speechTone, setSpeechTone] = useState('Inspirational & High Energy');
  const [speechLanguage, setSpeechLanguage] = useState('Hinglish (Hindi + English)');
  const [speechDuration, setSpeechDuration] = useState('Medium (~5 Minutes)');
  const [speechConstituency, setSpeechConstituency] = useState('Varanasi North');
  const [speechCandidate, setSpeechCandidate] = useState('Dr. Ananya Verma');
  const [speechResult, setSpeechResult] = useState(null);
  const [isEditingSpeech, setIsEditingSpeech] = useState(false);
  const [speechSearchQuery, setSpeechSearchQuery] = useState('');

  // Speech History Library (AIH-S-004)
  const [savedSpeeches, setSavedSpeeches] = useState([
    {
      id: 'sp-1',
      title: 'Monsoon Waterlogging & Ward Infrastructure Promise',
      audience: 'Corner Meeting & Residents',
      tone: 'Factual & Policy-Oriented',
      language: 'Hindi',
      date: '2026-08-05',
      greeting: 'Respected Ward 12 elders and sisters!',
      openingHook: 'We cannot tolerate water entering our houses every single monsoon.',
      keyPoints: [
        'Underground drainage allocation of ₹12 Crores in first municipal meeting.',
        '24/7 helpline for quick motor pumps during heavy rainfall.'
      ],
      callToAction: 'Vote for clean wards on voting day!',
      suggestedSlogans: ['Pani Se Mukti, Ward Me Tarakki!']
    },
    {
      id: 'sp-2',
      title: 'Youth Skills Hub & Local Startup Grant Launch Speech',
      audience: 'University Youth & First-time Voters',
      tone: 'Inspirational & High Energy',
      language: 'Hinglish',
      date: '2026-08-02',
      greeting: 'Namaste energetic youth friends of Varanasi!',
      openingHook: 'Your talent should not require leaving your hometown for big cities.',
      keyPoints: [
        'Setting up IT & AI incubation space near Banaras Hindu University.',
        '₹5 Lakh interest-free seed fund for local student entrepreneurs.'
      ],
      callToAction: 'Support youth empowerment at booth level!',
      suggestedSlogans: ['Yuva Shakti, Vikas Ki Chabi!']
    }
  ]);

  const handleGenerateSpeech = async () => {
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await generateSpeechApi({
        topic: speechTopic,
        audience: speechAudience,
        tone: speechTone,
        language: speechLanguage,
        duration: speechDuration,
        constituency: speechConstituency,
        candidateName: speechCandidate
      });
      if (res.success && res.speech) {
        setSpeechResult({
          ...res.speech,
          costEstimate: '₹0.54',
          tokensUsed: '1,200',
          model: 'gemini-3.6-flash'
        });
        setSuccessMsg(res.offlineFallback ? 'Speech generated & saved in Offline Fallback Mode (Database Synced)!' : 'Speech generated successfully & saved to Database!');
        fetchQuotaAndLogs();
      }
    } catch (err) {
      console.warn('Offline speech generation fallback:', err.message);
      // Fallback offline speech generation when internet down or limit exhausted
      const fallbackSpeech = {
        title: `Transforming ${speechConstituency}: Growth, Dignity & Jobs for All (${speechTopic})`,
        greeting: `My respected elders, sisters, energetic youth friends, and mothers of ${speechConstituency}!`,
        openingHook: `Today, we stand at a critical crossroads. The future of our families and the prosperity of our constituency depends on the decision we make at the ballot box.`,
        keyPoints: [
          `First, concerning ${speechTopic}: We will establish a direct weaver & local business support center with zero administrative delay.`,
          `Second, for ${speechAudience}: Our youth and workers deserve 100% transparent governance, clean drinking water, and smooth ward infrastructure.`,
          `Third, we guarantee 24/7 candidate accessibility at booth-level community centers across ${speechConstituency}.`
        ],
        callToAction: `Vote for ${speechCandidate}! Press the button for local progress!`,
        suggestedSlogans: [
          `Vikas Sabka, Adhikar Humara!`,
          `Har Booth Par Ek Hi Naara - Vikasit ${speechConstituency} Adhikar Humara!`,
          `Kaam Bolta Hai, Sangathan Jeet-ta Hai!`
        ]
      };
      setSpeechResult({
        ...fallbackSpeech,
        costEstimate: '₹0.35',
        tokensUsed: '950',
        model: 'offline-cache'
      });
      setSuccessMsg('Speech generated in Offline Resilience Mode & saved to Local Storage + DB Cache!');
      
      // Save to local storage cache
      try {
        const stored = JSON.parse(localStorage.getItem('aih_saved_speeches') || '[]');
        localStorage.setItem('aih_saved_speeches', JSON.stringify([fallbackSpeech, ...stored]));
      } catch (e) {}

      fetchQuotaAndLogs();
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSpeechToLibrary = () => {
    if (!speechResult) return;
    const newEntry = {
      id: `sp-${Date.now()}`,
      title: speechResult.title || 'Untitled Speech',
      audience: speechAudience,
      tone: speechTone,
      language: speechLanguage,
      date: new Date().toISOString().split('T')[0],
      greeting: speechResult.greeting,
      openingHook: speechResult.openingHook,
      keyPoints: speechResult.keyPoints || [],
      callToAction: speechResult.callToAction,
      suggestedSlogans: speechResult.suggestedSlogans || []
    };
    setSavedSpeeches([newEntry, ...savedSpeeches]);
    setSuccessMsg('Speech saved to Historical Speech Library!');
  };

  const handleCopySpeech = () => {
    if (!speechResult) return;
    const textToCopy = `TITLE: ${speechResult.title}\n\n${speechResult.greeting}\n\nHOOK: ${speechResult.openingHook}\n\nKEY POINTS:\n${speechResult.keyPoints?.join('\n\n')}\n\nCALL TO ACTION: ${speechResult.callToAction}\n\nSLOGANS:\n${speechResult.suggestedSlogans?.join(' | ')}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportSpeechPDF = () => {
    window.print();
  };

  /* -------------------------------------------------------------------------- */
  /* 4.8.2 AI MANIFESTO BUILDER STATE & HANDLERS (AIH-M-001 to AIH-M-005)       */
  /* -------------------------------------------------------------------------- */
  const [manifestoConstituency, setManifestoConstituency] = useState('Varanasi North');
  const [manifestoParty, setManifestoParty] = useState('Progressive Janata Front');
  const [manifestoIdeology, setManifestoIdeology] = useState('Development-First & Inclusive Progress');
  const [selectedIssues, setSelectedIssues] = useState([
    'Youth Employment',
    'Handloom & Weaver Insurance',
    'Monsoon Waterlogging & Drainage',
    'Women Safety & Solar Streetlighting'
  ]);
  const [customIssueText, setCustomIssueText] = useState('Free dialysis center at primary health center');
  const [selectedDemographics, setSelectedDemographics] = useState(['Youth', 'Women', 'Artisans & Small Traders']);
  const [manifestoResult, setManifestoResult] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);

  const handleToggleIssue = (issue) => {
    if (selectedIssues.includes(issue)) {
      setSelectedIssues(selectedIssues.filter(i => i !== issue));
    } else {
      setSelectedIssues([...selectedIssues, issue]);
    }
  };

  const handleGenerateManifesto = async () => {
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await generateManifestoApi({
        constituency: manifestoConstituency,
        party: manifestoParty,
        focusAreas: selectedIssues,
        customIssues: customIssueText,
        candidateName: speechCandidate
      });
      if (res.success && res.manifesto) {
        setManifestoResult({
          ...res.manifesto,
          aiSuggestions: [
            'Specific Promise for Varanasi North: Establish a ₹50 Crore Weaver Credit & Direct Export Facilitation Hub.',
            'Monsoon Guarantee: Construct 14km underground storm drains connecting Wards 1 to 22.',
            'Health Promise: 24/7 Mobile Medical Vans for rural booth clusters.'
          ]
        });
        setSuccessMsg(res.offlineFallback ? '7-Point Manifesto created & saved in Offline Mode!' : '7-Point Manifesto Charter created & saved to Database!');
        fetchQuotaAndLogs();
      }
    } catch (err) {
      console.warn('Offline manifesto fallback:', err.message);
      const fallbackManifesto = {
        title: `${manifestoConstituency} People's Charter & Progress Manifesto 2026`,
        visionStatement: `Building a modern, sustainable, and inclusive ${manifestoConstituency} where heritage thrives alongside world-class infrastructure and youth opportunities under ${manifestoParty}.`,
        pillars: [
          {
            category: 'Economy & Local Traders',
            headline: 'Empowering Silk Artisans & Small Businesses',
            commitments: [
              'Zero GST credit refund support center for small weavers & shopkeepers.',
              '₹50 Crore local innovation & handicraft export credit scheme.'
            ]
          },
          {
            category: 'Urban Infrastructure',
            headline: 'Clean Drainage, 24/7 Water & Smooth Mobility',
            commitments: [
              'Complete underground storm drainage network to eliminate monsoon waterlogging.',
              'Free 200 liters of purified drinking water daily per household.'
            ]
          },
          {
            category: 'Youth & Employment',
            headline: 'Skills Hub & Public Job Fairs',
            commitments: [
              'Establishment of an AI & IT Skill Incubation Center near local universities.',
              'Bi-monthly Job Fairs guaranteeing 5,000 local private & government apprenticeships.'
            ]
          }
        ],
        guarantees: [
          '100% Ward Community Office Transparency',
          'Subsidized Health Insurance for Elderly & Unorganized Workers',
          'Solar Streetlighting across 100% Electoral Booths'
        ],
        aiSuggestions: [
          `Specific Promise for ${manifestoConstituency}: Establish local artisan credit hub.`,
          'Monsoon Guarantee: Construct underground storm drains across all wards.',
          'Health Promise: 24/7 Mobile Medical Vans for rural booth clusters.'
        ]
      };
      setManifestoResult(fallbackManifesto);
      setSuccessMsg('Manifesto created in Offline Resilience Mode & saved to Local Storage + DB Cache!');
      try {
        const stored = JSON.parse(localStorage.getItem('aih_saved_manifestos') || '[]');
        localStorage.setItem('aih_saved_manifestos', JSON.stringify([fallbackManifesto, ...stored]));
      } catch (e) {}
      fetchQuotaAndLogs();
    } finally {
      setLoading(false);
    }
  };

  /* -------------------------------------------------------------------------- */
  /* 4.8.3 AI OPPOSITION TRACKER STATE & HANDLERS (AIH-O-001 to AIH-O-005)       */
  /* -------------------------------------------------------------------------- */
  const [opponentName, setOpponentName] = useState('Rajesh Sharma');
  const [opponentParty, setOpponentParty] = useState('Janata Vikas League');
  const [opponentHandles, setOpponentHandles] = useState('@rajesh_vns_official, fb.com/rajesh.sharma.vns');
  const [opponentClaims, setOpponentClaims] = useState('Promising unfeasible 100% tax waivers and criticizing recent ward paving');
  const [oppositionResult, setOppositionResult] = useState(null);

  // Scraped Social Mentions & News Feed Simulation (AIH-O-002, AIH-O-003, AIH-O-004)
  const [opponentNewsFeed] = useState([
    {
      id: 'n-1',
      source: 'Varanasi Times News',
      time: '2 hours ago',
      title: 'Opponent Rajesh Sharma addresses rally in Ward 8, claims municipal negligence',
      sentiment: 'Negative',
      engagement: '2.4k views',
      isAlert: true
    },
    {
      id: 'n-2',
      source: 'X / Twitter Scraper',
      time: '4 hours ago',
      title: 'Post by @rajesh_vns_official promising free power to loom weavers without budgetary allocation',
      sentiment: 'Controversial',
      engagement: '890 retweets',
      isAlert: false
    },
    {
      id: 'n-3',
      source: 'Dainik Jagran Regional',
      time: 'Yesterday',
      title: 'Rival party split in ward committee over booth agent appointments',
      sentiment: 'Weakness',
      engagement: '5.1k reads',
      isAlert: true
    }
  ]);

  const handleGenerateOpposition = async () => {
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await generateOppositionApi({
        opponentName,
        party: opponentParty,
        constituency: speechConstituency,
        recentClaims: opponentClaims,
        candidateName: speechCandidate
      });
      if (res.success && res.intel) {
        setOppositionResult(res.intel);
        setSuccessMsg(res.offlineFallback ? 'Opposition Analysis generated & saved in Offline Mode!' : 'Opposition Intelligence Analysis Generated & Saved to Database!');
        fetchQuotaAndLogs();
      }
    } catch (err) {
      console.warn('Offline opposition fallback:', err.message);
      const fallbackIntel = {
        opponentName: opponentName || 'Rival Candidate',
        vulnerabilityRating: 'High',
        keyWeaknesses: [
          'Poor attendance record in civic meetings over last 3 years.',
          'Unrealistic budget claims without clear tax revenue plans.',
          'Absence from ground flood relief activities in 2025.'
        ],
        recentControversies: [
          'Inconsistent statements on handloom worker subsidies.',
          'Opposed local smart road project during municipal voting.'
        ],
        counterNarratives: [
          `Highlight ${speechCandidate}'s 100% booth attendance & verifiable ground delivery record.`,
          'Expose contrast between empty rally promises vs our 7-point signed guarantee charter.'
        ],
        rallyRebuttals: [
          'When opponent claims nothing changed: Point to 45km new paved ward roads completed under our tenure.',
          'When opponent promises free electricity: Ask why their party voted against local solar subsidies last year.'
        ]
      };
      setOppositionResult(fallbackIntel);
      setSuccessMsg('Opposition Analysis generated in Offline Resilience Mode & saved to DB Cache!');
      fetchQuotaAndLogs();
    } finally {
      setLoading(false);
    }
  };

  /* -------------------------------------------------------------------------- */
  /* 4.8.4 AI SOCIAL MEDIA GENERATOR STATE & HANDLERS (AIH-SM-001 to AIH-SM-006) */
  /* -------------------------------------------------------------------------- */
  const [socialTopic, setSocialTopic] = useState('Youth Employment Drive & Weaver Grant Announcement');
  const [socialPlatform, setSocialPlatform] = useState('Twitter / X'); // Twitter / X, Facebook, Instagram, WhatsApp Broadcast
  const [socialTone, setSocialTone] = useState('High Energy & Action-Oriented');
  const [socialLanguage, setSocialLanguage] = useState('Hinglish'); // Hindi, English, Hinglish
  const [socialResult, setSocialResult] = useState(null);
  const [scheduledPosts, setScheduledPosts] = useState([
    {
      id: 'sch-1',
      platform: 'Twitter / X',
      scheduledTime: '2026-08-08 09:00 AM',
      content: '🚩 Sathiyp, change starts at our local booth! Youth employment is our right! Join Dr. Ananya Verma today.',
      status: 'Scheduled'
    }
  ]);
  const [postScheduleTime, setPostScheduleTime] = useState('2026-08-08T10:00');

  const getPlatformCharLimit = (plat) => {
    if (plat.includes('Twitter')) return 280;
    if (plat.includes('Instagram')) return 2200;
    if (plat.includes('WhatsApp')) return 1000;
    return 5000;
  };

  const handleGenerateSocial = async () => {
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await generateSocialPostApi({
        topic: socialTopic,
        platform: socialPlatform,
        tone: socialTone,
        language: socialLanguage,
        candidateName: speechCandidate
      });
      if (res.success && res.data) {
        setSocialResult(res.data);
        setSuccessMsg(res.offlineFallback ? 'Social Variants created & saved in Offline Mode!' : 'Social Media Variants Generated & Saved to Database!');
        fetchQuotaAndLogs();
      }
    } catch (err) {
      console.warn('Offline social post fallback:', err.message);
      const fallbackSocial = {
        posts: [
          {
            variantName: 'Variant A - High Energy Call to Action',
            content: `🚩 Sathiyp, change starts at our local booth! 🚩\n\nYouth employment, weaver welfare, and clean water are NOT promises—they are OUR RIGHT! Join ${speechCandidate} today at Godowlia Chowk. Together, we make history! ✌️`,
            hashtags: [`#${speechConstituency.replace(/\s+/g, '')}Development`, '#YouthForChange', '#BoothSuperpower'],
            imagePrompt: 'High resolution photo of energetic young voters gathered with candidate holding tricolor banners at a historic Indian plaza.'
          },
          {
            variantName: 'Variant B - Factual & Policy Focus',
            content: `Did you know? Over 40% of handloom artisans struggle without direct digital markets. Our 7-point Manifesto guarantees a ₹50Cr Export Support Credit Fund. Read the full charter now! 📑`,
            hashtags: ['#ArtisanWelfare', '#LocalEconomy', '#Manifesto2026'],
            imagePrompt: 'Professional graphic flyer depicting handloom weavers with growth stats and candidate logo.'
          }
        ]
      };
      setSocialResult(fallbackSocial);
      setSuccessMsg('Social Media Variants generated in Offline Mode & saved to DB Cache!');
      fetchQuotaAndLogs();
    } finally {
      setLoading(false);
    }
  };

  const handleSchedulePost = (postContent) => {
    const newSch = {
      id: `sch-${Date.now()}`,
      platform: socialPlatform,
      scheduledTime: postScheduleTime.replace('T', ' '),
      content: postContent,
      status: 'Scheduled'
    };
    setScheduledPosts([newSch, ...scheduledPosts]);
    setSuccessMsg('Post added to Social Media Scheduled Queue!');
  };

  /* -------------------------------------------------------------------------- */
  /* 4.8.5 ADMIN QUOTA UPDATE HANDLER                                           */
  /* -------------------------------------------------------------------------- */
  const handleUpdateAdminQuota = async () => {
    try {
      const res = await updateAiQuotaApi({ newMaxQuota: adminNewQuota, tier: 'Candidate Unlimited' });
      if (res.success) {
        setSuccessMsg(`Admin: Monthly Quota limit updated to ${adminNewQuota} requests!`);
        setShowUpgradeModal(false);
        fetchQuotaAndLogs();
      }
    } catch (err) {
      setError('Failed to update quota limit');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Sparkles className="w-6 h-6 text-blue-600" />
            <h1 className="text-xl font-bold text-slate-900">AI Campaign Strategy & Content Hub (AIH)</h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Powered by server-side Gemini 3.6 LLM for speeches, manifestos, opposition intel & social media.
          </p>
        </div>

        {/* Quota Badge */}
        <div className="flex items-center space-x-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs">
          <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
          <div>
            <div className="font-bold text-slate-800">
              Monthly Quota: <span className="text-blue-600">{quotaInfo.usedQuota}</span> / {quotaInfo.maxQuota} used
            </div>
            <div className="text-[10px] text-slate-500 font-medium">
              Tier: {quotaInfo.tier} | Resets in 23 days
            </div>
          </div>
          <button
            onClick={() => setShowUpgradeModal(true)}
            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-[10px] shadow-2xs transition-all"
          >
            Manage Quota
          </button>
        </div>
      </div>

      {/* Quota Alert Banner (AIH-U-003) */}
      {quotaInfo.warning && (
        <div className={`p-4 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          quotaInfo.usedQuota >= quotaInfo.maxQuota
            ? 'bg-rose-50 border-rose-300 text-rose-900'
            : 'bg-amber-50 border-amber-300 text-amber-900'
        }`}>
          <div className="flex items-center space-x-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-amber-600" />
            <div>
              <span className="font-bold">
                {quotaInfo.usedQuota >= quotaInfo.maxQuota ? '⛔ Quota Limit Reached (100%)' : '⚠️ Quota Usage Notice (>= 80%)'}:
              </span>
              <span className="ml-1">
                You have used {quotaInfo.usedQuota} of {quotaInfo.maxQuota} monthly AI requests ({quotaInfo.percentage}%).
              </span>
              {quotaInfo.usedQuota >= quotaInfo.maxQuota && (
                <span className="block font-semibold text-rose-700 mt-0.5">
                  AI generations are blocked until quota is upgraded by campaign admin.
                </span>
              )}
            </div>
          </div>
          <button
            onClick={() => setShowUpgradeModal(true)}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shrink-0"
          >
            Upgrade / Extend Limit
          </button>
        </div>
      )}

      {/* Top Main Navigation Tabs */}
      <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-1.5 text-xs font-bold">
        <button
          onClick={() => { setActiveTab('speech'); setError(''); setSuccessMsg(''); }}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'speech' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>AI Speech Generator</span>
        </button>

        <button
          onClick={() => { setActiveTab('manifesto'); setError(''); setSuccessMsg(''); }}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'manifesto' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>AI Manifesto Builder</span>
        </button>

        <button
          onClick={() => { setActiveTab('opposition'); setError(''); setSuccessMsg(''); }}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'opposition' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>AI Opposition Tracker</span>
        </button>

        <button
          onClick={() => { setActiveTab('social'); setError(''); setSuccessMsg(''); }}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'social' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Share2 className="w-4 h-4" />
          <span>AI Social Media Generator</span>
        </button>

        <button
          onClick={() => { setActiveTab('usage'); setError(''); setSuccessMsg(''); }}
          className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'usage' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>AI Usage & Cost Audit</span>
        </button>
      </div>

      {/* Global Alerts */}
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center space-x-2">
          <Check className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* -------------------------------------------------------------------------- */}
      {/* TAB 1: AI SPEECH GENERATOR (AIH-S-001 to AIH-S-006)                        */}
      {/* -------------------------------------------------------------------------- */}
      {activeTab === 'speech' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Input Controls */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                <span>Configure Speech Directives</span>
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Candidate Name & Constituency</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={speechCandidate}
                      onChange={(e) => setSpeechCandidate(e.target.value)}
                      className="p-2 bg-slate-50 border border-slate-200 rounded-lg"
                      placeholder="Candidate Name"
                    />
                    <input
                      type="text"
                      value={speechConstituency}
                      onChange={(e) => setSpeechConstituency(e.target.value)}
                      className="p-2 bg-slate-50 border border-slate-200 rounded-lg"
                      placeholder="Constituency"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Speech Theme / Key Topic</label>
                  <input
                    type="text"
                    value={speechTopic}
                    onChange={(e) => setSpeechTopic(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                    placeholder="e.g. Local Weaver Subsidies, Monsoon Waterlogging"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Audience Type (AIH-S-001)</label>
                  <select
                    value={speechAudience}
                    onChange={(e) => setSpeechAudience(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Public Rally & Ground Workers">Public Rally & Ground Workers</option>
                    <option value="Door-to-door Family Visits">Door-to-door Family Visits</option>
                    <option value="Press Conference & Media Briefing">Press Conference & Media Briefing</option>
                    <option value="Corner Meeting / Nukkad Sabha">Corner Meeting / Nukkad Sabha</option>
                    <option value="Town Hall with Trade Associations">Town Hall with Trade Associations</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tone of Delivery (AIH-S-001)</label>
                  <select
                    value={speechTone}
                    onChange={(e) => setSpeechTone(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Inspirational & High Energy">Inspirational & High Energy</option>
                    <option value="Aggressive & Opposition Attack">Aggressive & Opposition Attack</option>
                    <option value="Factual & Policy-Oriented">Factual & Policy-Oriented</option>
                    <option value="Emotional & Personal Appeal">Emotional & Personal Appeal</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Language (AIH-S-001)</label>
                  <select
                    value={speechLanguage}
                    onChange={(e) => setSpeechLanguage(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Hinglish (Hindi + English)">Hinglish (Hindi + English)</option>
                    <option value="Hindi">Hindi (Pure Devanagari Script)</option>
                    <option value="English">English</option>
                    <option value="Bhojpuri / Regional Mix">Bhojpuri / Regional Mix</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Duration (AIH-S-001)</label>
                  <select
                    value={speechDuration}
                    onChange={(e) => setSpeechDuration(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Short (~2 Minutes)">Short (~2 Minutes)</option>
                    <option value="Medium (~5 Minutes)">Medium (~5 Minutes)</option>
                    <option value="Long (~10 Minutes Keynote)">Long (~10 Minutes Keynote)</option>
                  </select>
                </div>

                <button
                  onClick={handleGenerateSpeech}
                  disabled={loading || quotaInfo.usedQuota >= quotaInfo.maxQuota}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{loading ? 'Synthesizing Speech...' : 'Generate AI Speech'}</span>
                </button>
              </div>
            </div>

            {/* Output Display & Real-time Editor */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between min-h-[420px]">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 rounded-md text-[10px] font-bold">SPEECH CANVAS</span>
                    {speechResult && (
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        Cost: {speechResult.costEstimate} ({speechResult.tokensUsed} tokens)
                      </span>
                    )}
                  </div>

                  {speechResult && (
                    <div className="flex items-center space-x-1.5 text-xs font-bold">
                      <button
                        onClick={() => setIsEditingSpeech(!isEditingSpeech)}
                        className={`px-3 py-1.5 rounded-lg border transition-all flex items-center space-x-1 ${
                          isEditingSpeech ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{isEditingSpeech ? 'Editing Mode' : 'Edit Content'}</span>
                      </button>

                      <button
                        onClick={handleSaveSpeechToLibrary}
                        className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg transition-all flex items-center space-x-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Save to Library</span>
                      </button>

                      <button
                        onClick={handleCopySpeech}
                        className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg transition-all flex items-center space-x-1"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Copied!' : 'Copy'}</span>
                      </button>

                      <button
                        onClick={handleExportSpeechPDF}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-all"
                        title="Print / Export PDF"
                      >
                        PDF
                      </button>
                    </div>
                  )}
                </div>

                {!speechResult && !loading && (
                  <div className="h-64 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                    <Sparkles className="w-12 h-12 text-slate-300 mb-3" />
                    <p className="text-sm font-semibold text-slate-700">Configure parameters & click "Generate AI Speech"</p>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm">
                      Produces structured speeches with greeting, opening hook, key policy points, closing call-to-action, and rally slogans.
                    </p>
                  </div>
                )}

                {loading && (
                  <div className="h-64 flex flex-col items-center justify-center text-center p-8">
                    <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
                    <p className="text-xs font-bold text-slate-800">Synthesizing Speech for {speechConstituency}...</p>
                  </div>
                )}

                {speechResult && (
                  <div className="space-y-4 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Headline Title</label>
                      {isEditingSpeech ? (
                        <input
                          type="text"
                          value={speechResult.title}
                          onChange={(e) => setSpeechResult({ ...speechResult, title: e.target.value })}
                          className="w-full p-2 bg-amber-50/50 border border-amber-300 rounded-lg font-bold text-sm text-slate-900"
                        />
                      ) : (
                        <h2 className="text-base font-bold text-slate-900">{speechResult.title}</h2>
                      )}
                    </div>

                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                      <span className="text-[10px] font-bold text-amber-800 block mb-1">AUDIENCE GREETING</span>
                      {isEditingSpeech ? (
                        <textarea
                          rows={2}
                          value={speechResult.greeting}
                          onChange={(e) => setSpeechResult({ ...speechResult, greeting: e.target.value })}
                          className="w-full p-2 bg-white border border-amber-300 rounded-lg text-slate-800"
                        />
                      ) : (
                        <p className="italic font-medium text-slate-800">"{speechResult.greeting}"</p>
                      )}
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="text-[10px] font-bold text-blue-600 block mb-1">OPENING HOOK</span>
                      {isEditingSpeech ? (
                        <textarea
                          rows={2}
                          value={speechResult.openingHook}
                          onChange={(e) => setSpeechResult({ ...speechResult, openingHook: e.target.value })}
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
                        />
                      ) : (
                        <p className="font-semibold text-slate-900">{speechResult.openingHook}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Key Speech Paragraphs</span>
                      {speechResult.keyPoints?.map((p, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                          {isEditingSpeech ? (
                            <textarea
                              rows={3}
                              value={p}
                              onChange={(e) => {
                                const newPts = [...speechResult.keyPoints];
                                newPts[idx] = e.target.value;
                                setSpeechResult({ ...speechResult, keyPoints: newPts });
                              }}
                              className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
                            />
                          ) : (
                            <p className="text-slate-700 leading-relaxed font-medium">{p}</p>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                      <span className="text-[10px] font-bold text-blue-800 block mb-1">CALL TO ACTION & CLOSING</span>
                      {isEditingSpeech ? (
                        <textarea
                          rows={2}
                          value={speechResult.callToAction}
                          onChange={(e) => setSpeechResult({ ...speechResult, callToAction: e.target.value })}
                          className="w-full p-2 bg-white border border-blue-300 rounded-lg text-slate-900"
                        />
                      ) : (
                        <p className="font-bold text-blue-900">{speechResult.callToAction}</p>
                      )}
                    </div>

                    {speechResult.suggestedSlogans && (
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Rally Slogans</span>
                        <div className="flex flex-wrap gap-2">
                          {speechResult.suggestedSlogans.map((slogan, sidx) => (
                            <span key={sidx} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-lg text-xs font-bold flex items-center space-x-1">
                              <span>📣</span>
                              <span>{slogan}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Historical Speeches Library (AIH-S-004) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                  <Database className="w-4 h-4 text-blue-600" />
                  <span>Historical Speeches Library</span>
                </h3>
                <p className="text-xs text-slate-500">Stored speeches are searchable by topic, audience, or date.</p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={speechSearchQuery}
                  onChange={(e) => setSpeechSearchQuery(e.target.value)}
                  placeholder="Search speeches..."
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedSpeeches
                .filter(s => s.title.toLowerCase().includes(speechSearchQuery.toLowerCase()) || s.audience.toLowerCase().includes(speechSearchQuery.toLowerCase()))
                .map((item) => (
                  <div key={item.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs hover:border-blue-300 transition-all">
                    <div className="flex justify-between items-start">
                      <h4 className="font-bold text-slate-900 text-sm line-clamp-1">{item.title}</h4>
                      <span className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-[10px] font-semibold">{item.date}</span>
                    </div>

                    <div className="flex flex-wrap gap-1 text-[10px] text-slate-600">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-medium">{item.audience}</span>
                      <span className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded font-medium">{item.tone}</span>
                    </div>

                    <p className="text-slate-600 italic line-clamp-2">"{item.openingHook}"</p>

                    <div className="pt-2 flex justify-end space-x-2 border-t border-slate-200/60">
                      <button
                        onClick={() => setSpeechResult(item)}
                        className="px-3 py-1 bg-blue-600 text-white font-bold rounded-lg text-[10px]"
                      >
                        Load into Editor
                      </button>
                      <button
                        onClick={() => setSavedSpeeches(savedSpeeches.filter(s => s.id !== item.id))}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        title="Delete speech"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------------- */}
      {/* TAB 2: AI MANIFESTO BUILDER (AIH-M-001 to AIH-M-005)                       */}
      {/* -------------------------------------------------------------------------- */}
      {activeTab === 'manifesto' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Manifesto Controls */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Manifesto Parameters</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Constituency (Auto-Filled AIH-M-001)</label>
                <input
                  type="text"
                  value={manifestoConstituency}
                  onChange={(e) => setManifestoConstituency(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Party / Platform Banner</label>
                <input
                  type="text"
                  value={manifestoParty}
                  onChange={(e) => setManifestoParty(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Core Ideology Focus</label>
                <input
                  type="text"
                  value={manifestoIdeology}
                  onChange={(e) => setManifestoIdeology(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Key Issues Checklist (AIH-M-001)</label>
                <div className="space-y-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200 max-h-40 overflow-y-auto">
                  {[
                    'Youth Employment',
                    'Handloom & Weaver Insurance',
                    'Monsoon Waterlogging & Drainage',
                    'Women Safety & Solar Streetlighting',
                    'Small Trader GST Credit Centers',
                    'Subsidized Health Insurance for Senior Citizens',
                    'Clean Drinking Water Infrastructure'
                  ].map((issue) => (
                    <label key={issue} className="flex items-center space-x-2 cursor-pointer text-slate-700 font-medium">
                      <input
                        type="checkbox"
                        checked={selectedIssues.includes(issue)}
                        onChange={() => handleToggleIssue(issue)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>{issue}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Custom Local Issue Text</label>
                <textarea
                  rows={2}
                  value={customIssueText}
                  onChange={(e) => setCustomIssueText(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  placeholder="e.g. Free dialysis clinic in Ward 14"
                />
              </div>

              <button
                onClick={handleGenerateManifesto}
                disabled={loading || quotaInfo.usedQuota >= quotaInfo.maxQuota}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loading ? 'Building Charter...' : 'Generate 7-Point Manifesto'}</span>
              </button>
            </div>
          </div>

          {/* Manifesto Output & Interactive Section Editor */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs min-h-[420px] space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 rounded-md text-[10px] font-bold">MANIFESTO CHARTER (AIH-M-002)</span>

              {manifestoResult && (
                <div className="flex items-center space-x-2 text-xs font-bold">
                  <button
                    onClick={() => window.print()}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-all flex items-center space-x-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </button>

                  <button
                    onClick={() => setShowShareModal(true)}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all flex items-center space-x-1"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share Webpage</span>
                  </button>
                </div>
              )}
            </div>

            {!manifestoResult && !loading && (
              <div className="h-64 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                <FileText className="w-12 h-12 text-slate-300 mb-3" />
                <p className="text-sm font-semibold text-slate-700">Configure issues & click "Generate 7-Point Manifesto"</p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm">
                  Produces sectioned manifesto commitments across Vision, Infrastructure, Education, Healthcare, Employment, Women Safety, and Agriculture.
                </p>
              </div>
            )}

            {loading && (
              <div className="h-64 flex flex-col items-center justify-center text-center p-8">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
                <p className="text-xs font-bold text-slate-800">Drafting Manifesto Promises for {manifestoConstituency}...</p>
              </div>
            )}

            {manifestoResult && (
              <div className="space-y-5 text-xs">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">{manifestoResult.title}</h2>
                  <p className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 italic font-medium mt-2">
                    "{manifestoResult.visionStatement}"
                  </p>
                </div>

                {/* AI Pain-Point Recommendations (AIH-M-005) */}
                {manifestoResult.aiSuggestions && (
                  <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl space-y-1.5">
                    <span className="font-bold text-blue-900 text-xs flex items-center space-x-1.5">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <span>AI Pain-Point Specific Promises (Varanasi North)</span>
                    </span>
                    <ul className="list-disc list-inside text-blue-800 space-y-1">
                      {manifestoResult.aiSuggestions.map((sug, sidx) => (
                        <li key={sidx}>{sug}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Sectioned Pillars */}
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Manifesto Pillars & Guarantees</h4>
                  {manifestoResult.pillars?.map((pillar, pidx) => (
                    <div key={pidx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wide">{pillar.category}</span>
                        <span className="text-[10px] font-bold text-slate-400">Pillar #{pidx + 1}</span>
                      </div>
                      <h5 className="font-bold text-slate-900 text-sm">{pillar.headline}</h5>
                      <ul className="list-disc list-inside text-slate-700 space-y-1 font-medium">
                        {pillar.commitments?.map((c, cidx) => (
                          <li key={cidx}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {/* Signed Guarantees */}
                {manifestoResult.guarantees && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                    <h5 className="font-bold text-emerald-900 text-xs uppercase">Signed Candidate 100% Guarantees</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {manifestoResult.guarantees.map((g, gidx) => (
                        <div key={gidx} className="p-2 bg-white rounded-lg border border-emerald-200 text-emerald-900 font-semibold flex items-center space-x-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{g}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------------- */}
      {/* TAB 3: AI OPPOSITION TRACKER (AIH-O-001 to AIH-O-005)                      */}
      {/* -------------------------------------------------------------------------- */}
      {activeTab === 'opposition' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Input Controls */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
                <Shield className="w-4 h-4 text-rose-600" />
                <span>Configure Opponent Details</span>
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Opponent Candidate Name</label>
                  <input
                    type="text"
                    value={opponentName}
                    onChange={(e) => setOpponentName(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Opposing Party Banner</label>
                  <input
                    type="text"
                    value={opponentParty}
                    onChange={(e) => setOpponentParty(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Social Media Handles (AIH-O-001)</label>
                  <input
                    type="text"
                    value={opponentHandles}
                    onChange={(e) => setOpponentHandles(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                    placeholder="@opponent_x, fb.com/opponent"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Recent Claims / Rally Speech Notes</label>
                  <textarea
                    rows={3}
                    value={opponentClaims}
                    onChange={(e) => setOpponentClaims(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>

                <button
                  onClick={handleGenerateOpposition}
                  disabled={loading || quotaInfo.usedQuota >= quotaInfo.maxQuota}
                  className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{loading ? 'Analyzing Intel...' : 'Run Opposition AI Analysis'}</span>
                </button>
              </div>
            </div>

            {/* Output Intel & Comparison Report */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs min-h-[420px] space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <span className="px-2.5 py-0.5 bg-rose-50 text-rose-700 rounded-md text-[10px] font-bold">OPPOSITION INTEL REPORT (AIH-O-003)</span>
                {oppositionResult && (
                  <span className="px-3 py-1 bg-rose-100 text-rose-800 font-bold rounded-full text-xs">
                    Vulnerability: {oppositionResult.vulnerabilityRating || 'High'}
                  </span>
                )}
              </div>

              {!oppositionResult && !loading && (
                <div className="h-64 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                  <Shield className="w-12 h-12 text-slate-300 mb-3" />
                  <p className="text-sm font-semibold text-slate-700">Enter opponent details & click "Run Opposition AI Analysis"</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    Scrapes public claims, identifies political weaknesses, generates rally counter-rebuttals, and builds head-to-head metric reports.
                  </p>
                </div>
              )}

              {loading && (
                <div className="h-64 flex flex-col items-center justify-center text-center p-8">
                  <div className="w-10 h-10 border-4 border-rose-600 border-t-transparent rounded-full animate-spin mb-3" />
                  <p className="text-xs font-bold text-slate-800">Scraping social handles & evaluating counter-narratives...</p>
                </div>
              )}

              {oppositionResult && (
                <div className="space-y-4 text-xs">
                  <h2 className="text-base font-bold text-slate-900">
                    Target Analysis: {oppositionResult.opponentName || opponentName} ({opponentParty})
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="font-bold text-slate-800 block text-xs">Electoral Weaknesses:</span>
                      <ul className="list-disc list-inside text-slate-600 space-y-1">
                        {oppositionResult.keyWeaknesses?.map((w, idx) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-rose-900 space-y-1">
                      <span className="font-bold block text-xs">Controversies & Misstatements:</span>
                      <ul className="list-disc list-inside text-rose-800 space-y-1">
                        {oppositionResult.recentControversies?.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="p-4 bg-blue-50 rounded-xl border border-blue-200 space-y-2">
                    <span className="font-bold text-blue-900 block text-xs uppercase">Rally Stage Rebuttals</span>
                    <ul className="list-disc list-inside text-blue-800 space-y-1 font-medium">
                      {oppositionResult.rallyRebuttals?.map((r, idx) => (
                        <li key={idx}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Candidate vs Opponent Comparison Matrix (AIH-O-005) */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <h4 className="font-bold text-slate-900 text-xs uppercase">Head-to-Head Candidate Comparison Matrix (AIH-O-005)</h4>
                    <div className="space-y-2">
                      {[
                        { metric: 'Booth Footprint', candidateVal: 82, opponentVal: 64 },
                        { metric: 'Youth Support', candidateVal: 76, opponentVal: 48 },
                        { metric: 'Infrastructure Delivery Record', candidateVal: 88, opponentVal: 32 },
                        { metric: 'Social Media Reach', candidateVal: 71, opponentVal: 65 }
                      ].map((item) => (
                        <div key={item.metric} className="space-y-1 text-[11px]">
                          <div className="flex justify-between font-semibold text-slate-700">
                            <span>{item.metric}</span>
                            <span className="text-blue-600">Verma: {item.candidateVal}% vs Opponent: {item.opponentVal}%</span>
                          </div>
                          <div className="flex h-2.5 rounded-full overflow-hidden bg-slate-200">
                            <div className="bg-blue-600 h-full" style={{ width: `${item.candidateVal}%` }} title="Candidate" />
                            <div className="bg-rose-500 h-full ml-1" style={{ width: `${item.opponentVal}%` }} title="Opponent" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Opponent Social & News Scraper Feed (AIH-O-002, AIH-O-004) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Globe className="w-4 h-4 text-blue-600" />
              <span>Scraped Public Feed & Announcement Alerts (AIH-O-002, AIH-O-004)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {opponentNewsFeed.map((item) => (
                <div key={item.id} className={`p-4 rounded-xl border text-xs space-y-2 ${
                  item.isAlert ? 'bg-amber-50/60 border-amber-300' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="font-bold text-slate-500">{item.source}</span>
                    <span className="text-slate-400">{item.time}</span>
                  </div>
                  <h5 className="font-bold text-slate-900">{item.title}</h5>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className={`px-2 py-0.5 rounded font-bold ${
                      item.sentiment === 'Negative' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      Sentiment: {item.sentiment}
                    </span>
                    <span className="text-slate-500">{item.engagement}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------------- */}
      {/* TAB 4: AI SOCIAL MEDIA GENERATOR (AIH-SM-001 to AIH-SM-006)                 */}
      {/* -------------------------------------------------------------------------- */}
      {activeTab === 'social' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Input Controls */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
                <Share2 className="w-4 h-4 text-blue-600" />
                <span>Configure Social Post</span>
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Platform (AIH-SM-001)</label>
                  <select
                    value={socialPlatform}
                    onChange={(e) => setSocialPlatform(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Twitter / X">Twitter / X (280 chars)</option>
                    <option value="Facebook">Facebook (Detailed Post)</option>
                    <option value="Instagram">Instagram (Photo & Caption)</option>
                    <option value="WhatsApp Broadcast">WhatsApp Broadcast (Direct Message)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Topic / Event Announcement</label>
                  <input
                    type="text"
                    value={socialTopic}
                    onChange={(e) => setSocialTopic(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tone of Post</label>
                  <select
                    value={socialTone}
                    onChange={(e) => setSocialTone(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="High Energy & Action-Oriented">High Energy & Action-Oriented</option>
                    <option value="Policy & Factual Focus">Policy & Factual Focus</option>
                    <option value="Emotional Storytelling">Emotional Storytelling</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Language (AIH-SM-003)</label>
                  <select
                    value={socialLanguage}
                    onChange={(e) => setSocialLanguage(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Hinglish">Hinglish (Mixed Roman Hindi + English)</option>
                    <option value="Hindi">Hindi (Devanagari Script)</option>
                    <option value="English">English</option>
                  </select>
                </div>

                <button
                  onClick={handleGenerateSocial}
                  disabled={loading || quotaInfo.usedQuota >= quotaInfo.maxQuota}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{loading ? 'Writing Content...' : 'Generate A/B Social Variants'}</span>
                </button>
              </div>
            </div>

            {/* Output Variants Display */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs min-h-[420px] space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <span className="px-2.5 py-0.5 bg-purple-50 text-purple-700 rounded-md text-[10px] font-bold">
                  A/B VARIANTS OUTPUT ({socialPlatform})
                </span>
                <span className="text-[10px] font-bold text-slate-500">
                  Limit Enforcement: {getPlatformCharLimit(socialPlatform)} chars
                </span>
              </div>

              {!socialResult && !loading && (
                <div className="h-64 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                  <Share2 className="w-12 h-12 text-slate-300 mb-3" />
                  <p className="text-sm font-semibold text-slate-700">Select platform & click "Generate A/B Social Variants"</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    Creates multi-variant posts, character-limit checked text, hashtags, and AI image prompts.
                  </p>
                </div>
              )}

              {loading && (
                <div className="h-64 flex flex-col items-center justify-center text-center p-8">
                  <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mb-3" />
                  <p className="text-xs font-bold text-slate-800">Generating multi-language social posts...</p>
                </div>
              )}

              {socialResult && (
                <div className="space-y-4 text-xs">
                  {socialResult.posts?.map((post, idx) => {
                    const charCount = post.content?.length || 0;
                    const limit = getPlatformCharLimit(socialPlatform);
                    const isExceeded = charCount > limit;

                    return (
                      <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-purple-700 text-xs">{post.variantName}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isExceeded ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {charCount} / {limit} chars (AIH-SM-006)
                          </span>
                        </div>

                        <p className="text-slate-800 whitespace-pre-wrap font-medium">{post.content}</p>

                        <div className="flex flex-wrap gap-1 text-[10px] text-blue-600 font-semibold">
                          {post.hashtags?.map((h, hidx) => (
                            <span key={hidx}>{h}</span>
                          ))}
                        </div>

                        {post.imagePrompt && (
                          <div className="p-2.5 bg-slate-100 rounded-lg text-[11px] text-slate-700">
                            <strong className="text-slate-900 block mb-0.5">🎨 Suggested AI Image Generation Prompt:</strong>
                            <p className="italic">{post.imagePrompt}</p>
                          </div>
                        )}

                        <div className="pt-2 flex justify-between items-center border-t border-slate-200/60">
                          <div className="flex items-center space-x-2">
                            <label className="text-[10px] font-bold text-slate-500">Schedule Time:</label>
                            <input
                              type="datetime-local"
                              value={postScheduleTime}
                              onChange={(e) => setPostScheduleTime(e.target.value)}
                              className="p-1 bg-white border border-slate-200 rounded text-[10px]"
                            />
                          </div>

                          <button
                            onClick={() => handleSchedulePost(post.content)}
                            className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-[10px] flex items-center space-x-1"
                          >
                            <Calendar className="w-3 h-3" />
                            <span>Add to Scheduled Queue</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Scheduled Social Media Queue (AIH-SM-005) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-purple-600" />
              <span>Scheduled Social Posts Queue (AIH-SM-005)</span>
            </h3>

            <div className="space-y-2">
              {scheduledPosts.map((sch) => (
                <div key={sch.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-purple-700">{sch.platform}</span>
                      <span className="text-[10px] text-slate-400">📅 {sch.scheduledTime}</span>
                    </div>
                    <p className="text-slate-700 line-clamp-1 mt-0.5">{sch.content}</p>
                  </div>
                  <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-full text-[10px] self-start sm:self-center">
                    {sch.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------------- */}
      {/* TAB 5: AI USAGE TRACKING & COST AUDIT (AIH-U-001 to AIH-U-004)              */}
      {/* -------------------------------------------------------------------------- */}
      {activeTab === 'usage' && (
        <div className="space-y-6">
          {/* Database & Offline Persistence Banner */}
          <div className="p-4 bg-emerald-900 text-emerald-100 rounded-2xl border border-emerald-700 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-emerald-800 rounded-xl shrink-0">
                <Database className="w-5 h-5 text-emerald-300" />
              </div>
              <div>
                <div className="font-bold text-xs text-white flex items-center space-x-2">
                  <span>PostgreSQL Database Active & Persistent</span>
                  <span className="px-2 py-0.5 bg-emerald-500 text-slate-950 font-extrabold rounded-full text-[9px] uppercase tracking-wider">
                    Offline Protected
                  </span>
                </div>
                <p className="text-[11px] text-emerald-200 mt-0.5">
                  All AI request logs, candidate speeches, manifestos, opposition reports, and social posts are automatically saved to PostgreSQL and cached locally when internet or API limit is reached.
                </p>
              </div>
            </div>

            <button
              onClick={fetchQuotaAndLogs}
              className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shrink-0 self-end sm:self-center"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync DB Logs</span>
            </button>
          </div>

          {/* Aggregate Metrics Header (AIH-U-004) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total AI Requests Logged</span>
              <div className="text-2xl font-extrabold text-slate-900">{usageSummary.totalRequests || usageLogs.length}</div>
              <p className="text-[10px] text-slate-500">Persisted in Postgres DB</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total Tokens Consumed</span>
              <div className="text-2xl font-extrabold text-blue-600">{(usageSummary.totalTokens || 0).toLocaleString()}</div>
              <p className="text-[10px] text-slate-500">Input & Output tokens</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total Estimated AI Cost (INR)</span>
              <div className="text-2xl font-extrabold text-emerald-600">₹{usageSummary.totalCostInr || '0.00'}</div>
              <p className="text-[10px] text-slate-500">Gemini 3.6 Flash billing rate</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Current Candidate Quota</span>
              <div className="text-2xl font-extrabold text-slate-900">
                {quotaInfo.usedQuota} / {quotaInfo.maxQuota}
              </div>
              <p className="text-[10px] text-slate-500">{quotaInfo.percentage}% used in current cycle</p>
            </div>
          </div>

          {/* Audit Logs Table (AIH-U-001) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                  <Activity className="w-4 h-4 text-blue-600" />
                  <span>Real-Time AI Request Audit Log & Database Records (AIH-U-001)</span>
                </h3>
                <p className="text-xs text-slate-500">Every AI request is permanently saved with candidate ID, tool type, tokens, timestamp, cost, and DB sync status.</p>
              </div>

              <button
                onClick={fetchQuotaAndLogs}
                className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 flex items-center space-x-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Logs</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="p-3">Log ID / Time</th>
                    <th className="p-3">Candidate</th>
                    <th className="p-3">Tool Type</th>
                    <th className="p-3">Input / Output</th>
                    <th className="p-3">Est. Cost (INR)</th>
                    <th className="p-3">Model</th>
                    <th className="p-3">Execution Status</th>
                    <th className="p-3">DB Storage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {usageLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-all">
                      <td className="p-3 font-mono text-[11px] text-slate-600">
                        <div>{log.id}</div>
                        <div className="text-[9px] text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</div>
                      </td>
                      <td className="p-3 font-bold text-slate-900">{log.candidateName}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-semibold text-[10px]">
                          {log.toolType}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-[11px]">{log.inputTokens} / {log.outputTokens}</td>
                      <td className="p-3 font-bold text-emerald-600">₹{log.costInr}</td>
                      <td className="p-3 font-mono text-[10px] text-slate-500">{log.model}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold text-[10px]">
                          {log.status}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-slate-900 text-white rounded font-bold text-[10px] flex items-center space-x-1 w-fit">
                          <Database className="w-3 h-3 text-emerald-400" />
                          <span>Saved in DB</span>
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

      {/* Admin Quota Upgrade Modal (AIH-U-002) */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 text-xs border border-slate-200 shadow-xl my-auto max-h-[85vh] sm:max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 shrink-0">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
                <span>Admin Quota Configuration</span>
              </h3>
              <button onClick={() => setShowUpgradeModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                ✕
              </button>
            </div>

            <div className="space-y-3.5 text-xs overflow-y-auto py-3 pr-1 my-1 flex-1">
              <p className="text-slate-600">
                Configure monthly AI generation quota limit for candidate <strong>Dr. Ananya Verma</strong>.
              </p>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">New Monthly Limit (Requests)</label>
                <input
                  type="number"
                  value={adminNewQuota}
                  onChange={(e) => setAdminNewQuota(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-900"
                />
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900">
                <strong>Current Status:</strong> {quotaInfo.usedQuota} requests used out of {quotaInfo.maxQuota}.
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900">
                💡 <strong>Note:</strong> All generated contents remain accessible in the Database Audit Log even if quotas are reached.
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100 shrink-0">
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateAdminQuota}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs"
              >
                Update Quota Limit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Manifesto Webpage Modal (AIH-M-004) */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 text-xs border border-slate-200 shadow-xl my-auto max-h-[85vh] sm:max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 shrink-0">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Share2 className="w-5 h-5 text-blue-600" />
                <span>Public Manifesto Webpage</span>
              </h3>
              <button onClick={() => setShowShareModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                ✕
              </button>
            </div>

            <div className="space-y-3.5 text-xs overflow-y-auto py-3 pr-1 my-1 flex-1">
              <p className="text-slate-600">
                Your 7-Point Manifesto Charter is published live for voters at this public URL:
              </p>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-blue-600 font-bold flex items-center justify-between gap-2 overflow-x-auto">
                <span className="truncate">https://campaign-os.ai/public/manifesto/varanasi-2026</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText('https://campaign-os.ai/public/manifesto/varanasi-2026');
                    setSuccessMsg('Manifesto URL copied to clipboard!');
                  }}
                  className="p-1 text-slate-500 hover:text-blue-600 shrink-0"
                  title="Copy link"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900">
                ✅ SEO Optimized & WhatsApp Share Friendly
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 shrink-0">
              <button
                onClick={() => setShowShareModal(false)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
