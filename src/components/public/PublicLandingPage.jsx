import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { DynamicLogo } from '../common/DynamicLogo.jsx';
import { ServicesCatalog } from './ServicesCatalog.jsx';
import { CandidatePublicProfile } from './CandidatePublicProfile.jsx';
import { CandidateOnboardingForm } from './CandidateOnboardingForm.jsx';
import { ReadinessEngine } from '../readiness/ReadinessEngine.jsx';
import ConstituencyIntelModule from '../constituency/ConstituencyIntelModule.jsx';
import { AiCampaignPlanner } from '../planner/AiCampaignPlanner.jsx';
import { HeroSection } from './HeroSection.jsx';
import { ElectionReadinessCalculator } from './ElectionReadinessCalculator.jsx';
import { getStoredVoters } from '../../services/voterService.js';

import {
  Vote,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Users,
  DollarSign,
  BarChart3,
  Briefcase,
  Layers,
  Sparkles,
  Send,
  HelpCircle,
  Building,
  Lock,
  Award,
  BookOpen,
  Search,
  MapPin,
  MessageSquare,
  FileText,
  Globe,
  Mail,
  Phone,
  UserCheck,
  Menu,
  X,
  ChevronDown,
  ChevronUp,
  Star,
  Zap,
  TrendingUp,
  Heart,
  Sliders,
  Filter,
  Check,
  Download,
  Share2,
  Gauge,
  ExternalLink,
  AlertCircle
} from 'lucide-react';

export const PublicLandingPage = ({
  onStartCampaign,
  onRequestDemo,
  activeSection: propSection,
  onSelectSection,
  openAuthModal: propOpenAuthModal
}) => {
  const { platformBranding, openAuthModal: contextOpenAuthModal } = useAuth();
  const openAuthModal = propOpenAuthModal || contextOpenAuthModal;

  const [internalSection, setInternalSection] = useState('home');
  const [isNavMobileOpen, setIsNavMobileOpen] = useState(false);
  const activeTab = propSection || internalSection;

  const setActiveTab = (tab) => {
    setInternalSection(tab);
    if (onSelectSection) onSelectSection(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Onboarding Modal State (Section 2.9)
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [selectedElectionType, setSelectedElectionType] = useState('Assembly');
  const [selectedPricingTier, setSelectedPricingTier] = useState('Premium');

  // Hero Election Type Selector State (Section 2.1)
  const [heroElectionType, setHeroElectionType] = useState('Assembly');

  // Dynamic Active Hero Preset from System Settings CRUD
  const [activeHeroPreset, setActiveHeroPreset] = useState(() => {
    try {
      const saved = localStorage.getItem('campaign_os_hero_presets');
      if (saved) {
        const presets = JSON.parse(saved);
        const active = presets.find(p => p.active);
        if (active) return active;
      }
    } catch (e) {}
    return null;
  });

  useEffect(() => {
    const syncActiveHero = () => {
      try {
        const saved = localStorage.getItem('campaign_os_hero_presets');
        if (saved) {
          const presets = JSON.parse(saved);
          const active = presets.find(p => p.active);
          if (active) {
            setActiveHeroPreset(active);
            return;
          }
        }
      } catch (e) {}
      setActiveHeroPreset(null);
    };

    window.addEventListener('campaign_os_hero_updated', syncActiveHero);
    window.addEventListener('storage', syncActiveHero);
    return () => {
      window.removeEventListener('campaign_os_hero_updated', syncActiveHero);
      window.removeEventListener('storage', syncActiveHero);
    };
  }, []);

  // Messaging dictionary based on selected election type
  const electionTypeDetails = {
    'Lok Sabha': {
      title: 'Lok Sabha (Parliamentary Campaign War Room)',
      seats: '543 Constituencies across India',
      voters: '1.2M - 1.8M Voters per constituency',
      booths: '1,200 - 1,800 Polling Booths',
      badge: '🏛️ PARLIAMENTARY ELECTION COMMAND ENGINE',
      description: 'Multi-Assembly command hierarchy, centralized AI speech broadcasting, state-wide sentiment tracking, and high-capacity booth captain dispatch.',
      proposalTag: 'Lok Sabha War Room'
    },
    'Assembly': {
      title: 'Vidhan Sabha (State Assembly Constituency)',
      seats: 'State Legislative Assemblies',
      voters: '250K - 450K Voters per constituency',
      booths: '250 - 400 Polling Booths',
      badge: '⚡ ASSEMBLY CONSTITUENCY VICTORY ENGINE',
      description: 'Micro-targeting swing polling booths, local ward issue management, localized AI rally speeches in regional dialects, and active canvassing tracking.',
      proposalTag: 'Vidhan Sabha Campaign'
    },
    'Municipal': {
      title: 'Municipal Corporation (Nagar Nigam / Ward Election)',
      seats: 'City Wards & Municipalities',
      voters: '15K - 60K Voters per Ward',
      booths: '15 - 40 Polling Booths',
      badge: '🌆 MUNICIPAL WARD ELECTION TOOLKIT',
      description: 'Hyper-local ward issue logging, neighborhood WhatsApp broadcast circles, door-to-door volunteer tracking, and fast voter grievance resolution.',
      proposalTag: 'Municipal Ward Campaign'
    },
    'Panchayat': {
      title: 'Panchayat & Zilla Parishad Elections',
      seats: 'Rural Blocks & Village Panchayats',
      voters: '5K - 25K Rural Voters',
      booths: '8 - 25 Rural Booths',
      badge: '🌾 RURAL PANCHAYAT CAMPAIGN SUITE',
      description: 'Offline-first volunteer canvassing app, audio-based speech generation, village head outreach logs, and community issue tracking.',
      proposalTag: 'Panchayat Rural Campaign'
    },
    'MLC': {
      title: 'MLC & Legislative Council Elections',
      seats: 'Graduates, Teachers & Local Authorities',
      voters: 'Targeted Registered Electors',
      booths: 'Special Designated Polling Stations',
      badge: '🎓 GRADUATE & TEACHER MLC STRATEGY',
      description: 'Targeted database verification, professional outreach campaigns, phonebank integration, and digital policy manifesto distribution.',
      proposalTag: 'MLC Council Campaign'
    }
  };

  const currentTypeInfo = electionTypeDetails[heroElectionType] || electionTypeDetails['Assembly'];

  // Case Studies State & Filter (Section 2.6)
  const [caseStudyFilter, setCaseStudyFilter] = useState('All');
  const caseStudies = [
    {
      id: 'cs1',
      title: 'Varanasi South Assembly Election 2026',
      electionType: 'Assembly',
      population: '385,000',
      votersReached: '310,000',
      engagement: '92% Booth Canvassing Coverage',
      result: 'Won by 18,420 Margin (+14% Shift)',
      summary: 'Deployed AI booth-level sentiment tracking and localized Hindi speech engine to flip 38 swing polling booths in Assi & Godowlia wards.',
      party: 'Progressive Front',
      tag: 'Assembly'
    },
    {
      id: 'cs2',
      title: 'Gorakhpur Urban Municipal Ward 14',
      electionType: 'Municipal',
      population: '62,000',
      votersReached: '48,500',
      engagement: '96% WhatsApp Ward Reach',
      result: 'Won by 3,840 Margin (First Time Victory)',
      summary: 'Used citizen grievance tracking and hyper-local sanitation issue campaigns to defeat 2-term incumbent candidate.',
      party: 'Independent Candidate',
      tag: 'Municipal'
    },
    {
      id: 'cs3',
      title: 'Amethi Parliamentary Constituency',
      electionType: 'Lok Sabha',
      population: '1,820,000',
      votersReached: '1,450,000',
      engagement: '1,420 Active Booth Captains',
      result: 'Won by 62,100 Vote Margin',
      summary: 'Integrated multi-assembly war room command, tracking 1,600+ polling stations with offline volunteer canvassing app.',
      party: 'National Alliance',
      tag: 'Lok Sabha'
    },
    {
      id: 'cs4',
      title: 'Lucknow Central Ward 22 Panchayat',
      electionType: 'Panchayat',
      population: '18,500',
      votersReached: '15,200',
      engagement: '88% Personal Door Touches',
      result: 'Won by 1,240 Margin',
      summary: 'Offline volunteer sync ensured zero voter drop-offs despite poor network connectivity in outer rural wards.',
      party: 'Jan Shakti Front',
      tag: 'Panchayat'
    }
  ];

  const filteredCaseStudies = caseStudyFilter === 'All'
    ? caseStudies
    : caseStudies.filter(c => c.tag === caseStudyFilter);

  // Blog Engine State (Section 2.8)
  const [blogCategory, setBlogCategory] = useState('All');
  const [blogSearch, setBlogSearch] = useState('');
  const [selectedArticleModal, setSelectedArticleModal] = useState(null);

  const blogArticles = [
    {
      id: 'art-1',
      category: 'Election Strategy',
      tag: '#MicroTargeting',
      title: '5 Data-Driven Micro-Targeting Strategies for Assembly Elections 2026',
      date: 'Aug 2026',
      readTime: '5 min read',
      excerpt: 'Learn how segmenting swing polling booths and customizing volunteer canvassing scripts boosts turnout by up to 18%.',
      content: `In modern Indian elections, blanket messaging no longer secures victories. Micro-targeting at the polling booth level allows candidates to identify swing voters and deliver messages tailored specifically to their ward's economic and social concerns.\n\nKey Execution Pillars:\n1. Polling Booth Categorization (Stronghold, Swing, Opposition)\n2. Tailored Dialect Speeches for Ward Rallies\n3. Volunteer Captain Assignment per 100 Households\n4. Real-time Door Touch Verification via GPS Canvassing App.`
    },
    {
      id: 'art-2',
      category: 'Booth Management',
      tag: '#BoothWarRoom',
      title: 'How to Build an Unbeatable Booth Management System with 10 Captains',
      date: 'Jul 2026',
      readTime: '7 min read',
      excerpt: 'A step-by-step breakdown of assigning booth captains, managing voter slip distribution, and monitoring turnout on polling day.',
      content: `The polling booth is where elections are won or lost. Having an organized network of booth captains ensures that every registered supporter turns out to cast their vote on polling day.\n\nBooth Captain Checklist:\n- Maintain verified 2026 Electoral Roll per booth\n- Assign 1 volunteer for every 30 voter households\n- Distribute voter slips 3 days prior to polling day\n- Conduct hourly turnout tracking on voting day.`
    },
    {
      id: 'art-3',
      category: 'Digital Campaigning',
      tag: '#AIInElections',
      title: 'Leveraging AI Speech & Manifesto Generators for Multi-Lingual Rallies',
      date: 'Jul 2026',
      readTime: '6 min read',
      excerpt: 'How generative AI helps political leaders craft high-impact speeches in local dialects while ensuring ECI compliance.',
      content: `With AI speech technology, political candidates can generate rally speeches customized for specific ward issues in seconds. By inputting local constituency statistics, the AI outputs speech drafts with authentic local proverbs and policy solutions.`
    },
    {
      id: 'art-4',
      category: 'Legal Rules',
      tag: '#ECICompliance',
      title: 'Mastering ECI Model Code of Conduct & Expense Audit Safeguards',
      date: 'Jun 2026',
      readTime: '8 min read',
      excerpt: 'A compliance handbook for campaign managers to log rally expenses, media ads, and volunteer stipends accurately.',
      content: `The Election Commission of India (ECI) maintains strict caps on campaign spending. Utilizing an automated expense audit log prevents non-compliance penalties and keeps campaign treasurers fully prepared for ECI audits.`
    }
  ];

  const filteredArticles = blogArticles.filter(art => {
    const matchesCat = blogCategory === 'All' || art.category === blogCategory;
    const matchesSearch = art.title.toLowerCase().includes(blogSearch.toLowerCase()) ||
                          art.excerpt.toLowerCase().includes(blogSearch.toLowerCase()) ||
                          art.tag.toLowerCase().includes(blogSearch.toLowerCase());
    return matchesCat && matchesSearch;
  });

  // Contact / Demo Form State
  const [demoSubmitted, setDemoSubmitted] = useState(false);
  const [demoForm, setDemoForm] = useState({ name: '', email: '', phone: '', constituency: '', message: '' });

  const handleDemoSubmit = (e) => {
    e.preventDefault();
    if (!demoForm.name || !demoForm.phone) return;
    setDemoSubmitted(true);
    setTimeout(() => {
      setDemoSubmitted(false);
      if (onRequestDemo) onRequestDemo(demoForm);
    }, 3000);
  };

  // Citizen Portal State & SuperAdmin Booth Search Configuration
  const [allowPublicBoothSearch, setAllowPublicBoothSearch] = useState(() => {
    const saved = localStorage.getItem('campaign_os_allow_booth_search');
    return saved !== null ? saved === 'true' : true;
  });
  const [voterQuery, setVoterQuery] = useState('');
  const [epicNoQuery, setEpicNoQuery] = useState('');
  const [assemblyFilter, setAssemblyFilter] = useState('All');
  const [isSearchingBooth, setIsSearchingBooth] = useState(false);
  const [searchResult, setSearchResult] = useState(null);
  const [issueSubmitted, setIssueSubmitted] = useState(false);
  const [issueForm, setIssueForm] = useState({ category: 'Roads & Lighting', location: 'Varanasi Ward 12', description: '' });

  useEffect(() => {
    const syncSetting = () => {
      const saved = localStorage.getItem('campaign_os_allow_booth_search');
      setAllowPublicBoothSearch(saved !== null ? saved === 'true' : true);
    };

    fetch('/api/settings/booth-search-config')
      .then((res) => res.json())
      .then((data) => {
        if (data && typeof data.allowPublicBoothSearch === 'boolean') {
          setAllowPublicBoothSearch(data.allowPublicBoothSearch);
          localStorage.setItem('campaign_os_allow_booth_search', data.allowPublicBoothSearch ? 'true' : 'false');
        }
      })
      .catch(() => {});

    window.addEventListener('campaign_os_settings_updated', syncSetting);
    return () => window.removeEventListener('campaign_os_settings_updated', syncSetting);
  }, []);

  const handleVoterSearch = async (e) => {
    e.preventDefault();
    if (!voterQuery.trim() && !epicNoQuery.trim()) {
      alert('Please enter either Voter Name or EPIC Card No. to search.');
      return;
    }

    setIsSearchingBooth(true);

    try {
      const stored = getStoredVoters();
      const nameQ = voterQuery.trim().toLowerCase();
      const epicQ = epicNoQuery.trim().toLowerCase();

      // Search in stored voter intelligence records
      const matches = stored.filter((v) => {
        const vName = (v.name || '').toLowerCase();
        const vEpic = (v.epic_No || '').toLowerCase();
        const vCard = (v.epic_card_no || '').toLowerCase();
        const vAssembly = (v.assembly_name || v.constituency_name || '').toLowerCase();

        const matchEpic = epicQ ? (vEpic.includes(epicQ) || vCard.includes(epicQ)) : true;
        const matchName = nameQ ? (vName.includes(nameQ) || nameQ.includes(vName)) : true;
        
        let matchAssembly = true;
        if (assemblyFilter && assemblyFilter !== 'All') {
          const filterClean = assemblyFilter.toLowerCase();
          matchAssembly = vAssembly.includes(filterClean) || filterClean.includes(vAssembly);
        }

        if (epicQ && nameQ) return matchEpic && matchName && matchAssembly;
        if (epicQ) return matchEpic && matchAssembly;
        if (nameQ) return matchName && matchAssembly;
        return false;
      });

      if (matches.length > 0) {
        setSearchResult({
          found: true,
          matches: matches.map(m => ({
            name: m.name,
            epicNo: m.epic_No || m.epic_card_no || 'UP/54/218/142760',
            boothNo: m.booth_id || 'Booth #42 - Govt Primary School, Assi Ghat',
            constituency: m.assembly_name || m.constituency_name || 'Varanasi South (AC-388)',
            ward: m.ward || 'Ward #14 Assi',
            serialNo: m.id ? m.id.replace('VTR-', '') : '142',
            status: m.voter_status || 'Active Registered Elector (ECI Roll Verified)',
            pollingStationAddress: 'Room No. 2, Govt Primary School, Assi Ghat, Varanasi - 221005',
            googleMapsUrl: 'https://maps.google.com/?q=Govt+Primary+School+Assi+Ghat+Varanasi',
            genderAge: `${m.gender || 'Elector'} • Age ${m.age || '30'}`
          }))
        });
      } else {
        setSearchResult({
          found: false,
          searchQuery: voterQuery || epicNoQuery
        });
      }
    } catch (err) {
      console.error('Polling booth lookup failed:', err);
    } finally {
      setIsSearchingBooth(false);
    }
  };

  const handleIssueSubmit = (e) => {
    e.preventDefault();
    setIssueSubmitted(true);
    setTimeout(() => setIssueSubmitted(false), 3000);
  };

  const brandName = platformBranding?.brandName || 'AI Election Campaign';
  const tagline = platformBranding?.tagline || 'Empowering Democratic Elections';
  const phone = platformBranding?.phone || '+91 (800) 246-8800';
  const email = platformBranding?.email || 'contact@aielection.in';

  // Open Onboarding Modal helper
  const openOnboardingModal = (elecType = 'Assembly', tier = 'Premium') => {
    setSelectedElectionType(elecType);
    setSelectedPricingTier(tier);
    setShowOnboardingModal(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans relative bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px]">
      
      {/* ======================================================================== */}
      {/* PUBLIC HEADER NAVIGATION BAR WITH SAFFRON & BLUE ACCENTS                   */}
      {/* ======================================================================== */}
      <nav className="sticky top-0 z-40 bg-white/95 backdrop-blur-md text-slate-900 border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            
            {/* Logo */}
            <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('home')}>
              <DynamicLogo
                logoIcon={platformBranding?.logoIcon}
                logoUrl={platformBranding?.logoUrl}
                brandName={brandName}
                tagline={tagline}
                size="md"
                dark={false}
              />
            </div>

            {/* Desktop Navigation Links */}
            <div className="hidden xl:flex items-center space-x-1 text-xs font-bold">
              <button
                onClick={() => setActiveTab('home')}
                className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'home' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
                }`}
              >
                Home
              </button>
              <button
                onClick={() => setActiveTab('readiness')}
                className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'readiness' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
                }`}
              >
                Readiness Calculator
              </button>
              <button
                onClick={() => setActiveTab('planner')}
                className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'planner' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
                }`}
              >
                AI Planner
              </button>
              <button
                onClick={() => setActiveTab('services')}
                className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'services' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
                }`}
              >
                Services
              </button>
              <button
                onClick={() => setActiveTab('case-studies')}
                className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'case-studies' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
                }`}
              >
                Success Stories
              </button>
              <button
                onClick={() => setActiveTab('pricing')}
                className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'pricing' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
                }`}
              >
                Pricing
              </button>
              <button
                onClick={() => setActiveTab('blog')}
                className={`px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'blog' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
                }`}
              >
                Political Blog
              </button>
              <button
                onClick={() => setActiveTab('citizen')}
                className={`px-2.5 py-2 rounded-lg transition-colors flex items-center space-x-1 cursor-pointer ${
                  activeTab === 'citizen' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-700 hover:text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-emerald-600 group-hover:text-emerald-700" />
                <span>Citizen Portal</span>
              </button>
            </div>

            {/* Header Right Action Buttons */}
            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => openOnboardingModal(heroElectionType, 'Premium')}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-black shadow-md transition-all cursor-pointer flex items-center space-x-1.5 transform hover:-translate-y-0.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Get Campaign Proposal</span>
              </button>

              <button
                onClick={() => openAuthModal && openAuthModal('candidate-signin')}
                className="hidden sm:inline-flex px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-xs cursor-pointer items-center space-x-1"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>

              <button
                onClick={() => openAuthModal && openAuthModal('system')}
                className="hidden md:inline-flex px-2.5 py-2 rounded-xl text-slate-700 hover:text-slate-900 text-[11px] font-semibold transition-colors border border-slate-200 hover:border-slate-400 cursor-pointer"
              >
                System Login
              </button>

              {/* Mobile Hamburger */}
              <div className="xl:hidden flex items-center">
                <button
                  onClick={() => setIsNavMobileOpen(!isNavMobileOpen)}
                  className="p-2 rounded-lg text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                  aria-label="Toggle Navigation"
                >
                  {isNavMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
              </div>
            </div>

          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {isNavMobileOpen && (
          <div className="xl:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-5 space-y-1.5 text-xs font-bold animate-in fade-in duration-200 shadow-lg">
            <button
              onClick={() => { setActiveTab('home'); setIsNavMobileOpen(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg ${activeTab === 'home' ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
            >
              Home Page
            </button>
            <button
              onClick={() => { setActiveTab('readiness'); setIsNavMobileOpen(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg ${activeTab === 'readiness' ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
            >
              Readiness Calculator
            </button>
            <button
              onClick={() => { setActiveTab('planner'); setIsNavMobileOpen(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg ${activeTab === 'planner' ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
            >
              AI Campaign Planner
            </button>
            <button
              onClick={() => { setActiveTab('services'); setIsNavMobileOpen(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg ${activeTab === 'services' ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
            >
              Services Catalog
            </button>
            <button
              onClick={() => { setActiveTab('case-studies'); setIsNavMobileOpen(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg ${activeTab === 'case-studies' ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
            >
              Success Stories
            </button>
            <button
              onClick={() => { setActiveTab('pricing'); setIsNavMobileOpen(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg ${activeTab === 'pricing' ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
            >
              Pricing
            </button>
            <button
              onClick={() => { setActiveTab('blog'); setIsNavMobileOpen(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg ${activeTab === 'blog' ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
            >
              Political Blog
            </button>
            <button
              onClick={() => { setActiveTab('citizen'); setIsNavMobileOpen(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center space-x-1.5 ${activeTab === 'citizen' ? 'bg-emerald-600 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
            >
              <Users className="w-4 h-4 text-emerald-600" />
              <span>Citizen Portal</span>
            </button>
            <button
              onClick={() => { setActiveTab('contact'); setIsNavMobileOpen(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg ${activeTab === 'contact' ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
            >
              Contact Us
            </button>

            <div className="pt-2 border-t border-slate-200 space-y-2">
              <button
                onClick={() => { setIsNavMobileOpen(false); openOnboardingModal(heroElectionType); }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-extrabold flex items-center justify-center space-x-2 shadow-xs cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Get Campaign Proposal</span>
              </button>
              <button
                onClick={() => { setIsNavMobileOpen(false); openAuthModal && openAuthModal('candidate-signin'); }}
                className="w-full py-2 rounded-xl bg-blue-600 text-white font-bold flex items-center justify-center space-x-2 cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                <span>Candidate Sign In / Sign Up</span>
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* ======================================================================== */}
      {/* MAIN CONTENT AREA BY TAB                                                 */}
      {/* ======================================================================== */}
      <main className="flex-1">

        {/* ------------------------------------------------------------------------ */}
        {/* SECTION 2.1: HOME PAGE                                                   */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'home' && (
          <div className="space-y-12 animate-in fade-in duration-300">
            
            {/* PREMIUM HERO SECTION COMPONENT (SAFFRON, BLUE & WHITE THEME) */}
            <HeroSection
              activeHeroPreset={activeHeroPreset}
              onOpenOnboarding={(type, tier) => openOnboardingModal(type, tier)}
              onCalculateReadiness={() => setActiveTab('readiness')}
            />

            {/* QUICK TOOL LAUNCHPAD - Positioned directly below Booth War Room Captain-level mapping */}
            <section className="bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 text-white py-10 border-y border-slate-800">
              <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                <div className="text-center max-w-xl mx-auto space-y-2">
                  <h3 className="text-2xl font-black">Explore Interactive Campaign Tools</h3>
                  <p className="text-xs text-slate-300">Test our election engines directly in your browser.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    onClick={() => setActiveTab('readiness')}
                    className="p-5 bg-white/10 hover:bg-white/15 border border-white/20 rounded-2xl text-left space-y-2 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-amber-400 font-bold text-sm">
                      <span>Readiness Calculator</span>
                      <Gauge className="w-5 h-5" />
                    </div>
                    <p className="text-xs text-slate-300">Audit your campaign readiness across 5 strategic pillars.</p>
                  </button>

                  <button
                    onClick={() => setActiveTab('planner')}
                    className="p-5 bg-white/10 hover:bg-white/15 border border-white/20 rounded-2xl text-left space-y-2 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-emerald-400 font-bold text-sm">
                      <span>AI Campaign Planner</span>
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <p className="text-xs text-slate-300">Generate a 4-week victory roadmap and budget allocation.</p>
                  </button>
                </div>
              </div>
            </section>

            {/* KEY STATS BAR */}
            <section className="py-8 bg-white border-y border-slate-200 shadow-xs">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
                  <div className="p-3">
                    <div className="text-3xl sm:text-4xl font-black text-slate-900">250,000+</div>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">Active Volunteers</div>
                  </div>
                  <div className="p-3">
                    <div className="text-3xl sm:text-4xl font-black text-blue-600">12,500+</div>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">Polling Booths Covered</div>
                  </div>
                  <div className="p-3">
                    <div className="text-3xl sm:text-4xl font-black text-amber-600">45M+</div>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">Voters Reached</div>
                  </div>
                  <div className="p-3">
                    <div className="text-3xl sm:text-4xl font-black text-emerald-600">88%</div>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">Electoral Win Impact</div>
                  </div>
                </div>
              </div>
            </section>

            {/* FEATURE HIGHLIGHTS */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="text-center max-w-2xl mx-auto">
                <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-extrabold uppercase tracking-wider">
                  Core Political Intelligence
                </span>
                <h2 className="text-3xl font-black text-slate-900 mt-2">Built for Winning Indian Elections</h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Everything a political candidate needs from booth management to AI rally speech generation.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                    <BarChart3 className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900">Booth-Level Intelligence</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Map turnout history, voter demographics, and swing margin projections for every polling station in your constituency.
                  </p>
                </div>

                <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900">AI Rally Speech Engine</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Generate rally speeches, press releases, and social slogans tailored specifically to local ward issues and dialects.
                  </p>
                </div>

                <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900">ECI Compliance & War Room</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Automated expense tracking, legal compliance flags, and real-time GPS volunteer dispatch for field canvassing.
                  </p>
                </div>
              </div>
            </section>

            {/* INTERACTIVE ELECTION READINESS CALCULATOR (FEATURED ON HOME PAGE) */}
            <section className="py-12 bg-slate-50/70 border-t border-slate-200">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                <ElectionReadinessCalculator
                  onOpenOnboarding={(type, tier) => openOnboardingModal(type, tier)}
                />
              </div>
            </section>

          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* SECTION 2.2: ELECTION READINESS CALCULATOR                               */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'readiness' && (
          <div className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <ElectionReadinessCalculator
              onOpenOnboarding={(type, tier) => openOnboardingModal(type, tier)}
            />

            <div className="pt-6 border-t border-slate-200">
              <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-amber-600" />
                <span>Deep 5-Pillar Electoral Audit Engine & Historical Reports</span>
              </h3>
              <ReadinessEngine />
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* SECTION 2.3: CONSTITUENCY INTELLIGENCE (AUTHENTICATED ONLY)             */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'constituency' && (
          <div className="py-12 max-w-3xl mx-auto px-4 text-center space-y-6">
            <div className="p-8 bg-white rounded-3xl border border-slate-200 shadow-md space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-black text-slate-900">Restricted Interface</h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                Constituency Intelligence Engine access is restricted to authenticated candidates, campaign managers, and authorized system users.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={() => openAuthModal && openAuthModal('candidate-signin')}
                  className="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all cursor-pointer"
                >
                  Candidate Sign In / Sign Up
                </button>
                <button
                  onClick={() => setActiveTab('home')}
                  className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all cursor-pointer"
                >
                  Return to Home
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* SECTION 2.4: AI CAMPAIGN PLANNER                                         */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'planner' && (
          <div className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-black uppercase tracking-wider">
                  Section 2.4 • Generative AI Strategy Blueprint
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">AI Campaign Planner</h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Input your budget, election type, and state to generate a 4-week timeline, budget allocation, and weekly action items.
                </p>
              </div>
              <button
                onClick={() => openOnboardingModal(heroElectionType, 'Premium')}
                className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-extrabold rounded-2xl text-xs shadow-md transition-all flex items-center space-x-2 shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Save Lead & Get Full Plan</span>
              </button>
            </div>

            <AiCampaignPlanner />
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* SECTION 2.5: SERVICES PAGE                                               */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'services' && (
          <div className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <ServicesCatalog onInquirySubmitted={(data) => openOnboardingModal(heroElectionType, 'Premium')} />
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* SECTION 2.6: SUCCESS STORIES                                             */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'case-studies' && (
          <div className="py-12 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-300">
            <div className="text-center max-w-2xl mx-auto">
              <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-black uppercase tracking-wider">
                Section 2.6 • Proven Electoral Outcomes
              </span>
              <h2 className="text-3xl font-black text-slate-900 mt-2">Candidate Success Stories</h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Real election outcomes powered by AI constituency intelligence across Assembly, Municipal & Lok Sabha seats.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex justify-center space-x-2 text-xs font-bold">
              {['All', 'Assembly', 'Municipal', 'Lok Sabha', 'Panchayat'].map((tag) => (
                <button
                  key={tag}
                  onClick={() => setCaseStudyFilter(tag)}
                  className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                    caseStudyFilter === tag
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            {/* Case Study Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredCaseStudies.map((cs) => (
                <div key={cs.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-extrabold border border-blue-200">
                      {cs.electionType} Election
                    </span>
                    <span className="text-xs font-bold text-slate-500">{cs.party}</span>
                  </div>

                  <h3 className="text-xl font-black text-slate-900">{cs.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">{cs.summary}</p>

                  <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="text-[10px] text-slate-500 font-bold uppercase">Population</div>
                      <div className="font-extrabold text-slate-900 mt-0.5">{cs.population}</div>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="text-[10px] text-slate-500 font-bold uppercase">Voters Reached</div>
                      <div className="font-extrabold text-blue-700 mt-0.5">{cs.votersReached}</div>
                    </div>
                  </div>

                  <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center justify-between">
                    <span>🏆 Outcome Result:</span>
                    <span className="text-emerald-700 font-black">{cs.result}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* SECTION 2.7: PRICING PAGE                                                */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'pricing' && (
          <div className="py-12 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 animate-in fade-in duration-300">
            <div className="text-center max-w-2xl mx-auto">
              <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-black uppercase tracking-wider">
                Section 2.7 • Transparent Plans
              </span>
              <h2 className="text-3xl font-black text-slate-900 mt-2">Campaign Pricing Tiers</h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Select the right war room setup for your Municipal Ward, State Assembly, or Lok Sabha campaign.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Basic Tier */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <span className="text-[10px] font-extrabold uppercase bg-slate-100 text-slate-700 px-3 py-1 rounded-full">
                    Municipal / Ward Level
                  </span>
                  <h3 className="text-xl font-black text-slate-900">Basic Ward Plan</h3>
                  <div className="text-3xl font-black text-slate-900">
                    ₹ 25,000 <span className="text-xs font-medium text-slate-500">/ campaign</span>
                  </div>
                  <p className="text-xs text-slate-500">Ideal for Municipal Ward & Panchayat elections.</p>

                  <ul className="space-y-2.5 pt-2 text-xs font-medium text-slate-700">
                    <li className="flex items-center space-x-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /><span>Up to 10 Polling Booths</span></li>
                    <li className="flex items-center space-x-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /><span>100 AI Speeches & Social Posts</span></li>
                    <li className="flex items-center space-x-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /><span>5 Volunteer App Logins</span></li>
                  </ul>
                </div>

                <button
                  onClick={() => openOnboardingModal('Municipal', 'Basic')}
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl text-xs transition-colors cursor-pointer"
                >
                  Request Basic Proposal
                </button>
              </div>

              {/* Premium Tier (Featured) */}
              <div className="bg-slate-900 text-white p-6 rounded-3xl border-2 border-amber-400 shadow-xl flex flex-col justify-between space-y-6 relative">
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-500 to-orange-600 text-white px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-md">
                  Most Popular
                </span>

                <div className="space-y-4">
                  <span className="text-[10px] font-extrabold uppercase bg-amber-500/20 text-amber-300 px-3 py-1 rounded-full border border-amber-400/40">
                    Vidhan Sabha (Assembly)
                  </span>
                  <h3 className="text-xl font-black text-white">Assembly Premium Plan</h3>
                  <div className="text-3xl font-black text-white">
                    ₹ 95,000 <span className="text-xs font-medium text-slate-400">/ campaign</span>
                  </div>
                  <p className="text-xs text-slate-300">Complete AI War Room, volunteer GPS dispatch & readiness auditor.</p>

                  <ul className="space-y-2.5 pt-2 text-xs font-medium text-slate-200">
                    <li className="flex items-center space-x-2"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /><span>Full Constituency Booth Coverage (250+ Booths)</span></li>
                    <li className="flex items-center space-x-2"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /><span>Unlimited AI Rally Speeches & Social Generator</span></li>
                    <li className="flex items-center space-x-2"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /><span>50 Volunteer Captain Logins</span></li>
                    <li className="flex items-center space-x-2"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /><span>Readiness Audit & CRM Integration</span></li>
                  </ul>
                </div>

                <button
                  onClick={() => openOnboardingModal('Assembly', 'Premium')}
                  className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-black rounded-2xl text-xs shadow-lg transition-all cursor-pointer"
                >
                  Request Assembly Proposal
                </button>
              </div>

              {/* Enterprise / War Room Tier */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <span className="text-[10px] font-extrabold uppercase bg-purple-100 text-purple-800 px-3 py-1 rounded-full">
                    Lok Sabha / Party Command
                  </span>
                  <h3 className="text-xl font-black text-slate-900">War Room Command Plan</h3>
                  <div className="text-3xl font-black text-slate-900">
                    Custom Quote <span className="text-xs font-medium text-slate-500">/ multi-seat</span>
                  </div>
                  <p className="text-xs text-slate-500">Full party command suite across parliamentary constituencies.</p>

                  <ul className="space-y-2.5 pt-2 text-xs font-medium text-slate-700">
                    <li className="flex items-center space-x-2"><CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" /><span>Multi-Assembly Central Command Center</span></li>
                    <li className="flex items-center space-x-2"><CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" /><span>Dedicated Field Strategy Director</span></li>
                    <li className="flex items-center space-x-2"><CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" /><span>Custom API & WhatsApp Broadcast Engine</span></li>
                  </ul>
                </div>

                <button
                  onClick={() => openOnboardingModal('Lok Sabha', 'War Room')}
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl text-xs transition-colors cursor-pointer"
                >
                  Request War Room Consultation
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* SECTION 2.8: BLOG (SEO ENGINE)                                           */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'blog' && (
          <div className="py-12 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-300">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-black uppercase tracking-wider">
                Section 2.8 • Political Strategy Insights
              </span>
              <h2 className="text-3xl font-black text-slate-900">Electoral Intelligence & Strategy Blog</h2>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                Expert analysis on booth management, micro-targeting, ECI rules, and modern election technology.
              </p>
            </div>

            {/* Search & Categories Filter */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search articles or tags..."
                  value={blogSearch}
                  onChange={(e) => setBlogSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex flex-wrap gap-2 text-xs font-bold">
                {['All', 'Election Strategy', 'Booth Management', 'Digital Campaigning', 'Legal Rules'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setBlogCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                      blogCategory === cat
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Articles Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredArticles.map((art) => (
                <article
                  key={art.id}
                  onClick={() => setSelectedArticleModal(art)}
                  className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
                        {art.category}
                      </span>
                      <span className="text-slate-400">{art.date} • {art.readTime}</span>
                    </div>

                    <h3 className="text-lg font-extrabold text-slate-900 leading-snug">{art.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{art.excerpt}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-bold text-blue-600">
                    <span>{art.tag}</span>
                    <span className="flex items-center space-x-1 hover:underline">
                      <span>Read Article</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </article>
              ))}
            </div>

            {/* Modal for viewing Article */}
            {selectedArticleModal && (
              <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full p-6 sm:p-8 space-y-4 shadow-2xl relative animate-in zoom-in-95 duration-200">
                  <button
                    onClick={() => setSelectedArticleModal(null)}
                    className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">{selectedArticleModal.category}</span>
                  <h2 className="text-2xl font-black text-slate-900">{selectedArticleModal.title}</h2>
                  <p className="text-xs text-slate-400">{selectedArticleModal.date} • {selectedArticleModal.readTime}</p>

                  <div className="text-xs text-slate-700 whitespace-pre-line leading-relaxed border-t border-slate-100 pt-4 font-medium">
                    {selectedArticleModal.content}
                  </div>

                  <div className="pt-4 border-t border-slate-200 flex justify-end">
                    <button
                      onClick={() => setSelectedArticleModal(null)}
                      className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer"
                    >
                      Close Article
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* CANDIDATE PUBLIC PROFILE PREVIEW                                         */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'profile' && (
          <div className="py-8 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <CandidatePublicProfile isPreview={true} />
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* CITIZEN PORTAL                                                           */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'citizen' && (
          <div className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-300">
            <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-8 rounded-3xl shadow-md space-y-2">
              <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-full text-xs font-bold border border-emerald-400/30">
                Public Engagement Portal
              </span>
              <h2 className="text-3xl font-black">Citizen Services & Booth Finder</h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Search your polling booth location or report local ward issues directly to candidate campaign officers.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Voter Booth Lookup Tool */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-lg font-extrabold text-slate-900 flex items-center space-x-2">
                    <Search className="w-5 h-5 text-emerald-600" />
                    <span>Polling Booth Locator</span>
                  </h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                    allowPublicBoothSearch ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-slate-100 text-slate-600 border-slate-300'
                  }`}>
                    {allowPublicBoothSearch ? 'SuperAdmin Allowed' : 'Disabled'}
                  </span>
                </div>

                {!allowPublicBoothSearch ? (
                  <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-3">
                    <div className="w-10 h-10 bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center mx-auto">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900">Polling Booth Search Disabled</h4>
                      <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                        Public voter booth lookup (by EPIC No or Name) is currently turned off by System Administration in Platform Settings.
                      </p>
                    </div>
                    <span className="inline-block px-2.5 py-1 bg-amber-100 text-amber-900 font-bold text-[10px] rounded-full">
                      System Setting: Find Polling Booth (by EPIC No) Disabled
                    </span>
                  </div>
                ) : (
                  <>
                    <form onSubmit={handleVoterSearch} className="space-y-3 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Voter Name (or partial name)
                        </label>
                        <input
                          type="text"
                          value={voterQuery}
                          onChange={(e) => setVoterQuery(e.target.value)}
                          placeholder="e.g. Rajesh Kumar Verma or Ananya"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-emerald-500 outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1 flex justify-between items-center">
                          <span>EPIC Card No. / Voter ID No. (Optional)</span>
                          <span className="text-[10px] text-slate-400 font-mono">e.g. UP/54/218/100001</span>
                        </label>
                        <input
                          type="text"
                          value={epicNoQuery}
                          onChange={(e) => setEpicNoQuery(e.target.value)}
                          placeholder="e.g. UP/54/218/100001 or CARD-UP-100001"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase text-emerald-950 font-bold focus:ring-2 focus:ring-emerald-500 outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Assembly Constituency Filter (Optional)
                        </label>
                        <select
                          value={assemblyFilter}
                          onChange={(e) => setAssemblyFilter(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-emerald-500 outline-hidden"
                        >
                          <option value="All">All Constituencies (Varanasi / State)</option>
                          <option value="Varanasi Cantt Assembly 388">Varanasi Cantt Assembly 388</option>
                          <option value="Varanasi South Assembly 389">Varanasi South Assembly 389</option>
                          <option value="Varanasi North Assembly 387">Varanasi North Assembly 387</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        disabled={isSearchingBooth}
                        className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                      >
                        <Search className="w-4 h-4" />
                        <span>{isSearchingBooth ? 'Locating ECI Roll Data...' : 'Search Polling Booth (by EPIC No / Name)'}</span>
                      </button>
                    </form>

                    {searchResult && (
                      searchResult.found ? (
                        <div className="space-y-3 pt-2">
                          <div className="text-[11px] font-bold text-emerald-900 flex items-center justify-between px-1">
                            <span>Found {searchResult.matches.length} ECI Registered Elector Record{searchResult.matches.length > 1 ? 's' : ''}</span>
                            <span className="text-slate-500 font-normal">Active ECI Electoral Roll</span>
                          </div>

                          {searchResult.matches.map((resItem, idx) => (
                            <div key={idx} className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl space-y-3 text-xs text-slate-800 animate-in fade-in duration-200">
                              <div className="flex justify-between items-center border-b border-emerald-200 pb-2">
                                <span className="font-extrabold text-emerald-900 flex items-center space-x-1">
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                  <span>ECI Elector Record</span>
                                </span>
                                <span className="px-2 py-0.5 bg-emerald-200 text-emerald-900 rounded font-mono font-black text-[10px]">
                                  {resItem.epicNo}
                                </span>
                              </div>

                              <div className="grid grid-cols-2 gap-2 text-[11px]">
                                <div><span className="text-slate-500 block">Elector Name:</span> <strong className="text-slate-900 font-extrabold">{resItem.name}</strong></div>
                                <div><span className="text-slate-500 block">Gender / Category:</span> <strong className="text-slate-900 font-bold">{resItem.genderAge}</strong></div>
                                <div><span className="text-slate-500 block">Constituency:</span> <strong className="text-slate-900 font-bold">{resItem.constituency}</strong></div>
                                <div><span className="text-slate-500 block">Ward & Serial No:</span> <strong className="text-slate-900 font-bold">{resItem.ward} (#Serial {resItem.serialNo})</strong></div>
                              </div>

                              <div className="p-2.5 bg-white rounded-xl border border-emerald-200 space-y-1">
                                <span className="text-emerald-900 font-extrabold flex items-center space-x-1 text-[11px]">
                                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Assigned Booth: {resItem.boothNo}</span>
                                </span>
                                <p className="text-[10px] text-slate-600 pl-4">{resItem.pollingStationAddress}</p>
                              </div>

                              <div className="flex gap-2 pt-1">
                                <a
                                  href={resItem.googleMapsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex-1 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-[11px] flex items-center justify-center space-x-1 shadow-xs"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>Get Directions</span>
                                </a>

                                <button
                                  type="button"
                                  onClick={() => {
                                    alert(`Downloading ECI Digital Voter Slip for ${resItem.name} (EPIC: ${resItem.epicNo})`);
                                  }}
                                  className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-[11px] flex items-center justify-center space-x-1 cursor-pointer"
                                >
                                  <Download className="w-3 h-3" />
                                  <span>Voter Slip</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl space-y-2 text-xs text-amber-950 animate-in fade-in duration-200">
                          <div className="flex items-center space-x-2 text-amber-800 font-extrabold">
                            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>No ECI Elector Record Found</span>
                          </div>
                          <p className="text-[11px] text-amber-900">
                            No active voter record matching <strong>"{searchResult.searchQuery}"</strong> was found in the ECI Electoral Roll database.
                          </p>
                          <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200 text-[10px] text-slate-600 space-y-1">
                            <span className="font-bold text-slate-800 block">💡 Tips to find your Polling Booth:</span>
                            <ul className="list-disc pl-4 space-y-0.5">
                              <li>Verify the spelling of the elector's full or partial name.</li>
                              <li>Enter the exact 10-digit EPIC Card Number (e.g. <code>UP/54/218/142760</code>).</li>
                              <li>Select 'All Constituencies' or check another Assembly Constituency filter.</li>
                            </ul>
                          </div>
                        </div>
                      )
                    )}
                  </>
                )}
              </div>

              {/* Citizen Issue Submission */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center space-x-2">
                  <MessageSquare className="w-5 h-5 text-blue-600" />
                  <span>Report Ward Grievance</span>
                </h3>

                {issueSubmitted ? (
                  <div className="p-4 bg-blue-50 border border-blue-200 text-blue-900 rounded-2xl text-xs font-bold text-center">
                    👍 Ward issue logged! Thank you for participating in civic governance.
                  </div>
                ) : (
                  <form onSubmit={handleIssueSubmit} className="space-y-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Issue Category</label>
                      <select
                        value={issueForm.category}
                        onChange={(e) => setIssueForm({ ...issueForm, category: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                      >
                        <option value="Roads & Lighting">Roads & Street Lighting</option>
                        <option value="Water Supply">Water Supply & Drainage</option>
                        <option value="Public Sanitation">Public Sanitation & Waste</option>
                        <option value="Healthcare Facilities">Healthcare & Dispensary</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Location / Ward</label>
                      <input
                        type="text"
                        required
                        value={issueForm.location}
                        onChange={(e) => setIssueForm({ ...issueForm, location: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Issue Description</label>
                      <textarea
                        rows={3}
                        required
                        placeholder="Describe the issue..."
                        value={issueForm.description}
                        onChange={(e) => setIssueForm({ ...issueForm, description: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-colors cursor-pointer"
                    >
                      Submit Ward Grievance
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* CONTACT US PAGE                                                          */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'contact' && (
          <div className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-300">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <h2 className="text-3xl font-black text-slate-900">Get in Touch</h2>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                Our political technology specialists are available to consult on your constituency election plan.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 bg-white rounded-3xl border border-slate-200 text-center space-y-2 shadow-xs">
                <Mail className="w-6 h-6 text-blue-600 mx-auto" />
                <h3 className="font-bold text-slate-900 text-sm">Email Consultation</h3>
                <p className="text-xs text-slate-500">{email}</p>
              </div>

              <div className="p-6 bg-white rounded-3xl border border-slate-200 text-center space-y-2 shadow-xs">
                <Phone className="w-6 h-6 text-emerald-600 mx-auto" />
                <h3 className="font-bold text-slate-900 text-sm">Campaign Helpline</h3>
                <p className="text-xs text-slate-500">{phone}</p>
              </div>

              <div className="p-6 bg-white rounded-3xl border border-slate-200 text-center space-y-2 shadow-xs">
                <Building className="w-6 h-6 text-amber-600 mx-auto" />
                <h3 className="font-bold text-slate-900 text-sm">War Room Headquarters</h3>
                <p className="text-xs text-slate-500">New Delhi & Varanasi, India</p>
              </div>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 max-w-xl mx-auto shadow-xs">
              <h3 className="text-lg font-black text-slate-900 mb-4 text-center">Send Us an Inquiry</h3>
              
              {demoSubmitted ? (
                <div className="p-6 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <h4 className="font-bold text-sm">Inquiry Stored as Lead!</h4>
                  <p className="text-xs text-emerald-700">Thank you, {demoForm.name}. A campaign strategist will call you shortly.</p>
                </div>
              ) : (
                <form onSubmit={handleDemoSubmit} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rajesh Sharma"
                      value={demoForm.name}
                      onChange={(e) => setDemoForm({ ...demoForm, name: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={demoForm.phone}
                      onChange={(e) => setDemoForm({ ...demoForm, phone: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Message / Requirements</label>
                    <textarea
                      rows={3}
                      placeholder="Tell us about your campaign..."
                      value={demoForm.message}
                      onChange={(e) => setDemoForm({ ...demoForm, message: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-colors flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send Inquiry & Store Lead</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

      </main>

      {/* ======================================================================== */}
      {/* CANDIDATE ONBOARDING FORM MODAL (SECTION 2.9)                             */}
      {/* ======================================================================== */}
      {showOnboardingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-start justify-center p-3 sm:p-4 pt-4 sm:pt-6 overflow-y-auto">
          <div className="relative w-full max-w-2xl my-2 sm:my-4 animate-in fade-in zoom-in-95">
            <CandidateOnboardingForm
              initialElectionType={selectedElectionType}
              initialTier={selectedPricingTier}
              onClose={() => setShowOnboardingModal(false)}
              onSuccess={(lead) => {
                console.log('Lead created:', lead);
              }}
            />
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* PUBLIC FOOTER WITH BRANDING & COMPLIANCE BADGES                          */}
      {/* ======================================================================== */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800 text-xs mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <DynamicLogo
              logoIcon={platformBranding?.logoIcon}
              logoUrl={platformBranding?.logoUrl}
              brandName={brandName}
              tagline={tagline}
              size="md"
              dark={true}
            />
            <div className="text-[10px] text-slate-500 pt-1">
              ECI Model Code of Conduct Engine v2026.1
            </div>
          </div>

          <div>
            <h4 className="text-white font-bold mb-3 text-xs uppercase tracking-wider">Public Navigation</h4>
            <ul className="space-y-2 text-[11px]">
              <li><button onClick={() => setActiveTab('home')} className="hover:text-white transition-colors cursor-pointer">Home Page</button></li>
              <li><button onClick={() => setActiveTab('readiness')} className="hover:text-white transition-colors cursor-pointer">Readiness Calculator</button></li>
              <li><button onClick={() => setActiveTab('planner')} className="hover:text-white transition-colors cursor-pointer">AI Campaign Planner</button></li>
              <li><button onClick={() => setActiveTab('services')} className="hover:text-white transition-colors cursor-pointer">Services Catalog</button></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-3 text-xs uppercase tracking-wider">Campaign Onboarding</h4>
            <ul className="space-y-2 text-[11px]">
              <li>
                <button
                  onClick={() => openOnboardingModal('Assembly')}
                  className="text-amber-400 hover:underline font-bold cursor-pointer"
                >
                  ⚡ Start Candidate Onboarding Form
                </button>
              </li>
              <li>
                <button
                  onClick={() => openAuthModal && openAuthModal('candidate-signin')}
                  className="text-blue-400 hover:underline font-bold cursor-pointer"
                >
                  Candidate Sign In / Sign Up
                </button>
              </li>
              <li>
                <button
                  onClick={() => openAuthModal && openAuthModal('system')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  System Login (Admin & Volunteer)
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-3 text-xs uppercase tracking-wider">Security & Compliance</h4>
            <ul className="space-y-2 text-[11px]">
              <li className="flex items-center space-x-1.5 text-emerald-400 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>ECI Guidelines Compliant</span>
              </li>
              <li><span className="text-slate-400">AES-256 Voter Data Encryption</span></li>
              <li><span className="text-slate-400">ISO 27001 Security Standard</span></li>
            </ul>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 mt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500">
          <p>© 2026 {brandName}. All rights reserved. Empowering Democratic Elections.</p>
          <p className="mt-2 sm:mt-0 font-mono">Dynamic Logo & Role-Based Control System</p>
        </div>
      </footer>

    </div>
  );
};

export default PublicLandingPage;
