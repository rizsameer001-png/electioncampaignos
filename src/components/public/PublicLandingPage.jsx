import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { DynamicLogo } from '../common/DynamicLogo.jsx';
import { ServicesCatalog } from './ServicesCatalog.jsx';
import { CandidatePublicProfile } from './CandidatePublicProfile.jsx';
import { CandidateOnboardingForm } from './CandidateOnboardingForm.jsx';
import { ReadinessEngine } from '../readiness/ReadinessEngine.jsx';
import ConstituencyIntelModule from '../constituency/ConstituencyIntelModule.jsx';
import { AiCampaignPlanner } from '../planner/AiCampaignPlanner.jsx';
import { HeroSection } from './HeroSection.jsx';
import { AboutPage } from './AboutPage.jsx';
import { PublicPolicyPage } from './PublicPolicyPage.jsx';
import { ElectionReadinessCalculator } from './ElectionReadinessCalculator.jsx';
import { AdvisersSection } from './AdvisersSection.jsx';
import { MediaPartnersSection } from './MediaPartnersSection.jsx';
import { TestimonialsSection } from './TestimonialsSection.jsx';
import { MediaLogosStrip } from './MediaLogosStrip.jsx';
import { SiteContactTopbar } from './SiteContactTopbar.jsx';
import { PublicElectionCalendar } from './PublicElectionCalendar.jsx';
import { fetchVotersPaginated } from '../../services/voterService.js';
import VoterSlipModal from '../voters/VoterSlipModal.jsx';
import {
  PUBLIC_VIEW_TO_TAB,
  PUBLIC_TAB_TO_VIEW,
  resolvePublicRouteFromPath,
  getPathForPublicTab,
  normalizePolicySlug,
  CANONICAL_BASE_URL
} from '../../config/publicRoutes.js';
import {
  getStoredBlogs,
  fetchBlogsApi,
  fetchPublicBlogsApi,
  fetchPublicBlogBySlugApi,
  getStoredPolicies,
  fetchPoliciesApi,
  getStoredFaqs,
  fetchFaqsApi,
  getStoredPagesConfig,
  getStoredAdvisers,
  fetchAdvisersApi,
  getStoredMediaPartners,
  fetchMediaPartnersApi,
  getStoredTestimonials,
  fetchTestimonialsApi,
  getStoredServices,
  fetchServicesApi,
  fetchPublicServicesApi,
  fetchPublicServiceBySlugApi,
  fetchPublicSuccessStoriesApi,
  fetchAboutSettingsApi
} from '../../services/cmsService.js';
import {
  submitContactMessage,
  subscribeToNewsletter
} from '../../services/contactAndSubscriptionService.js';
import { submitWardGrievance } from '../../services/grievanceService.js';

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
  Megaphone,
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
  AlertCircle,
  Copy,
  Calendar,
  Clock,
  User,
  Compass,
  Building2,
  FileCheck2,
  Smartphone
} from 'lucide-react';

export const PublicLandingPage = ({
  activeView,
  onNavigateView,
  onStartCampaign,
  onRequestDemo,
  activeSection: propSection,
  onSelectSection,
  openAuthModal: propOpenAuthModal
}) => {
  const { platformBranding, openAuthModal: contextOpenAuthModal } = useAuth();
  const openAuthModal = propOpenAuthModal || contextOpenAuthModal;

  const [aboutSlug, setAboutSlug] = useState('about');
  const [publicPagesConfig, setPublicPagesConfig] = useState(() => getStoredPagesConfig());

  const [internalSection, setInternalSection] = useState(() => {
    if (typeof window !== 'undefined') {
      const resolved = resolvePublicRouteFromPath(window.location.pathname);
      if (resolved?.tab) return resolved.tab;
    }
    if (activeView && PUBLIC_VIEW_TO_TAB[activeView]) {
      return PUBLIC_VIEW_TO_TAB[activeView];
    }
    return 'home';
  });

  const [currentBlogSlug, setCurrentBlogSlug] = useState(() => {
    if (typeof window !== 'undefined') {
      const resolved = resolvePublicRouteFromPath(window.location.pathname);
      if (resolved?.tab === 'blog-detail' && resolved.slug) return resolved.slug;
    }
    return null;
  });

  const [currentBlogDetail, setCurrentBlogDetail] = useState(null);
  const [blogLoading, setBlogLoading] = useState(false);
  const [blogError, setBlogError] = useState(null);

  const [currentServiceSlug, setCurrentServiceSlug] = useState(() => {
    if (typeof window !== 'undefined') {
      const resolved = resolvePublicRouteFromPath(window.location.pathname);
      if (resolved?.tab === 'service-detail' && resolved.slug) return resolved.slug;
    }
    return null;
  });

  const [currentServiceDetail, setCurrentServiceDetail] = useState(null);
  const [serviceLoading, setServiceLoading] = useState(false);
  const [serviceError, setServiceError] = useState(null);

  const [currentPolicySlug, setCurrentPolicySlug] = useState(() => {
    if (typeof window !== 'undefined') {
      const resolved = resolvePublicRouteFromPath(window.location.pathname);
      if (resolved?.slug && ['privacy-policy', 'cookies-policy', 'terms-and-conditions'].includes(resolved.tab)) {
        return resolved.slug;
      }
    }
    if (['privacy-policy', 'cookies-policy', 'terms-and-conditions'].includes(activeView)) {
      return activeView;
    }
    return null;
  });

  // Synchronize internalSection & dynamic slugs whenever activeView changes from parent router or popstate
  useEffect(() => {
    if (!activeView || !PUBLIC_VIEW_TO_TAB[activeView]) return;
    const mappedTab = PUBLIC_VIEW_TO_TAB[activeView];
    setInternalSection(mappedTab);

    if (typeof window !== 'undefined') {
      const resolved = resolvePublicRouteFromPath(window.location.pathname, aboutSlug);
      if (mappedTab === 'blog-detail' && resolved?.tab === 'blog-detail' && resolved.slug) {
        setCurrentBlogSlug(resolved.slug);
      } else if (mappedTab !== 'blog-detail') {
        setCurrentBlogSlug(null);
        setCurrentBlogDetail(null);
      }

      if (mappedTab === 'service-detail' && resolved?.tab === 'service-detail' && resolved.slug) {
        setCurrentServiceSlug(resolved.slug);
      } else if (mappedTab !== 'service-detail') {
        setCurrentServiceSlug(null);
        setCurrentServiceDetail(null);
      }

      if (['privacy-policy', 'cookies-policy', 'terms-and-conditions'].includes(mappedTab)) {
        setCurrentPolicySlug(mappedTab);
      }
    }
  }, [activeView, aboutSlug]);

  useEffect(() => {
    let isMounted = true;
    fetchAboutSettingsApi().then(data => {
      if (isMounted && data?.slug) {
        setAboutSlug(data.slug);
        if (typeof window !== 'undefined') {
          const rawPath = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
          if (rawPath === data.slug.toLowerCase() || rawPath === 'about') {
            setInternalSection('about');
            if (onNavigateView && activeView !== 'public-about') {
              onNavigateView('public-about', `/${data.slug}`);
            }
          }
        }
      }
    });

    fetch('/api/cms/public-pages')
      .then(res => (res.ok ? res.json() : null))
      .then(json => {
        if (isMounted && json?.success && Array.isArray(json.data) && json.data.length > 0) {
          setPublicPagesConfig(json.data);
        }
      })
      .catch(() => {});

    const handleSettingsUpdated = (e) => {
      if (e.detail?.slug) {
        setAboutSlug(e.detail.slug);
      }
    };

    const handlePagesConfigUpdated = (e) => {
      if (Array.isArray(e.detail) && e.detail.length > 0) {
        setPublicPagesConfig(e.detail);
      }
    };

    const handlePopState = () => {
      if (typeof window !== 'undefined') {
        const resolved = resolvePublicRouteFromPath(window.location.pathname, aboutSlug);
        if (!resolved) return;
        setInternalSection(resolved.tab);
        if (resolved.tab === 'blog-detail' && resolved.slug) {
          setCurrentBlogSlug(resolved.slug);
        } else {
          setCurrentBlogSlug(null);
          setCurrentBlogDetail(null);
        }
        if (resolved.tab === 'service-detail' && resolved.slug) {
          setCurrentServiceSlug(resolved.slug);
        } else {
          setCurrentServiceSlug(null);
          setCurrentServiceDetail(null);
        }
        if (['privacy-policy', 'cookies-policy', 'terms-and-conditions'].includes(resolved.tab)) {
          setCurrentPolicySlug(resolved.slug || resolved.tab);
        }
      }
    };

    window.addEventListener('campaign_os_about_settings_updated', handleSettingsUpdated);
    window.addEventListener('campaign_os_pages_config_updated', handlePagesConfigUpdated);
    window.addEventListener('popstate', handlePopState);
    return () => {
      isMounted = false;
      window.removeEventListener('campaign_os_about_settings_updated', handleSettingsUpdated);
      window.removeEventListener('campaign_os_pages_config_updated', handlePagesConfigUpdated);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [aboutSlug]);

  const [isNavMobileOpen, setIsNavMobileOpen] = useState(false);
  const activeTab = propSection || internalSection;

  const setActiveTab = (tab, explicitPath = null) => {
    setInternalSection(tab);
    if (onSelectSection) onSelectSection(tab);

    const targetPath = explicitPath || getPathForPublicTab(tab, null, aboutSlug);
    const targetView = PUBLIC_TAB_TO_VIEW[tab];

    if (onNavigateView && targetView) {
      onNavigateView(targetView, targetPath);
    } else if (typeof window !== 'undefined' && targetPath && window.location.pathname !== targetPath) {
      window.history.pushState({ view: targetView || 'public-landing', tab }, '', targetPath);
    }

    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNavigatePublic = (e, tab, explicitPath = null) => {
    if (e) e.preventDefault();
    if (tab !== 'blog-detail') {
      setCurrentBlogSlug(null);
      setCurrentBlogDetail(null);
    }
    if (tab !== 'service-detail') {
      setCurrentServiceSlug(null);
      setCurrentServiceDetail(null);
    }
    setActiveTab(tab, explicitPath);
    setIsNavMobileOpen(false);
    setIsMoreDropdownOpen(false);
  };

  const handleNavigateAbout = (e) => {
    handleNavigatePublic(e, 'about', `/${aboutSlug || 'about'}`);
  };

  const handleNavigateBlogs = (e) => {
    handleNavigatePublic(e, 'blog', '/blogs');
  };

  const handleOpenBlogArticle = (art, e = null) => {
    if (e) e.preventDefault();
    setCurrentBlogSlug(art.slug);
    setCurrentBlogDetail(art);
    setActiveTab('blog-detail', `/blogs/${art.slug}`);
  };

  useEffect(() => {
    if (activeTab === 'blog-detail' && currentBlogSlug) {
      setBlogLoading(true);
      setBlogError(null);
      fetchPublicBlogBySlugApi(currentBlogSlug)
        .then(art => {
          if (art) {
            setCurrentBlogDetail(art);
          } else {
            setBlogError('Article not found or unpublished.');
          }
        })
        .catch(err => {
          setBlogError(err.message || 'Failed to load article.');
        })
        .finally(() => {
          setBlogLoading(false);
        });
    }
  }, [activeTab, currentBlogSlug]);

  const handleNavigateServices = (e) => {
    handleNavigatePublic(e, 'services', '/services');
  };

  const handleOpenServiceDetail = (srv, e = null) => {
    if (e) e.preventDefault();
    setCurrentServiceSlug(srv.slug);
    setCurrentServiceDetail(srv);
    setActiveTab('service-detail', `/services/${srv.slug}`);
  };

  const handleNavigatePolicy = (policySlugOrId, explicitHref = null, e = null) => {
    if (e) e.preventDefault();
    const norm = normalizePolicySlug(policySlugOrId) || 'privacy-policy';
    let targetTab = 'privacy-policy';
    if (norm === 'cookies-policy') targetTab = 'cookies-policy';
    else if (norm === 'terms-and-conditions') targetTab = 'terms-and-conditions';
    const targetPath = explicitHref || getPathForPublicTab(targetTab);
    setCurrentPolicySlug(norm);
    handleNavigatePublic(null, targetTab, targetPath);
  };

  useEffect(() => {
    if (activeTab === 'service-detail' && currentServiceSlug) {
      setServiceLoading(true);
      setServiceError(null);
      fetchPublicServiceBySlugApi(currentServiceSlug)
        .then(srv => {
          if (srv) {
            setCurrentServiceDetail(srv);
          } else {
            setServiceError('Service not found or unpublished.');
          }
        })
        .catch(err => {
          setServiceError(err.message || 'Failed to load service.');
        })
        .finally(() => {
          setServiceLoading(false);
        });
    }
  }, [activeTab, currentServiceSlug]);

  // Onboarding Modal State (Section 2.9)
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [selectedElectionType, setSelectedElectionType] = useState('Assembly');
  const [selectedPricingTier, setSelectedPricingTier] = useState('Premium');

  // Hero Election Type Selector State (Section 2.1)
  const [heroElectionType, setHeroElectionType] = useState('Assembly');

  // Dynamic Hero Presets / Banners from System Settings CRUD
  const [heroPresets, setHeroPresets] = useState(() => {
    try {
      const saved = localStorage.getItem('campaign_os_hero_presets');
      if (saved) {
        const presets = JSON.parse(saved);
        if (Array.isArray(presets) && presets.length > 0) return presets;
      }
    } catch (e) {}
    return null;
  });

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
          if (Array.isArray(presets) && presets.length > 0) {
            setHeroPresets(presets);
            const active = presets.find(p => p.active) || presets[0];
            setActiveHeroPreset(active || null);
            return;
          }
        }
      } catch (e) {}
      setActiveHeroPreset(null);
    };

    // Initial server fetch for fresh clients
    fetch('/api/system-settings')
      .then(res => res.ok ? res.json() : null)
      .then(json => {
        if (json && json.success && json.data) {
          if (Array.isArray(json.data.hero_presets) && json.data.hero_presets.length > 0) {
            setHeroPresets(json.data.hero_presets);
            const active = json.data.hero_presets.find(p => p.active) || json.data.hero_presets[0];
            if (active) {
              setActiveHeroPreset(active);
            }
            try {
              localStorage.setItem('campaign_os_hero_presets', JSON.stringify(json.data.hero_presets));
            } catch (e) {}
          }
        }
      })
      .catch(err => console.warn('Could not sync hero preset from server:', err));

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

  // Case Studies State & Filter (Section 2.6 - PostgreSQL Dynamic)
  const [caseStudyFilter, setCaseStudyFilter] = useState('All');
  const [caseStudies, setCaseStudies] = useState([]);

  useEffect(() => {
    async function loadSuccessStories() {
      const data = await fetchPublicSuccessStoriesApi();
      if (Array.isArray(data)) setCaseStudies(data);
    }
    loadSuccessStories();

    const handleStoriesUpdate = (e) => {
      if (Array.isArray(e.detail)) {
        setCaseStudies(e.detail.filter(s => s.isPublished || s.is_published));
      }
    };
    window.addEventListener('campaign_os_success_stories_updated', handleStoriesUpdate);
    return () => window.removeEventListener('campaign_os_success_stories_updated', handleStoriesUpdate);
  }, []);

  const filteredCaseStudies = caseStudies.filter(c => {
    const type = c.electionType || c.election_type || c.tag || 'Assembly';
    if (caseStudyFilter === 'All') return true;
    return type === caseStudyFilter;
  });

  // Blog Engine State (Section 2.8 - CMS Connected)
  const [blogCategory, setBlogCategory] = useState('All');
  const [blogSearch, setBlogSearch] = useState('');
  const [copiedArticleId, setCopiedArticleId] = useState(null);
  const [cmsBlogs, setCmsBlogs] = useState(() => getStoredBlogs());
  const [cmsPolicies, setCmsPolicies] = useState(() => getStoredPolicies());
  const [cmsFaqs, setCmsFaqs] = useState(() => getStoredFaqs());
  const [cmsAdvisers, setCmsAdvisers] = useState(() => getStoredAdvisers());
  const [cmsMediaPartners, setCmsMediaPartners] = useState(() => getStoredMediaPartners());
  const [cmsTestimonials, setCmsTestimonials] = useState(() => getStoredTestimonials());
  const [cmsServices, setCmsServices] = useState(() => getStoredServices());

  const handleCopyArticleLink = (art) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(window.location.href);
    }
    setCopiedArticleId(art.id || 'current');
    setTimeout(() => setCopiedArticleId(null), 2500);
  };

  useEffect(() => {
    // Initial fetch from public API
    fetchPublicBlogsApi().then(data => { if (data && Array.isArray(data)) setCmsBlogs(data); });
    fetchPoliciesApi().then(data => { if (data && data.length > 0) setCmsPolicies(data); });
    fetchFaqsApi().then(data => { if (data && data.length > 0) setCmsFaqs(data); });
    fetchAdvisersApi().then(data => { if (data && data.length > 0) setCmsAdvisers(data); });
    fetchMediaPartnersApi().then(data => { if (data && data.length > 0) setCmsMediaPartners(data); });
    fetchTestimonialsApi().then(data => { if (data && data.length > 0) setCmsTestimonials(data); });
    fetchServicesApi().then(data => { if (data && data.length > 0) setCmsServices(data); });

    const handleBlogsUpdate = () => fetchPublicBlogsApi().then(data => { if (Array.isArray(data)) setCmsBlogs(data); });
    const handlePoliciesUpdate = () => setCmsPolicies(getStoredPolicies());
    const handleFaqsUpdate = () => setCmsFaqs(getStoredFaqs());
    const handleAdvisersUpdate = () => setCmsAdvisers(getStoredAdvisers());
    const handleMediaUpdate = () => setCmsMediaPartners(getStoredMediaPartners());
    const handleTestimonialsUpdate = () => setCmsTestimonials(getStoredTestimonials());
    const handleServicesUpdate = () => setCmsServices(getStoredServices());

    window.addEventListener('campaign_os_blogs_updated', handleBlogsUpdate);
    window.addEventListener('campaign_os_policies_updated', handlePoliciesUpdate);
    window.addEventListener('campaign_os_faqs_updated', handleFaqsUpdate);
    window.addEventListener('campaign_os_advisers_updated', handleAdvisersUpdate);
    window.addEventListener('campaign_os_media_partners_updated', handleMediaUpdate);
    window.addEventListener('campaign_os_testimonials_updated', handleTestimonialsUpdate);
    window.addEventListener('campaign_os_services_updated', handleServicesUpdate);

    return () => {
      window.removeEventListener('campaign_os_blogs_updated', handleBlogsUpdate);
      window.removeEventListener('campaign_os_policies_updated', handlePoliciesUpdate);
      window.removeEventListener('campaign_os_faqs_updated', handleFaqsUpdate);
      window.removeEventListener('campaign_os_advisers_updated', handleAdvisersUpdate);
      window.removeEventListener('campaign_os_media_partners_updated', handleMediaUpdate);
      window.removeEventListener('campaign_os_testimonials_updated', handleTestimonialsUpdate);
      window.removeEventListener('campaign_os_services_updated', handleServicesUpdate);
    };
  }, []);

  const activeAdvisers = (cmsAdvisers || [])
    .filter(a => a.status === 'active')
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  const activeMediaPartners = (cmsMediaPartners || [])
    .filter(m => m.status === 'active')
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  const activeTestimonials = (cmsTestimonials || [])
    .filter(t => t.status === 'active')
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  const featuredServices = (cmsServices || [])
    .filter(s => s.isPublished !== false)
    .sort((a, b) => {
      if (a.isFeatured && !b.isFeatured) return -1;
      if (!a.isFeatured && b.isFeatured) return 1;
      return (a.displayOrder || 0) - (b.displayOrder || 0);
    })
    .slice(0, 3);

  const serviceIconMap = {
    BarChart3: BarChart3,
    ShieldCheck: ShieldCheck,
    Sparkles: Sparkles,
    Megaphone: Megaphone,
    Users: Users,
    Globe: Globe,
    MessageSquare: MessageSquare,
    Award: Award
  };

  const blogArticles = cmsBlogs.filter(b => b.isPublished !== false);

  const filteredArticles = blogArticles.filter(art => {
    const matchesCat = blogCategory === 'All' || art.category === blogCategory;
    const matchesSearch = art.title.toLowerCase().includes(blogSearch.toLowerCase()) ||
                          (art.excerpt && art.excerpt.toLowerCase().includes(blogSearch.toLowerCase())) ||
                          (art.tag && art.tag.toLowerCase().includes(blogSearch.toLowerCase())) ||
                          (art.author && art.author.toLowerCase().includes(blogSearch.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  // Contact Form State (Connected to Super Admin Incoming Messages CRUD & PostgreSQL)
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Parliamentary & Assembly War Room Inquiry',
    message: ''
  });
  const [isSubmittingContact, setIsSubmittingContact] = useState(false);
  const [submittedContactRecord, setSubmittedContactRecord] = useState(null);
  const [contactError, setContactError] = useState('');

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      setContactError('Please fill in your Full Name, Email Address, and Message.');
      return;
    }
    setContactError('');
    setIsSubmittingContact(true);

    try {
      const res = await submitContactMessage({
        name: contactForm.name.trim(),
        email: contactForm.email.trim(),
        phone: contactForm.phone.trim(),
        subject: contactForm.subject.trim() || 'General Campaign Inquiry',
        message: contactForm.message.trim(),
        source: 'Website Contact Us Form'
      });

      if (res.success) {
        setSubmittedContactRecord(res.data);
        setContactForm({
          name: '',
          email: '',
          phone: '',
          subject: 'Parliamentary & Assembly War Room Inquiry',
          message: ''
        });
      } else {
        setContactError(res.error || 'Failed to submit message. Please try again.');
      }
    } catch (err) {
      console.error('Contact submission error:', err);
      setContactError('Submission error. Your inquiry has been stored locally.');
    } finally {
      setIsSubmittingContact(false);
    }
  };

  // Newsletter Subscription State (Connected to Super Admin Subscribers CRUD & PostgreSQL)
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterName, setNewsletterName] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [newsletterFeedback, setNewsletterFeedback] = useState(null);

  const handleNewsletterSubmit = async (e, source = 'Website Newsletter Section') => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) {
      setNewsletterFeedback({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    setIsSubscribing(true);
    setNewsletterFeedback(null);

    try {
      const res = await subscribeToNewsletter({
        email: newsletterEmail.trim(),
        name: newsletterName.trim(),
        source,
        tags: ['Weekly Intel', 'Electoral Trends', 'Public Newsletter']
      });

      if (res.success) {
        setNewsletterFeedback({
          type: 'success',
          message: res.message || 'Thank you for subscribing to our campaign intelligence newsletter!'
        });
        setNewsletterEmail('');
        setNewsletterName('');
      } else {
        setNewsletterFeedback({
          type: 'error',
          message: res.error || 'Subscription failed. Please try again.'
        });
      }
    } catch (err) {
      console.error('Newsletter subscription error:', err);
      setNewsletterFeedback({ type: 'error', message: 'Subscription request failed.' });
    } finally {
      setIsSubscribing(false);
    }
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
  const [selectedSlipVoter, setSelectedSlipVoter] = useState(null);
  const [issueSubmitted, setIssueSubmitted] = useState(false);
  const [isSubmittingGrievance, setIsSubmittingGrievance] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] = useState(null);
  const [copiedReceiptTicket, setCopiedReceiptTicket] = useState(false);
  const [issueForm, setIssueForm] = useState({
    citizenName: '',
    citizenPhone: '',
    citizenEmail: '',
    isAnonymous: false,
    category: 'Roads & Lighting',
    constituency: 'Varanasi',
    ward: 'Ward 12 (Assi Ghat & Nagwa)',
    landmark: '',
    title: '',
    description: '',
    severity: 'Medium'
  });

  const [dynamicAssemblies, setDynamicAssemblies] = useState(['All']);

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

    // Fetch dynamic Assembly options from PostgreSQL
    fetch('/api/electoral/citizen-booth-locator/filters')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data && json.data.assemblies) {
          setDynamicAssemblies(json.data.assemblies);
        }
      })
      .catch(() => {});

    window.addEventListener('campaign_os_settings_updated', syncSetting);
    return () => window.removeEventListener('campaign_os_settings_updated', syncSetting);
  }, []);

  const handleVoterSearch = async (e) => {
    e.preventDefault();
    const cleanName = voterQuery.trim();
    const cleanEpic = epicNoQuery.trim();

    if (!cleanName && !cleanEpic) {
      alert('Please enter either Voter Name or EPIC Card No. to search.');
      return;
    }

    setIsSearchingBooth(true);

    try {
      const params = new URLSearchParams();
      if (cleanName) params.append('name', cleanName);
      if (cleanEpic) params.append('epic', cleanEpic);
      if (assemblyFilter !== 'All') params.append('assembly', assemblyFilter);

      const res = await fetch(`/api/electoral/citizen-booth-locator?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data && json.data.matches && json.data.matches.length > 0) {
          setSearchResult({
            found: true,
            matches: json.data.matches.map(m => ({
              voterId: m.voter.id,
              name: m.voter.name,
              epicNo: m.voter.epicNo,
              boothNo: m.booth.name,
              constituency: `${m.ac.name} (${m.pc.name})`,
              ward: m.ward.name,
              serialNo: m.voter.id,
              status: 'Active Registered Elector',
              pollingStationAddress: m.booth.buildingName || m.voter.address,
              googleMapsUrl: `https://maps.google.com/?q=${encodeURIComponent(`${m.booth.buildingName}, ${m.ac.name}`)}`,
              genderAge: `${m.voter.gender || 'Elector'}${m.voter.age ? ` • Age ${m.voter.age}` : ''}`,
              hierarchyPath: m.hierarchyPath,
              resolvedChain: m.resolvedChain
            }))
          });
        } else {
          setSearchResult({
            found: false,
            searchQuery: voterQuery || epicNoQuery
          });
        }
      } else {
        setSearchResult({
          found: false,
          searchQuery: voterQuery || epicNoQuery
        });
      }
    } catch (err) {
      console.error('Polling booth lookup failed:', err);
      setSearchResult({
        found: false,
        searchQuery: voterQuery || epicNoQuery
      });
    } finally {
      setIsSearchingBooth(false);
    }
  };

  const handleIssueSubmit = async (e) => {
    e.preventDefault();
    if (!issueForm.ward || !issueForm.description) {
      alert('Please provide your Ward / Location and a description of the issue.');
      return;
    }

    setIsSubmittingGrievance(true);
    try {
      const res = await submitWardGrievance({
        citizenName: issueForm.isAnonymous ? 'Anonymous Citizen' : (issueForm.citizenName || 'Ward Resident'),
        citizenPhone: issueForm.citizenPhone,
        citizenEmail: issueForm.citizenEmail,
        isAnonymous: issueForm.isAnonymous,
        category: issueForm.category,
        constituency: issueForm.constituency || 'Varanasi',
        ward: issueForm.ward,
        landmark: issueForm.landmark,
        title: issueForm.title || `${issueForm.category} issue reported at ${issueForm.ward}`,
        description: issueForm.description,
        severity: issueForm.severity,
        source: 'Citizen Services & Booth Finder Portal'
      });

      if (res && res.success) {
        setSubmittedReceipt({
          ticketNo: res.ticketNo,
          timestamp: new Date().toLocaleString(),
          data: res.data || issueForm
        });
        setIssueSubmitted(true);
      } else {
        alert('Could not submit grievance. Please check connection and retry.');
      }
    } catch (err) {
      console.error('Grievance submission error:', err);
      alert('An error occurred while logging the grievance: ' + err.message);
    } finally {
      setIsSubmittingGrievance(false);
    }
  };

  const handleCopyReceiptTicket = (ticketNo) => {
    navigator.clipboard?.writeText(ticketNo);
    setCopiedReceiptTicket(true);
    setTimeout(() => setCopiedReceiptTicket(false), 2500);
  };

  const handleResetGrievanceForm = () => {
    setIssueSubmitted(false);
    setSubmittedReceipt(null);
    setIssueForm({
      citizenName: '',
      citizenPhone: '',
      citizenEmail: '',
      isAnonymous: false,
      category: 'Roads & Lighting',
      constituency: 'Varanasi',
      ward: 'Ward 12 (Assi Ghat & Nagwa)',
      landmark: '',
      title: '',
      description: '',
      severity: 'Medium'
    });
  };

  const brandName = platformBranding?.brandName || 'Voterise';
  const tagline = platformBranding?.tagline || 'Empowering Leader';
  const phone = platformBranding?.phone || '+91 (800) 246-8800';
  const email = platformBranding?.email || 'contact@aielection.in';
  const address = platformBranding?.address || '12th Floor, Express Towers, Nariman Point, Mumbai - 400021, India';
  const [isMoreDropdownOpen, setIsMoreDropdownOpen] = useState(false);
  const moreDropdownRef = useRef(null);

  // Unified SEO Metadata, OpenGraph, Twitter Cards, Canonical URL, and Schema.org JSON-LD Synchronization
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const findCmsPage = (key) =>
      (publicPagesConfig || []).find(p => p && p.key === key && p.status !== 'inactive');

    const findPolicyMeta = (targetSlug) => {
      const norm = normalizePolicySlug(targetSlug);
      return (cmsPolicies || []).find(p => normalizePolicySlug(p.slug || p.id) === norm && p.isActive !== false)
        || (cmsPolicies || []).find(p => normalizePolicySlug(p.slug || p.id) === norm);
    };

    const targetPath = getPathForPublicTab(
      activeTab,
      activeTab === 'service-detail' ? currentServiceSlug : activeTab === 'blog-detail' ? currentBlogSlug : null,
      aboutSlug
    );
    const canonicalUrl = `${CANONICAL_BASE_URL}${targetPath === '/' ? '/' : targetPath}`;

    let title = 'Voterise – AI Election Campaign OS';
    let description = 'Win elections with booth-level data analytics, real-time AI micro-targeting, and volunteer field coordination.';
    let ogType = 'website';
    let imageUrl = '';
    let jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: brandName,
      url: CANONICAL_BASE_URL,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'All',
      description
    };

    if (activeTab === 'home') {
      const pg = findCmsPage('home');
      title = pg?.metaTitle || 'Voterise – AI Election Campaign OS';
      description = pg?.metaDescription || description;
      jsonLd.description = description;
    } else if (activeTab === 'about') {
      const pg = findCmsPage('about');
      title = pg?.metaTitle ? `${pg.metaTitle} – Voterise` : 'About Us – Voterise | AI Election Campaign OS';
      description = pg?.metaDescription || 'Learn about Voterise, the AI Election Campaign OS empowering democratic candidates with ground telemetry and booth intelligence.';
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: title,
        url: canonicalUrl,
        description
      };
    } else if (activeTab === 'services') {
      const pg = findCmsPage('services');
      title = pg?.metaTitle ? `${pg.metaTitle} – Voterise` : 'Political & Election Campaign Services – Voterise | AI Campaign OS';
      description = pg?.metaDescription || 'Explore our professional campaign services including booth-level micro-targeting, AI speech synthesis, booth war rooms, and real-time voter analytics.';
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: title,
        url: canonicalUrl,
        description
      };
    } else if (activeTab === 'service-detail') {
      title = currentServiceDetail
        ? `${currentServiceDetail.title} – Election Campaign Service | Voterise`
        : 'Election Campaign Service – Voterise | AI Campaign OS';
      description = currentServiceDetail?.description || 'Specialized election campaign intelligence and booth-level war room deployment service.';
      imageUrl = currentServiceDetail?.imageUrl || '';
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: currentServiceDetail?.title || 'Campaign Service',
        description,
        provider: { '@type': 'Organization', name: brandName, url: CANONICAL_BASE_URL },
        url: canonicalUrl
      };
    } else if (activeTab === 'blog') {
      const pg = findCmsPage('blog');
      title = pg?.metaTitle ? `${pg.metaTitle} – Voterise` : 'Electoral Intelligence & Strategy Blog – Voterise | AI Campaign OS';
      description = pg?.metaDescription || 'Expert analysis on booth management, micro-targeting, ECI rules, and modern election technology.';
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: title,
        url: canonicalUrl,
        description
      };
    } else if (activeTab === 'blog-detail') {
      ogType = 'article';
      title = currentBlogDetail
        ? `${currentBlogDetail.seoTitle || currentBlogDetail.title} – Voterise`
        : 'Electoral Strategy Article – Voterise | AI Campaign OS';
      description = currentBlogDetail?.seoDescription || currentBlogDetail?.excerpt || 'Electoral analysis and strategic campaign insights.';
      imageUrl = currentBlogDetail?.imageUrl || '';
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: currentBlogDetail?.title || title,
        description,
        url: canonicalUrl,
        ...(imageUrl ? { image: imageUrl } : {}),
        author: { '@type': 'Person', name: currentBlogDetail?.author || 'Voterise Campaign Desk' },
        publisher: { '@type': 'Organization', name: brandName, url: CANONICAL_BASE_URL }
      };
    } else if (activeTab === 'contact') {
      const pg = findCmsPage('contact');
      title = pg?.metaTitle ? `${pg.metaTitle} – Voterise` : 'Contact War Room HQ – Voterise | AI Election Campaign OS';
      description = pg?.metaDescription || 'Submit campaign inquiries, report local constituency issues, or schedule war room consultations.';
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: title,
        url: canonicalUrl,
        description
      };
    } else if (activeTab === 'privacy-policy' || activeTab === 'cookies-policy' || activeTab === 'terms-and-conditions') {
      const pol = findPolicyMeta(currentPolicySlug || activeTab);
      const fallbackTitles = {
        'privacy-policy': 'Privacy Policy',
        'cookies-policy': 'Cookies Policy',
        'terms-and-conditions': 'Terms & Conditions'
      };
      title = `${pol?.title || fallbackTitles[activeTab]} – Voterise | AI Election Campaign OS`;
      description = pol?.subtitle || `Official ${fallbackTitles[activeTab]} governing Voterise Election Campaign OS and DPDP Act 2023 compliance.`;
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: title,
        url: canonicalUrl,
        description
      };
    } else if (activeTab === 'policies') {
      title = 'Policies & Statutory Compliance – Voterise | AI Election Campaign OS';
      description = 'DPDP 2023 compliant privacy charter, security standards, cookies disclosure, and candidate service terms.';
      jsonLd = { '@context': 'https://schema.org', '@type': 'WebPage', name: title, url: canonicalUrl, description };
    } else if (activeTab === 'faq' || activeTab === 'faqs') {
      title = 'Frequently Asked Questions – Voterise | AI Election Campaign OS';
      description = 'Clear answers on candidate onboarding, booth intelligence, volunteer operations, and voter data protection.';
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: (cmsFaqs || []).slice(0, 10).map(f => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer }
        }))
      };
    } else if (activeTab === 'readiness') {
      title = 'Campaign Readiness Score Calculator – Voterise | AI Campaign OS';
      description = 'Assess your election campaign readiness across voter outreach, booth strength, and digital presence.';
    } else if (activeTab === 'planner') {
      title = 'AI 4-Week Election Campaign Planner – Voterise | AI Campaign OS';
      description = 'Generate a 4-week election timeline, budget allocation, and booth action plan.';
    } else if (activeTab === 'case-studies') {
      title = 'Candidate Success Stories & Victories – Voterise | AI Campaign OS';
      description = 'Explore verified Lok Sabha, Assembly, and Municipal election outcomes powered by Voterise.';
    } else if (activeTab === 'citizen') {
      title = 'Citizen Services & Polling Booth Locator – Voterise | AI Campaign OS';
      description = 'Search your polling booth location or report local ward civic issues.';
    } else if (activeTab === 'election-calendar' || activeTab === 'calendar') {
      title = 'Public Election Calendar & Statutory Timeline – Voterise | AI Campaign OS';
      description = 'Track upcoming polling phases and statutory election schedules across India.';
    }

    document.title = title;

    const setMetaTag = (attrName, attrValue, content) => {
      if (!content && content !== '') return;
      let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMetaTag('name', 'description', description);
    setMetaTag('property', 'og:type', ogType);
    setMetaTag('property', 'og:site_name', brandName);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', canonicalUrl);
    if (imageUrl) {
      setMetaTag('property', 'og:image', imageUrl);
      setMetaTag('name', 'twitter:image', imageUrl);
    }
    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);

    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    let ldScript = document.getElementById('voterise-jsonld');
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = 'voterise-jsonld';
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify(jsonLd);
  }, [
    activeTab,
    aboutSlug,
    brandName,
    currentServiceSlug,
    currentServiceDetail,
    currentBlogSlug,
    currentBlogDetail,
    currentPolicySlug,
    cmsPolicies,
    cmsFaqs,
    publicPagesConfig
  ]);

  // Automatically scroll window to top whenever tab or view switches
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab]);

  // Close More dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (moreDropdownRef.current && !moreDropdownRef.current.contains(e.target)) {
        setIsMoreDropdownOpen(false);
      }
    };
    if (isMoreDropdownOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isMoreDropdownOpen]);

  // Open Onboarding Modal helper
  const openOnboardingModal = (elecType = 'Assembly', tier = 'Premium') => {
    setSelectedElectionType(elecType);
    setSelectedPricingTier(tier);
    setShowOnboardingModal(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans relative bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px]">
      
      {/* SuperAdmin-Controlled Contact & Social Media Topbar from Brand Identity & Contact Metadata */}
      <SiteContactTopbar
        branding={platformBranding}
        onOpenElectionCalendar={() => setActiveTab('election-calendar')}
      />

      {/* ======================================================================== */}
      {/* PUBLIC HEADER NAVIGATION BAR WITH SAFFRON & BLUE ACCENTS                   */}
      {/* ======================================================================== */}
      <nav className="sticky top-0 z-40 bg-white text-slate-900 border-b border-slate-200 shadow-xs">
        <div className="w-full max-w-[96rem] mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between min-h-[4.25rem] py-1.5 sm:py-2 gap-2">
            
            {/* Logo */}
            <a
              href="/"
              onClick={(e) => handleNavigatePublic(e, 'home', '/')}
              className="flex items-center space-x-2 cursor-pointer shrink-0 pr-2 lg:pr-3"
            >
              <DynamicLogo
                logoIcon={platformBranding?.logoIcon}
                logoUrl={platformBranding?.logoUrl}
                navbarLogoUrl={platformBranding?.navbarLogoUrl}
                brandName={brandName}
                tagline={tagline}
                showBrandName={platformBranding?.showNavBrandName !== false}
                showTagline={platformBranding?.showNavTagline !== false}
                size="nav"
                dark={false}
              />
            </a>

            {/* Desktop Navigation Links */}
            <div className="hidden xl:flex items-center space-x-0.5 2xl:space-x-1 text-sm font-bold shrink">
              <a
                href="/"
                onClick={(e) => handleNavigatePublic(e, 'home', '/')}
                className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-lg text-xs xl:text-sm font-bold tracking-tight whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'home' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-900 hover:text-blue-600 hover:bg-slate-100'
                }`}
              >
                Home
              </a>
              <a
                href={`/${aboutSlug}`}
                onClick={handleNavigateAbout}
                className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-lg text-xs xl:text-sm font-bold tracking-tight whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'about' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-900 hover:text-blue-600 hover:bg-slate-100'
                }`}
              >
                About
              </a>
              <a
                href="/readiness-calculator"
                onClick={(e) => handleNavigatePublic(e, 'readiness', '/readiness-calculator')}
                className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-lg text-xs xl:text-sm font-bold tracking-tight whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'readiness' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-900 hover:text-blue-600 hover:bg-slate-100'
                }`}
              >
                Readiness Calculator
              </a>
              <a
                href="/ai-planner"
                onClick={(e) => handleNavigatePublic(e, 'planner', '/ai-planner')}
                className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-lg text-xs xl:text-sm font-bold tracking-tight whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'planner' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-900 hover:text-blue-600 hover:bg-slate-100'
                }`}
              >
                AI Planner
              </a>
              <a
                href="/services"
                onClick={handleNavigateServices}
                className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-lg text-xs xl:text-sm font-bold tracking-tight whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'services' || activeTab === 'service-detail' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-900 hover:text-blue-600 hover:bg-slate-100'
                }`}
              >
                Services
              </a>
              <a
                href="/success-stories"
                onClick={(e) => handleNavigatePublic(e, 'case-studies', '/success-stories')}
                className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-lg text-xs xl:text-sm font-bold tracking-tight whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'case-studies' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-900 hover:text-blue-600 hover:bg-slate-100'
                }`}
              >
                Success Stories
              </a>


              {/* More Dropdown Menu */}
              <div className="relative" ref={moreDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsMoreDropdownOpen(!isMoreDropdownOpen)}
                  className={`px-2.5 xl:px-3 py-1.5 rounded-lg text-xs xl:text-sm font-bold tracking-tight whitespace-nowrap transition-colors cursor-pointer flex items-center space-x-1.5 ${
                    ['citizen', 'blog', 'blog-detail', 'contact', 'policies', 'privacy-policy', 'cookies-policy', 'terms-and-conditions', 'faq', 'faqs', 'election-calendar', 'calendar'].includes(activeTab)
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-900 hover:text-blue-600 hover:bg-slate-100'
                  }`}
                  aria-expanded={isMoreDropdownOpen}
                >
                  <span>More</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isMoreDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {isMoreDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95">
                    {/* 0. Election Calendar */}
                    {platformBranding?.showElectionCalendar !== false && (
                      <a
                        href="/election-calendar"
                        onClick={(e) => handleNavigatePublic(e, 'election-calendar', '/election-calendar')}
                        className={`w-full text-left px-4 py-2.5 text-xs xl:text-sm font-bold flex items-center space-x-2.5 transition-colors cursor-pointer ${
                          activeTab === 'election-calendar'
                            ? 'bg-blue-50 text-blue-700'
                            : 'text-slate-700 hover:bg-slate-50 hover:text-blue-600'
                        }`}
                      >
                        <Calendar className="w-4 h-4 text-blue-600" />
                        <span>Election Calendar</span>
                      </a>
                    )}

                    {/* 1. Citizen Portal - Public */}
                    <a
                      href="/citizen-portal"
                      onClick={(e) => handleNavigatePublic(e, 'citizen', '/citizen-portal')}
                      className={`w-full text-left px-4 py-2.5 text-xs xl:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                        activeTab === 'citizen'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-emerald-700'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <Users className="w-4 h-4 text-emerald-600" />
                        <span>Citizen Portal</span>
                      </div>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-black">Public</span>
                    </a>

                    {/* 2. Blogs */}
                    <a
                      href="/blogs"
                      onClick={handleNavigateBlogs}
                      className={`w-full text-left px-4 py-2.5 text-xs xl:text-sm font-bold flex items-center space-x-2.5 transition-colors cursor-pointer ${
                        activeTab === 'blog' || activeTab === 'blog-detail'
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-blue-600'
                      }`}
                    >
                      <BookOpen className="w-4 h-4 text-blue-600" />
                      <span>Blogs</span>
                    </a>

                    {/* 3. Contact */}
                    <a
                      href="/contact"
                      onClick={(e) => handleNavigatePublic(e, 'contact', '/contact')}
                      className={`w-full text-left px-4 py-2.5 text-xs xl:text-sm font-bold flex items-center space-x-2.5 transition-colors cursor-pointer ${
                        activeTab === 'contact'
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-blue-600'
                      }`}
                    >
                      <Mail className="w-4 h-4 text-amber-600" />
                      <span>Contact</span>
                    </a>

                    {/* 4. Policies & Compliance */}
                    <a
                      href="/policies"
                      onClick={(e) => handleNavigatePublic(e, 'policies', '/policies')}
                      className={`w-full text-left px-4 py-2.5 text-xs xl:text-sm font-bold flex items-center space-x-2.5 transition-colors cursor-pointer ${
                        activeTab === 'policies'
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-blue-600'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4 text-blue-600" />
                      <span>Policies &amp; Compliance</span>
                    </a>

                    {/* 4a. Privacy Policy */}
                    <a
                      href="/privacy-policy"
                      onClick={(e) => handleNavigatePolicy('privacy-policy', '/privacy-policy', e)}
                      className={`w-full text-left px-4 py-2 text-xs font-semibold flex items-center space-x-2.5 transition-colors cursor-pointer pl-7 ${
                        activeTab === 'privacy-policy' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
                      <span>Privacy Policy</span>
                    </a>

                    {/* 4b. Cookies Policy */}
                    <a
                      href="/cookies-policy"
                      onClick={(e) => handleNavigatePolicy('cookies-policy', '/cookies-policy', e)}
                      className={`w-full text-left px-4 py-2 text-xs font-semibold flex items-center space-x-2.5 transition-colors cursor-pointer pl-7 ${
                        activeTab === 'cookies-policy' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Cookies Policy</span>
                    </a>

                    {/* 4c. Terms & Conditions */}
                    <a
                      href="/terms-and-conditions"
                      onClick={(e) => handleNavigatePolicy('terms-and-conditions', '/terms-and-conditions', e)}
                      className={`w-full text-left px-4 py-2 text-xs font-semibold flex items-center space-x-2.5 transition-colors cursor-pointer pl-7 ${
                        activeTab === 'terms-and-conditions' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-500" />
                      <span>Terms &amp; Conditions</span>
                    </a>

                    {/* 5. FAQs */}
                    <a
                      href="/faq"
                      onClick={(e) => handleNavigatePublic(e, 'faq', '/faq')}
                      className={`w-full text-left px-4 py-2.5 text-xs xl:text-sm font-bold flex items-center space-x-2.5 transition-colors cursor-pointer ${
                        activeTab === 'faq' || activeTab === 'faqs'
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-blue-600'
                      }`}
                    >
                      <HelpCircle className="w-4 h-4 text-purple-600" />
                      <span>FAQs</span>
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Header Right Action Buttons */}
            <div className="flex items-center space-x-1.5 2xl:space-x-2 shrink-0 pl-1 lg:pl-3">
              <button
                onClick={() => openOnboardingModal(heroElectionType, 'Premium')}
                className="px-2.5 2xl:px-3 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-black shadow-md transition-all cursor-pointer whitespace-nowrap transform hover:-translate-y-0.5"
                style={{ fontWeight: 900 }}
              >
                <span>Get Campaign Proposal</span>
              </button>

              <button
                onClick={() => openAuthModal && openAuthModal('candidate-signin')}
                className="hidden sm:inline-flex px-2.5 2xl:px-3 py-1.5 sm:py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black transition-colors shadow-xs cursor-pointer items-center space-x-1 whitespace-nowrap"
                style={{ fontWeight: 800 }}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>SignIn / SignUp</span>
              </button>

              <button
                onClick={() => openAuthModal && openAuthModal('system')}
                className="hidden lg:inline-flex px-2 2xl:px-2.5 py-1.5 sm:py-2 rounded-xl text-slate-800 hover:text-purple-700 hover:border-purple-300 text-xs font-black transition-colors border border-slate-300 hover:bg-slate-50 cursor-pointer whitespace-nowrap items-center space-x-1"
                style={{ fontWeight: 800 }}
              >
                <Lock className="w-3 h-3 text-purple-600" />
                <span>System Login</span>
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
          <div className="xl:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-5 space-y-1.5 text-sm font-bold animate-in fade-in duration-200 shadow-lg">
            <a
              href="/"
              onClick={(e) => handleNavigatePublic(e, 'home', '/')}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-bold tracking-tight transition-colors ${activeTab === 'home' ? 'bg-blue-600 text-white' : 'text-slate-900 hover:bg-slate-100'}`}
            >
              Home
            </a>
            <a
              href={`/${aboutSlug}`}
              onClick={handleNavigateAbout}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-bold tracking-tight transition-colors ${activeTab === 'about' ? 'bg-blue-600 text-white' : 'text-slate-900 hover:bg-slate-100'}`}
            >
              About
            </a>
            <a
              href="/readiness-calculator"
              onClick={(e) => handleNavigatePublic(e, 'readiness', '/readiness-calculator')}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-bold tracking-tight transition-colors ${activeTab === 'readiness' ? 'bg-blue-600 text-white' : 'text-slate-900 hover:bg-slate-100'}`}
            >
              Readiness Calculator
            </a>
            <a
              href="/ai-planner"
              onClick={(e) => handleNavigatePublic(e, 'planner', '/ai-planner')}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-bold tracking-tight transition-colors ${activeTab === 'planner' ? 'bg-blue-600 text-white' : 'text-slate-900 hover:bg-slate-100'}`}
            >
              AI Planner
            </a>
            <a
              href="/services"
              onClick={handleNavigateServices}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-bold tracking-tight transition-colors ${activeTab === 'services' || activeTab === 'service-detail' ? 'bg-blue-600 text-white' : 'text-slate-900 hover:bg-slate-100'}`}
            >
              Services
            </a>
            <a
              href="/success-stories"
              onClick={(e) => handleNavigatePublic(e, 'case-studies', '/success-stories')}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-bold tracking-tight transition-colors ${activeTab === 'case-studies' ? 'bg-blue-600 text-white' : 'text-slate-900 hover:bg-slate-100'}`}
            >
              Success Stories
            </a>


            {/* More Resources Section */}
            <div className="pt-2 mt-1 border-t border-slate-100">
              <span className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">More Resources</span>
              {platformBranding?.showElectionCalendar !== false && (
                <a
                  href="/election-calendar"
                  onClick={(e) => handleNavigatePublic(e, 'election-calendar', '/election-calendar')}
                  className={`w-full min-h-[44px] text-left px-3 py-2 rounded-lg text-sm font-bold tracking-tight transition-colors flex items-center space-x-2 ${activeTab === 'election-calendar' ? 'bg-blue-600 text-white' : 'text-slate-900 hover:bg-slate-100'}`}
                >
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <span>Election Calendar</span>
                </a>
              )}
              <a
                href="/citizen-portal"
                onClick={(e) => handleNavigatePublic(e, 'citizen', '/citizen-portal')}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-bold tracking-tight transition-colors flex items-center justify-between ${activeTab === 'citizen' ? 'bg-emerald-600 text-white' : 'text-emerald-950 hover:bg-emerald-50'}`}
              >
                <div className="flex items-center space-x-2">
                  <Users className="w-4 h-4 text-emerald-600" />
                  <span>Citizen Portal</span>
                </div>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-black">Public</span>
              </a>
              <a
                href="/blogs"
                onClick={handleNavigateBlogs}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-bold tracking-tight transition-colors flex items-center space-x-2 ${activeTab === 'blog' || activeTab === 'blog-detail' ? 'bg-blue-600 text-white' : 'text-slate-900 hover:bg-slate-100'}`}
              >
                <BookOpen className="w-4 h-4 text-blue-600" />
                <span>Blogs</span>
              </a>
              <a
                href="/contact"
                onClick={(e) => handleNavigatePublic(e, 'contact', '/contact')}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-bold tracking-tight transition-colors flex items-center space-x-2 ${activeTab === 'contact' ? 'bg-blue-600 text-white' : 'text-slate-900 hover:bg-slate-100'}`}
              >
                <Mail className="w-4 h-4 text-amber-600" />
                <span>Contact</span>
              </a>
              <a
                href="/policies"
                onClick={(e) => handleNavigatePublic(e, 'policies', '/policies')}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-bold tracking-tight transition-colors flex items-center space-x-2 ${activeTab === 'policies' ? 'bg-blue-600 text-white' : 'text-slate-900 hover:bg-slate-100'}`}
              >
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>Policies &amp; Compliance</span>
              </a>
              <a
                href="/privacy-policy"
                onClick={(e) => handleNavigatePolicy('privacy-policy', '/privacy-policy', e)}
                className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-2 pl-6 ${activeTab === 'privacy-policy' ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-100'}`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
                <span>Privacy Policy</span>
              </a>
              <a
                href="/cookies-policy"
                onClick={(e) => handleNavigatePolicy('cookies-policy', '/cookies-policy', e)}
                className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-2 pl-6 ${activeTab === 'cookies-policy' ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-100'}`}
              >
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                <span>Cookies Policy</span>
              </a>
              <a
                href="/terms-and-conditions"
                onClick={(e) => handleNavigatePolicy('terms-and-conditions', '/terms-and-conditions', e)}
                className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-2 pl-6 ${activeTab === 'terms-and-conditions' ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-100'}`}
              >
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                <span>Terms &amp; Conditions</span>
              </a>
              <a
                href="/faq"
                onClick={(e) => handleNavigatePublic(e, 'faq', '/faq')}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-bold tracking-tight transition-colors flex items-center space-x-2 ${activeTab === 'faq' || activeTab === 'faqs' ? 'bg-blue-600 text-white' : 'text-slate-900 hover:bg-slate-100'}`}
              >
                <HelpCircle className="w-4 h-4 text-purple-600" />
                <span>FAQs</span>
              </a>
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2">
              <button
                onClick={() => { setIsNavMobileOpen(false); openOnboardingModal(heroElectionType); }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-black flex items-center justify-center shadow-xs cursor-pointer"
                style={{ fontWeight: 900 }}
              >
                <span>Get Campaign Proposal</span>
              </button>
              <button
                onClick={() => { setIsNavMobileOpen(false); openAuthModal && openAuthModal('candidate-signin'); }}
                className="w-full py-2 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center space-x-2 cursor-pointer"
                style={{ fontWeight: 800 }}
              >
                <UserCheck className="w-4 h-4" />
                <span>SignIn / SignUp</span>
              </button>
              <button
                onClick={() => { setIsNavMobileOpen(false); openAuthModal && openAuthModal('system'); }}
                className="w-full py-2 rounded-xl text-slate-800 hover:text-purple-700 bg-slate-50 border border-slate-300 font-black flex items-center justify-center space-x-2 cursor-pointer"
                style={{ fontWeight: 800 }}
              >
                <Lock className="w-4 h-4 text-purple-600" />
                <span>System Login (Admin & Staff)</span>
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
              heroPresets={heroPresets}
              activeHeroPreset={activeHeroPreset}
              onOpenOnboarding={(type, tier) => openOnboardingModal(type, tier)}
              onCalculateReadiness={() => setActiveTab('readiness')}
            />

            {/* QUICK TOOL LAUNCHPAD - Positioned directly below Booth War Room Captain-level mapping */}
            <section className="bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 text-white py-10 border-y border-slate-800">
              <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                <div className="text-center max-w-xl mx-auto space-y-2">
                  <h2 className="text-2xl font-black">Explore Interactive Campaign Tools</h2>
                  <p className="text-xs text-slate-300">Test our election engines directly in your browser.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

                  <button
                    onClick={() => setActiveTab('election-calendar')}
                    className="p-5 bg-white/10 hover:bg-white/15 border border-white/20 rounded-2xl text-left space-y-2 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-blue-400 font-bold text-sm">
                      <span>Election Calendar</span>
                      <Calendar className="w-5 h-5" />
                    </div>
                    <p className="text-xs text-slate-300">Explore authoritative polling phases & statutory timeline.</p>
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



            {/* FEATURED SERVICES SECTION (DYNAMICALLY PULLED FROM DATABASE) */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2">
                  <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-extrabold uppercase tracking-wider">
                    Core Political Intelligence & Services
                  </span>
                  <h2 className="text-3xl font-black text-slate-900">Featured Election Campaign Services</h2>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                    Engineered for Lok Sabha, Vidhan Sabha, and Municipal candidates. SuperAdmin-managed and PostgreSQL secured.
                  </p>
                </div>
                <a
                  href="/services"
                  onClick={handleNavigateServices}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-2 shrink-0 cursor-pointer"
                >
                  <span>View All Services</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              {featuredServices.length === 0 ? (
                <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-slate-500 text-xs">
                  No featured services published yet. Check back soon or visit the full catalog.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {featuredServices.map((srv) => {
                    const IconComp = serviceIconMap[srv.iconName] || Layers;
                    return (
                      <div key={srv.id} className="bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all p-6 flex flex-col justify-between space-y-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                              <IconComp className="w-6 h-6" />
                            </div>
                            <span className="px-2.5 py-1 bg-blue-50 text-blue-800 text-[10px] font-black rounded-lg uppercase">
                              {srv.categoryLabel || srv.category}
                            </span>
                          </div>

                          <h3 className="text-lg font-black text-slate-900 tracking-tight">{srv.title}</h3>
                          <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{srv.description}</p>
                          
                          {srv.pricing && (
                            <div className="text-xs font-bold text-blue-900 bg-blue-50/80 px-3 py-2 rounded-xl flex items-center justify-between">
                              <span>Investment</span>
                              <span>{srv.pricing}</span>
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                          <a
                            href={srv.slug ? `/services/${srv.slug}` : '/services'}
                            onClick={(e) => srv.slug ? handleOpenServiceDetail(srv, e) : handleNavigateServices(e)}
                            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center space-x-1 cursor-pointer"
                          >
                            <span>Explore Service</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </a>
                          <span className="text-[10px] font-bold text-slate-400">Featured Service</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* INTERACTIVE ELECTION READINESS CALCULATOR (FEATURED ON HOME PAGE) */}
            <section className="py-12 bg-slate-50/70 border-t border-slate-200">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                <ElectionReadinessCalculator
                  onOpenOnboarding={(type, tier) => openOnboardingModal(type, tier)}
                />
              </div>
            </section>

            {/* DOWNLOAD VOTERISE APP SECTION (DYNAMICALLY MANAGED BY SUPER ADMIN CMS) */}
            {platformBranding?.mobileAppConfig?.enabled !== false && (
              <section id="download-voterise-app-section" className="py-16 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                    <div className="space-y-6">
                      <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-xs text-blue-300 font-extrabold tracking-wider uppercase">
                        <Smartphone className="w-4 h-4 text-amber-400" />
                        <span>Field Intelligence & On-The-Go Operations</span>
                      </div>
                      <h2 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
                        {platformBranding?.mobileAppConfig?.sectionTitle || 'Download Voterise App now!'}
                      </h2>
                      <p className="text-base text-slate-300 font-medium leading-relaxed">
                        {platformBranding?.mobileAppConfig?.punchline || platformBranding?.mobileAppConfig?.description || 'Take your campaign management everywhere with the Voterise mobile app for field officers, booth captains, and volunteers.'}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 pt-3">
                        {platformBranding?.mobileAppConfig?.androidDownloadUrl !== '' && (
                          <a
                            href={platformBranding?.mobileAppConfig?.androidDownloadUrl || 'https://play.google.com/store/apps/details?id=in.voterise.app'}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Download Voterise Android App"
                            className="inline-flex transition-transform hover:scale-105 active:scale-95 shadow-md hover:shadow-xl rounded-2xl overflow-hidden focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer"
                          >
                            <img
                              src="/assets/images/android-app-badge.svg"
                              alt="Android App"
                              className="h-[52px] sm:h-[56px] w-auto object-contain"
                              referrerPolicy="no-referrer"
                            />
                          </a>
                        )}
                        {platformBranding?.mobileAppConfig?.iosDownloadUrl !== '' && (
                          <a
                            href={platformBranding?.mobileAppConfig?.iosDownloadUrl || 'https://apps.apple.com/app/voterise-election-os/id123456789'}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Download Voterise iOS App"
                            className="inline-flex transition-transform hover:scale-105 active:scale-95 shadow-md hover:shadow-xl rounded-2xl overflow-hidden focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer"
                          >
                            <img
                              src="/assets/images/ios-app-badge.svg"
                              alt="iOS App"
                              className="h-[52px] sm:h-[56px] w-auto object-contain"
                              referrerPolicy="no-referrer"
                            />
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-center">
                      {platformBranding?.mobileAppConfig?.images?.[0]?.imageUrl ? (
                        <div className="relative group">
                          <div className="absolute -inset-2 bg-gradient-to-r from-blue-600 to-amber-500 rounded-3xl blur-xl opacity-30 group-hover:opacity-50 transition duration-300" />
                          <img
                            src={platformBranding.mobileAppConfig.images[0].imageUrl}
                            alt={platformBranding.mobileAppConfig.images[0].altText || 'Voterise App'}
                            className="relative rounded-3xl shadow-2xl max-w-sm w-full object-cover border border-slate-700"
                          />
                        </div>
                      ) : (
                        <div className="w-full max-w-sm h-72 bg-slate-800/80 rounded-3xl border border-slate-700 flex items-center justify-center text-slate-400 font-bold">
                          Mobile App Mockup
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* -------------------------------------------------------------------- */}
            {/* SENIOR ELECTORAL COUNCIL SECTION                                      */}
            {/* -------------------------------------------------------------------- */}
            <AdvisersSection advisers={cmsAdvisers} />

            {/* -------------------------------------------------------------------- */}
            {/* MEDIA COVERAGE & PRESS PARTNERS SECTION                               */}
            {/* -------------------------------------------------------------------- */}
            <MediaPartnersSection mediaPartners={cmsMediaPartners} />

            {/* -------------------------------------------------------------------- */}
            {/* CLIENT ENDORSEMENTS & VICTORY STORIES SECTION                        */}
            {/* -------------------------------------------------------------------- */}
            <TestimonialsSection testimonials={cmsTestimonials} />

            {/* -------------------------------------------------------------------- */}
            {/* INDEPENDENT MEDIA LOGO SLIDING STRIP                                 */}
            {/* -------------------------------------------------------------------- */}
            <MediaLogosStrip />
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* SECTION 2.2: ELECTION READINESS CALCULATOR                               */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'readiness' && (
          <div className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Campaign Readiness Score Calculator</h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Benchmark your voter outreach, booth strength, volunteer coverage, and digital momentum.
              </p>
            </div>
            <ElectionReadinessCalculator
              onOpenOnboarding={(type, tier) => openOnboardingModal(type, tier)}
            />

            <div className="pt-6 border-t border-slate-200">
              <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-amber-600" />
                <span>Deep 5-Pillar Electoral Audit Engine & Historical Reports</span>
              </h2>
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
                  Generative AI Strategy Blueprint
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">AI Campaign Planner</h1>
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
            <ServicesCatalog 
              onInquirySubmitted={(data) => openOnboardingModal(heroElectionType, 'Premium')} 
              onSelectService={handleOpenServiceDetail}
            />
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* SECTION 2.5B: INDIVIDUAL SERVICE DETAIL PAGE (/services/:slug)           */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'service-detail' && (
          <div className="py-12 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-300">
            <div>
              <button
                onClick={handleNavigateServices}
                className="inline-flex items-center space-x-2 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4 rotate-180" />
                <span>Back to Services Catalog</span>
              </button>
            </div>

            {serviceLoading ? (
              <div className="py-24 text-center space-y-4 bg-white rounded-3xl border border-slate-200 p-8">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-sm font-bold text-slate-700">Loading Campaign Service Details...</p>
              </div>
            ) : serviceError || !currentServiceDetail ? (
              <div className="py-20 text-center bg-white rounded-3xl border border-slate-200 p-8 space-y-4">
                <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
                <h3 className="text-xl font-black text-slate-900">Service Not Found or Unpublished</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {serviceError || 'The requested service slug does not exist in our active catalog registry or may be unpublished.'}
                </p>
                <div>
                  <button
                    onClick={handleNavigateServices}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Return to Services Catalog
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
                {currentServiceDetail.imageUrl && (
                  <div className="relative w-full h-72 sm:h-96 bg-slate-900 overflow-hidden">
                    <img
                      src={currentServiceDetail.imageUrl}
                      alt={currentServiceDetail.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
                    <div className="absolute top-4 left-4">
                      <span className="px-3.5 py-1.5 bg-blue-600 text-white text-xs font-black rounded-xl uppercase tracking-wider shadow-md">
                        {currentServiceDetail.categoryLabel || currentServiceDetail.category}
                      </span>
                    </div>
                  </div>
                )}

                <div className="p-6 sm:p-10 lg:p-12 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
                    <div>
                      <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-lg uppercase tracking-wider border border-blue-200">
                        {currentServiceDetail.categoryLabel || currentServiceDetail.category}
                      </span>
                      <h1 className="text-2xl sm:text-4xl font-black text-slate-900 mt-2">
                        {currentServiceDetail.title}
                      </h1>
                    </div>
                    <div className="bg-blue-600 text-white px-5 py-3 rounded-2xl shadow-md text-sm font-black">
                      {currentServiceDetail.pricing || 'Custom Pricing'}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Service Overview</h2>
                    <p className="text-base text-slate-700 leading-relaxed font-medium">
                      {currentServiceDetail.description}
                    </p>
                  </div>

                  {currentServiceDetail.detailedDescription && currentServiceDetail.detailedDescription !== currentServiceDetail.description && (
                    <div className="space-y-4 pt-4 border-t border-slate-100">
                      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Detailed Scope &amp; Architecture</h2>
                      <div className="text-sm sm:text-base text-slate-700 whitespace-pre-line leading-relaxed">
                        {currentServiceDetail.detailedDescription}
                      </div>
                    </div>
                  )}

                  {Array.isArray(currentServiceDetail.features) && currentServiceDetail.features.length > 0 && (
                    <div className="space-y-4 pt-6 border-t border-slate-100">
                      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Included Features &amp; Deliverables</h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {currentServiceDetail.features.map((feat, idx) => (
                          <div key={idx} className="flex items-center space-x-2.5 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs font-bold text-slate-800">
                            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-8 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={handleNavigateServices}
                      className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                    >
                      Back to Catalog
                    </button>
                    <button
                      onClick={() => openOnboardingModal(heroElectionType, currentServiceDetail.title)}
                      className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs transition-colors cursor-pointer shadow-md flex items-center space-x-2"
                    >
                      <span>{currentServiceDetail.ctaText || 'Request Service Deployment'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* SECTION 2.6: SUCCESS STORIES                                             */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'case-studies' && (
          <div className="py-12 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-300">
            <div className="text-center max-w-2xl mx-auto">
              <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-black uppercase tracking-wider">
                Proven Electoral Outcomes
              </span>
              <h1 className="text-3xl font-black text-slate-900 mt-2">Candidate Success Stories</h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Real election outcomes powered by AI constituency intelligence across Assembly, Municipal & Lok Sabha seats.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex justify-center space-x-2 text-xs font-bold flex-wrap gap-y-2">
              {['All', 'Lok Sabha', 'Assembly', 'MLC', 'Municipal', 'Panchayat'].map((tag) => (
                <button
                  key={tag}
                  onClick={async () => {
                    setCaseStudyFilter(tag);
                    const data = await fetchPublicSuccessStoriesApi(tag);
                    if (Array.isArray(data)) setCaseStudies(data);
                  }}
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
              {filteredCaseStudies.map((cs) => {
                const electionType = cs.electionType || cs.election_type || cs.tag || 'Assembly';
                const party = cs.partyOrCandidate || cs.party_or_candidate || cs.party || 'Candidate';
                const description = cs.description || cs.summary || '';
                const votersReached = cs.votersReached || cs.voters_reached || 'N/A';
                const outcomeResult = cs.outcomeResult || cs.outcome_result || cs.result || 'N/A';

                return (
                  <div key={cs.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all space-y-4 flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-extrabold border border-blue-200">
                          {electionType} Election
                        </span>
                        <span className="text-xs font-bold text-slate-500">{party}</span>
                      </div>

                      <h3 className="text-xl font-black text-slate-900">{cs.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed font-medium">{description}</p>

                      <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                          <div className="text-[10px] text-slate-500 font-bold uppercase">Population</div>
                          <div className="font-extrabold text-slate-900 mt-0.5">{cs.population || 'N/A'}</div>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                          <div className="text-[10px] text-slate-500 font-bold uppercase">Voters Reached</div>
                          <div className="font-extrabold text-blue-700 mt-0.5">{votersReached}</div>
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center justify-between">
                      <span>🏆 Outcome Result:</span>
                      <span className="text-emerald-700 font-black">{outcomeResult}</span>
                    </div>
                  </div>
                );
              })}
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
                Transparent Plans
              </span>
              <h1 className="text-3xl font-black text-slate-900 mt-2">Campaign Pricing Tiers</h1>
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
                Political Strategy Insights
              </span>
              <h1 className="text-3xl font-black text-slate-900">Electoral Intelligence &amp; Strategy Blog</h1>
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
              {filteredArticles.length === 0 ? (
                <div className="col-span-full py-16 text-center bg-white rounded-3xl border border-slate-200 p-8 space-y-3">
                  <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
                  <h2 className="text-base font-bold text-slate-700">No blog articles found</h2>
                  <p className="text-xs text-slate-400">Try adjusting your search query or selected category filter.</p>
                </div>
              ) : (
                filteredArticles.map((art) => (
                  <article
                    key={art.id}
                    className="bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between overflow-hidden group hover:border-blue-300"
                  >
                    <a
                      href={art.slug ? `/blogs/${art.slug}` : '/blogs'}
                      onClick={(e) => handleOpenBlogArticle(art, e)}
                      className="flex-1 flex flex-col justify-between cursor-pointer"
                    >
                      {/* Featured Image (Cloudinary or Default) */}
                      {art.imageUrl && (
                        <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                          <img
                            src={art.imageUrl}
                            alt={art.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          {art.isFeatured && (
                            <div className="absolute top-3 left-3 bg-amber-500 text-white text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider shadow-sm flex items-center space-x-1">
                              <Sparkles className="w-3 h-3" />
                              <span>Featured</span>
                            </div>
                          )}
                          <div className="absolute bottom-3 right-3 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                            {art.readTime || '5 min read'}
                          </div>
                        </div>
                      )}

                      <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
                              {art.category}
                            </span>
                            <span className="text-slate-400">{art.date} {!art.imageUrl && `• ${art.readTime}`}</span>
                          </div>

                          <h2 className="text-lg font-extrabold text-slate-900 leading-snug group-hover:text-blue-600 transition-colors">
                            {art.title}
                          </h2>
                          <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                            {art.excerpt}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
                          <div className="flex items-center space-x-2">
                            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px] font-black">
                              {art.author ? art.author.charAt(0) : 'A'}
                            </div>
                            <span className="text-slate-600 text-[11px] truncate max-w-[120px]">{art.author || 'Campaign Desk'}</span>
                          </div>

                          <span className="text-blue-600 flex items-center space-x-1 group-hover:translate-x-1 transition-transform">
                            <span>Read Article</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </a>
                  </article>
                ))
              )}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* SECTION 2.8B: INDIVIDUAL BLOG ARTICLE PAGE (/blogs/:slug)                  */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'blog-detail' && (
          <div className="py-12 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-300">
            <div>
              <button
                onClick={handleNavigateBlogs}
                className="inline-flex items-center space-x-2 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4 rotate-180" />
                <span>Back to Electoral Intelligence Blog</span>
              </button>
            </div>

            {blogLoading ? (
              <div className="py-24 text-center space-y-4 bg-white rounded-3xl border border-slate-200 p-8">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-sm font-bold text-slate-700">Loading Intelligence Report...</p>
              </div>
            ) : blogError || !currentBlogDetail ? (
              <div className="py-20 text-center bg-white rounded-3xl border border-slate-200 p-8 space-y-4">
                <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
                <h3 className="text-xl font-black text-slate-900">Article Not Found or Unpublished</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {blogError || 'The requested article slug does not exist in our active publication registry or may be stored as a draft.'}
                </p>
                <div>
                  <button
                    onClick={handleNavigateBlogs}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Return to Blog Listing
                  </button>
                </div>
              </div>
            ) : (
              <article className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
                {currentBlogDetail.imageUrl && (
                  <div className="relative w-full h-72 sm:h-96 bg-slate-900 overflow-hidden">
                    <img
                      src={currentBlogDetail.imageUrl}
                      alt={currentBlogDetail.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                    {currentBlogDetail.isFeatured && (
                      <div className="absolute top-4 left-4 bg-amber-500 text-white text-xs font-black px-3 py-1.5 rounded-xl uppercase tracking-wider shadow-lg flex items-center space-x-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Featured Intelligence Report</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="p-6 sm:p-10 lg:p-12 space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div className="flex items-center space-x-2 text-xs">
                      <span className="px-3 py-1 bg-blue-600 text-white font-bold rounded-lg uppercase tracking-wider text-[11px]">
                        {currentBlogDetail.category}
                      </span>
                    </div>

                    <button
                      onClick={() => handleCopyArticleLink(currentBlogDetail)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer border border-slate-200"
                      title="Copy article link"
                    >
                      {copiedArticleId === (currentBlogDetail.id || 'current') ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-600 font-bold">Copied Link!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-500" />
                          <span>Share / Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 font-medium">
                    <div className="flex items-center space-x-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black flex items-center justify-center text-sm shadow-md">
                        {currentBlogDetail.author ? currentBlogDetail.author.charAt(0) : 'A'}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {currentBlogDetail.author || 'Campaign Desk'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {currentBlogDetail.authorRole || 'Political Strategy & War Room Intelligence'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span className="flex items-center space-x-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{currentBlogDetail.date || 'Aug 2026'}</span>
                      </span>
                      <span>•</span>
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{currentBlogDetail.readTime || '5 min read'}</span>
                      </span>
                    </div>
                  </div>

                  <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-slate-900 leading-tight tracking-tight">
                    {currentBlogDetail.title}
                  </h1>

                  {currentBlogDetail.excerpt && (
                    <div className="p-5 sm:p-6 bg-gradient-to-r from-blue-50/80 via-indigo-50/40 to-slate-50 border-l-4 border-blue-600 rounded-2xl text-slate-800 text-sm sm:text-base font-medium leading-relaxed">
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-700 block mb-1">
                        Executive Brief:
                      </span>
                      "{currentBlogDetail.excerpt}"
                    </div>
                  )}

                  <div className="text-base sm:text-lg text-slate-700 whitespace-pre-line leading-relaxed sm:leading-loose font-normal pt-2 space-y-4">
                    {currentBlogDetail.content}
                  </div>

                  {currentBlogDetail.tags && currentBlogDetail.tags.length > 0 && (
                    <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-500 mr-1">Topics:</span>
                      {currentBlogDetail.tags.map((t, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </article>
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
              <h1 className="text-3xl font-black">Citizen Services &amp; Booth Finder</h1>
              <p className="text-xs sm:text-sm text-slate-300">
                Search your polling booth location or report local ward issues directly to candidate campaign officers.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Voter Booth Lookup Tool */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-lg font-extrabold text-slate-900 flex items-center space-x-2">
                    <Search className="w-5 h-5 text-emerald-600" />
                    <span>Polling Booth Locator</span>
                  </h2>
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
                      <h3 className="font-extrabold text-sm text-slate-900">Polling Booth Search Disabled</h3>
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
                          {dynamicAssemblies.map((acOpt, idx) => (
                            <option key={idx} value={acOpt}>
                              {acOpt === 'All' ? 'All Assembly Constituencies (Universal Scope)' : acOpt}
                            </option>
                          ))}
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
                                <div className="flex items-center space-x-2">
                                  <span className="px-2 py-0.5 bg-emerald-200 text-emerald-900 rounded font-mono font-black text-[10px]">
                                    {resItem.epicNo}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedSlipVoter({
                                        voterId: resItem.voterId || resItem.serialNo,
                                        epicNo: resItem.epicNo
                                      });
                                    }}
                                    className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded text-[10px] flex items-center space-x-1 cursor-pointer"
                                  >
                                    <Download className="w-3 h-3 text-emerald-300" />
                                    <span>Get Voter Slip</span>
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2 text-[11px]">
                                <div><span className="text-slate-500 block">Elector Name:</span> <strong className="text-slate-900 font-extrabold">{resItem.name}</strong></div>
                                <div><span className="text-slate-500 block">Gender / Category:</span> <strong className="text-slate-900 font-bold">{resItem.genderAge}</strong></div>
                                <div><span className="text-slate-500 block">Constituency:</span> <strong className="text-slate-900 font-bold">{resItem.constituency}</strong></div>
                                <div><span className="text-slate-500 block">Ward & Serial No:</span> <strong className="text-slate-900 font-bold">{resItem.ward} (#Serial {resItem.serialNo})</strong></div>
                              </div>

                              {resItem.hierarchyPath && (
                                <div className="p-2 bg-emerald-100/60 rounded-xl border border-emerald-200 text-[10px] text-emerald-950 font-medium">
                                  <span className="font-extrabold block text-[9px] uppercase tracking-wider text-emerald-900">Resolved Electoral Hierarchy (Voter → India):</span>
                                  <span className="font-mono text-emerald-900 font-bold mt-0.5 block">{resItem.hierarchyPath}</span>
                                </div>
                              )}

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
                                    setSelectedSlipVoter({
                                      voterId: resItem.voterId || resItem.serialNo,
                                      epicNo: resItem.epicNo
                                    });
                                  }}
                                  className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-[11px] flex items-center justify-center space-x-1 cursor-pointer"
                                >
                                  <Download className="w-3 h-3 text-emerald-400" />
                                  <span>Get Voter Slip</span>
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
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-slate-900 flex items-center space-x-2">
                    <MessageSquare className="w-5 h-5 text-blue-600" />
                    <span>Report Ward Grievance</span>
                  </h2>
                  <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 text-[10px] rounded-full font-black uppercase tracking-wider border border-blue-200">
                    Direct War Room Intake
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  Submit localized civic problems (roads, sanitation, water, power, security) directly to the election campaign war room and ward coordinators.
                </p>

                {issueSubmitted && submittedReceipt ? (
                  <div className="p-6 bg-emerald-50/90 border border-emerald-200 rounded-2xl space-y-4 text-xs animate-in zoom-in-95 duration-200">
                    <div className="flex items-start space-x-3">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <span className="px-2 py-0.5 bg-emerald-200/80 text-emerald-900 text-[10px] font-black rounded-md uppercase tracking-wider">
                          Grievance Logged Successfully
                        </span>
                        <h3 className="text-sm font-black text-emerald-950">
                          Your Ward Grievance Has Been Registered!
                        </h3>
                        <p className="text-emerald-800 text-[11px]">
                          Thank you for participating in civic governance. Your complaint has been assigned to the constituency war room desk and local ward coordinator.
                        </p>
                      </div>
                    </div>

                    {/* Receipt Card */}
                    <div className="bg-white p-4 rounded-xl border border-emerald-200/80 shadow-2xs space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-slate-100 gap-2">
                        <div>
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Grievance Ticket ID</span>
                          <div className="flex items-center space-x-2 font-mono text-sm font-black text-slate-900">
                            <span>{submittedReceipt.ticketNo}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyReceiptTicket(submittedReceipt.ticketNo)}
                              className="text-slate-400 hover:text-blue-600 p-1 rounded-md transition-colors"
                              title="Copy Ticket ID"
                            >
                              {copiedReceiptTicket ? (
                                <Check className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                        <div className="text-left sm:text-right">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Target SLA Window</span>
                          <span className="text-xs font-black text-blue-700">24 – 48 Hours Turnaround</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Category:</span>
                          <strong className="text-slate-800 font-bold">{submittedReceipt.data.category}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Ward / Zone:</span>
                          <strong className="text-slate-800 font-bold">{submittedReceipt.data.ward}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Priority / Severity:</span>
                          <strong className="text-slate-800 font-bold">{submittedReceipt.data.severity} Priority</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Status:</span>
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded font-bold text-[10px]">
                            Dispatched to War Room
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-emerald-800">
                        Keep your ticket ID saved for future status inquiries.
                      </span>
                      <button
                        type="button"
                        onClick={handleResetGrievanceForm}
                        className="w-full sm:w-auto px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-xs"
                      >
                        Submit Another Grievance
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleIssueSubmit} className="space-y-3.5 text-xs">
                    {/* Citizen Info Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block font-bold text-slate-700">Your Full Name</label>
                          <label className="flex items-center space-x-1 cursor-pointer text-[10px] text-slate-500">
                            <input
                              type="checkbox"
                              checked={issueForm.isAnonymous}
                              onChange={(e) => setIssueForm({ ...issueForm, isAnonymous: e.target.checked })}
                              className="rounded text-blue-600 focus:ring-blue-500"
                            />
                            <span>Anonymous</span>
                          </label>
                        </div>
                        <input
                          type="text"
                          disabled={issueForm.isAnonymous}
                          placeholder={issueForm.isAnonymous ? 'Reporting anonymously' : 'e.g. Ramesh Chandra'}
                          value={issueForm.isAnonymous ? '' : issueForm.citizenName}
                          onChange={(e) => setIssueForm({ ...issueForm, citizenName: e.target.value })}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden disabled:bg-slate-100 disabled:text-slate-400"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Mobile / WhatsApp Number</label>
                        <input
                          type="tel"
                          placeholder="+91 98390 12345 (for SMS updates)"
                          value={issueForm.citizenPhone}
                          onChange={(e) => setIssueForm({ ...issueForm, citizenPhone: e.target.value })}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Issue Category *</label>
                        <select
                          value={issueForm.category}
                          onChange={(e) => setIssueForm({ ...issueForm, category: e.target.value })}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-blue-500 outline-hidden"
                        >
                          <option value="Roads & Lighting">Roads & Street Lighting</option>
                          <option value="Water Supply">Water Supply & Drainage</option>
                          <option value="Public Sanitation">Public Sanitation & Waste Clearance</option>
                          <option value="Electricity & Power">Electricity & Power Outages</option>
                          <option value="Healthcare & PHC">Healthcare & Dispensary</option>
                          <option value="Law & Order">Law & Order / Local Safety</option>
                          <option value="Transport & Traffic">Transport & Traffic Congestion</option>
                          <option value="Education & Anganwadi">School & Anganwadi Infrastructure</option>
                          <option value="Ration & PDS">Ration & PDS Distribution</option>
                          <option value="Other Civic Grievance">Other Civic Grievance</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Urgency / Severity</label>
                        <select
                          value={issueForm.severity}
                          onChange={(e) => setIssueForm({ ...issueForm, severity: e.target.value })}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-blue-500 outline-hidden"
                        >
                          <option value="Low">Low (General suggestion / cosmetic)</option>
                          <option value="Medium">Medium (Standard civic problem)</option>
                          <option value="High">High (Major daily disruption)</option>
                          <option value="Critical">Critical (Immediate safety / hazard)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Location / Ward *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Ward 12 (Assi Ghat & Nagwa)"
                          value={issueForm.ward}
                          onChange={(e) => setIssueForm({ ...issueForm, ward: e.target.value })}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Landmark / Nearest Pole</label>
                        <input
                          type="text"
                          placeholder="e.g. Near Tulsi Akhada, Transformer #4"
                          value={issueForm.landmark}
                          onChange={(e) => setIssueForm({ ...issueForm, landmark: e.target.value })}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Brief Subject / Summary</label>
                      <input
                        type="text"
                        placeholder="e.g. Open drain overflowing on main road after rain"
                        value={issueForm.title}
                        onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Detailed Description of the Issue *</label>
                      <textarea
                        rows={3}
                        required
                        placeholder="Please describe what is happening, how long it has persisted, and how many households are affected..."
                        value={issueForm.description}
                        onChange={(e) => setIssueForm({ ...issueForm, description: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingGrievance}
                      className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-colors cursor-pointer flex items-center justify-center space-x-2"
                    >
                      {isSubmittingGrievance ? (
                        <>
                          <Clock className="w-4 h-4 animate-spin" />
                          <span>Transmitting to Campaign War Room...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Submit Ward Grievance & Get Ticket</span>
                        </>
                      )}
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
              <h1 className="text-3xl sm:text-4xl font-black text-slate-900">Get in Touch</h1>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                Our political technology specialists are available to consult on your constituency election plan.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 bg-white rounded-3xl border border-slate-200 text-center space-y-2 shadow-xs">
                <Mail className="w-6 h-6 text-blue-600 mx-auto" />
                <h2 className="font-bold text-slate-900 text-sm">Email Consultation</h2>
                <p className="text-xs text-slate-500">{email}</p>
              </div>

              <div className="p-6 bg-white rounded-3xl border border-slate-200 text-center space-y-2 shadow-xs">
                <Phone className="w-6 h-6 text-emerald-600 mx-auto" />
                <h2 className="font-bold text-slate-900 text-sm">Campaign Helpline</h2>
                <p className="text-xs text-slate-500">{phone}</p>
              </div>

              <div className="p-6 bg-white rounded-3xl border border-slate-200 text-center space-y-2 shadow-xs">
                <Building className="w-6 h-6 text-amber-600 mx-auto" />
                <h2 className="font-bold text-slate-900 text-sm">War Room Headquarters</h2>
                <p className="text-xs text-slate-500">{address}</p>
              </div>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 max-w-2xl mx-auto shadow-xs">
              <div className="text-center mb-6">
                <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold mb-2">
                  <Send className="w-3.5 h-3.5" />
                  <span>Direct War Room Hotline</span>
                </div>
                <h2 className="text-xl font-black text-slate-900">Send Us an Inquiry</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Inquiries are logged automatically into our Super Admin War Room dispatch queue.
                </p>
              </div>

              {contactError && (
                <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{contactError}</span>
                </div>
              )}
              
              {submittedContactRecord ? (
                <div className="p-6 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl text-left space-y-3">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                    <h4 className="font-black text-base">Inquiry Submitted Successfully!</h4>
                  </div>
                  <p className="text-xs text-emerald-800">
                    Thank you, <strong>{submittedContactRecord.name}</strong>. Your message has been stored in the database and assigned to a Super Admin strategist.
                  </p>
                  
                  <div className="bg-white/80 p-3.5 rounded-xl border border-emerald-200 space-y-1.5 text-xs text-slate-700">
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-500">Ticket / Ingest ID:</span>
                      <span className="font-mono font-bold text-blue-700">{submittedContactRecord.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-500">Full Name:</span>
                      <span className="font-bold text-slate-900">{submittedContactRecord.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-500">Email Address:</span>
                      <span className="text-slate-900">{submittedContactRecord.email}</span>
                    </div>
                    {submittedContactRecord.phone && (
                      <div className="flex justify-between">
                        <span className="font-semibold text-slate-500">Phone Number:</span>
                        <span className="text-slate-900">{submittedContactRecord.phone}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-500">Submitted Date/Time:</span>
                      <span className="text-slate-900 font-medium">
                        {submittedContactRecord.submittedAt || new Date().toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-1 border-t border-emerald-100">
                      <span className="font-semibold text-slate-500">Status:</span>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold text-[10px] uppercase">
                        {submittedContactRecord.status || 'New'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 text-center">
                    <button
                      onClick={() => setSubmittedContactRecord(null)}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-xs shadow-xs transition-colors cursor-pointer"
                    >
                      Send Another Message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rajesh Sharma"
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Email Address <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="rajesh.sharma@example.com"
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Phone Number <span className="text-slate-400 font-normal">(optional)</span>
                      </label>
                      <input
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={contactForm.phone}
                        onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Subject / Topic
                      </label>
                      <select
                        value={contactForm.subject}
                        onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                      >
                        <option value="Parliamentary & Assembly War Room Inquiry">Parliamentary & Assembly War Room</option>
                        <option value="Booth-Level Intel & Voter Micro-Targeting">Booth-Level Intel & Voter Micro-Targeting</option>
                        <option value="AI Rally Speech & Dialect Generator">AI Rally Speech & Dialect Generator</option>
                        <option value="Volunteer GPS Tracking & Canvassing">Volunteer GPS Tracking & Canvassing</option>
                        <option value="Pricing & Enterprise Custom Deployment">Pricing & Enterprise Custom Deployment</option>
                        <option value="General Question / Partnership">General Question / Partnership</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Message <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={4}
                      required
                      placeholder="Please specify your constituency, upcoming election timeline, or requirements..."
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={isSubmittingContact}
                      className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-bold rounded-xl text-xs shadow-xs transition-colors flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      {isSubmittingContact ? (
                        <span>Logging Inquiry to Super Admin...</span>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Submit Contact Inquiry</span>
                        </>
                      )}
                    </button>
                    <p className="text-[11px] text-slate-400 text-center mt-2">
                      🔒 Secure submission. Information is treated strictly under NDA and DPDP 2023 guidelines.
                    </p>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* POLICIES & STATUTORY COMPLIANCE PUBLIC PAGE                              */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'policies' && (
          <div className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-300">
            <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-8 rounded-3xl shadow-md space-y-2">
              <span className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs font-bold border border-blue-400/30">
                Official Legal Repository
              </span>
              <h1 className="text-3xl font-black">Statutory Policies &amp; Data Governance</h1>
              <p className="text-xs sm:text-sm text-slate-300">
                Comprehensive governance protocols, DPDP Act 2023 adherence, and ECI Model Code of Conduct operating standards.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {cmsPolicies.map((pol) => {
                const normPol = normalizePolicySlug(pol.slug || pol.id);
                const polHref = getPathForPublicTab(
                  ['privacy-policy', 'cookies-policy', 'terms-and-conditions'].includes(normPol) ? normPol : 'privacy-policy'
                );
                return (
                  <a
                    key={pol.id}
                    href={polHref}
                    onClick={(e) => handleNavigatePolicy(pol.slug || pol.id, polHref, e)}
                    className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all cursor-pointer space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                        {pol.badge || 'Official Legal Document'}
                      </span>
                      <h2 className="text-lg font-bold text-slate-900">{pol.title}</h2>
                      <p className="text-xs text-slate-500">{pol.subtitle || 'Statutory legal framework governing candidate data handling and privacy.'}</p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-600">
                      <span>Last Updated: {pol.lastUpdated || 'Aug 2026'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* FULL-PAGE STATUTORY LEGAL DOCUMENTS (PRIVACY, COOKIES, TERMS)            */}
        {/* ------------------------------------------------------------------------ */}
        {(activeTab === 'privacy-policy' || activeTab === 'cookies-policy' || activeTab === 'terms-and-conditions') && (
          <PublicPolicyPage
            slug={currentPolicySlug || activeTab}
            policies={cmsPolicies}
            branding={platformBranding}
            embedded={true}
            onNavigateHome={() => setActiveTab('home', '/')}
            onNavigatePoliciesHub={() => setActiveTab('policies', '/policies')}
            onNavigateContact={() => setActiveTab('contact', '/contact')}
            onNavigatePolicy={(targetSlug, targetHref) => handleNavigatePolicy(targetSlug, targetHref)}
          />
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* FREQUENTLY ASKED QUESTIONS (FAQ) PUBLIC PAGE                             */}
        {/* ------------------------------------------------------------------------ */}
        {(activeTab === 'faq' || activeTab === 'faqs') && (
          <div className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-300">
            <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 text-white p-8 rounded-3xl shadow-md space-y-2">
              <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-xs font-bold border border-purple-400/30">
                Help &amp; Knowledge Center
              </span>
              <h1 className="text-3xl font-black">Frequently Asked Questions</h1>
              <p className="text-xs sm:text-sm text-slate-300">
                Find clear answers regarding platform capabilities, onboarding procedures, booth intelligence, and data security.
              </p>
            </div>

            <div className="space-y-4">
              {cmsFaqs.map((faq, idx) => (
                <div key={faq.id || idx} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-2">
                  <div className="flex items-center space-x-2 text-[11px] font-bold text-purple-700">
                    <span className="px-2.5 py-0.5 bg-purple-50 rounded-md border border-purple-200">{faq.category || 'General Overview'}</span>
                    <span className="text-slate-400">Audience: {faq.audience || 'All'}</span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900">{faq.question}</h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-1 whitespace-pre-line">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* PUBLIC ELECTION CALENDAR & ROADMAP ROUTE                                 */}
        {/* ------------------------------------------------------------------------ */}
        {(activeTab === 'election-calendar' || activeTab === 'calendar') && (
          <div className="animate-in fade-in duration-300">
            <PublicElectionCalendar onNavigateHome={() => setActiveTab('home')} />
          </div>
        )}

        {/* ------------------------------------------------------------------------ */}
        {/* ABOUT PAGE ROUTE                                                         */}
        {/* ------------------------------------------------------------------------ */}
        {activeTab === 'about' && (
          <div className="animate-in fade-in duration-300 bg-white">
            <AboutPage onOpenOnboarding={(type, tier) => openOnboardingModal(type, tier)} />
          </div>
        )}

      </main>

      {/* ======================================================================== */}
      {/* COMPACT LIGHT NEWSLETTER & ELECTION INTEL SUBSCRIPTION STRIPE (SECTION 2.10) */}
      {/* ======================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-10">
        <div 
          className="relative py-6 sm:py-7 px-5 sm:px-8 lg:px-10 rounded-2xl sm:rounded-3xl border border-indigo-200/70 shadow-lg shadow-indigo-100/60 overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #DBEAFE 0%, #E0E7FF 45%, #EDE9FE 75%, #D1FAE5 100%)' }}
        >
          {/* Subtle Ambient Radial Glow & Mint Accent Highlights */}
          <div className="absolute -left-16 -bottom-16 w-60 h-60 bg-blue-400/15 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -right-16 -top-16 w-64 h-64 bg-emerald-400/20 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-400 via-[#10B981] to-purple-400 opacity-60" />

          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-5 lg:gap-8">
            
            {/* Left Side: Compact Title & Supporting Text */}
            <div className="space-y-1 text-center lg:text-left max-w-2xl">
              <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-indigo-900/10 text-indigo-900 text-[11px] font-bold border border-indigo-300/60 mb-1 backdrop-blur-xs">
                <Mail className="w-3 h-3 text-indigo-700 shrink-0" />
                <span>Weekly Intelligence Bulletin</span>
              </div>
              <h2 className="text-lg sm:text-xl lg:text-2xl font-black text-indigo-950 tracking-tight">
                Subscribe to Election War Room Insights
              </h2>
              <p className="text-xs text-indigo-900/80 font-medium leading-relaxed">
                Confidential booth strategies, turnout trends & AI playbooks delivered every Thursday. No spam.
              </p>
            </div>

            {/* Right Side: Compact Horizontal Form Controls */}
            <div className="w-full lg:w-auto space-y-2 shrink-0">
              {newsletterFeedback && (
                <div className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 ${
                  newsletterFeedback.type === 'success'
                    ? 'bg-emerald-50 border border-emerald-300 text-emerald-900 shadow-2xs'
                    : 'bg-rose-50 border border-rose-300 text-rose-900 shadow-2xs'
                }`}>
                  {newsletterFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  )}
                  <span>{newsletterFeedback.message}</span>
                </div>
              )}

              <form
                onSubmit={(e) => handleNewsletterSubmit(e, 'Website Main Newsletter Section')}
                className="flex flex-col sm:flex-row items-center gap-2 max-w-xl mx-auto lg:max-w-none"
              >
                <input
                  type="text"
                  placeholder="Name (optional)"
                  value={newsletterName}
                  onChange={(e) => setNewsletterName(e.target.value)}
                  className="w-full sm:w-36 px-3.5 py-2.5 bg-white text-slate-900 placeholder:text-slate-400 border border-indigo-200/80 rounded-xl text-xs font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 shadow-2xs transition-all h-10"
                />
                <input
                  type="email"
                  required
                  placeholder="Enter email address..."
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  className="w-full sm:w-64 px-3.5 py-2.5 bg-white text-slate-900 placeholder:text-slate-400 border border-indigo-200/80 rounded-xl text-xs font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 shadow-2xs transition-all h-10"
                />
                <button
                  type="submit"
                  disabled={isSubscribing}
                  className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-indigo-700 via-indigo-800 to-purple-800 hover:from-indigo-600 hover:to-purple-700 disabled:opacity-60 text-white font-extrabold rounded-xl text-xs shadow-md hover:shadow-indigo-600/25 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center space-x-1.5 shrink-0 h-10"
                >
                  {isSubscribing ? (
                    <span>Subscribing...</span>
                  ) : (
                    <>
                      <span>Subscribe</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </form>
            </div>

          </div>
        </div>
      </section>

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
      {/* SUPER-PREMIUM STRONG GRADIENT PUBLIC FOOTER WITH BRANDING & LEGAL        */}
      {/* ======================================================================== */}
      <footer className="bg-gradient-to-br from-blue-700 via-indigo-800 to-violet-900 text-white py-16 border-t border-indigo-400/30 text-sm mt-auto relative overflow-hidden shadow-2xl">
        {/* Subtle Background Radial Glow Effects for Depth */}
        <div className="absolute -top-32 left-1/4 w-[600px] h-[600px] bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 right-1/4 w-[600px] h-[600px] bg-purple-500/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 sm:gap-12 relative z-10">
          
          {/* Column 1: Platform Brand & Mission */}
          <div className="space-y-4">
            <DynamicLogo
              logoIcon={platformBranding?.logoIcon}
              logoUrl={platformBranding?.logoUrl}
              navbarLogoUrl={platformBranding?.navbarLogoUrl}
              footerLogoUrl={platformBranding?.footerLogoUrl}
              brandName={brandName}
              tagline={tagline}
              size="w-36-h-12"
              dark={true}
              isFooter={true}
              layout="vertical"
              showLogo={platformBranding?.showFooterLogo !== false}
              showBrandName={true}
              showTagline={true}
            />
            <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed font-medium">
              Next-generation election intelligence operating system empowering political candidates with booth analytics, speech generation, and volunteer management.
            </p>
            <div className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-2xl bg-white/10 border border-white/20 text-xs text-white font-bold backdrop-blur-md shadow-sm">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>ECI Model Code & DPDP 2023 Compliant</span>
            </div>
          </div>

          {/* Column 2: Public Navigation Links */}
          <div>
            <h3 className="text-white font-black mb-4 text-xs sm:text-sm uppercase tracking-wider flex items-center space-x-2">
              <Compass className="w-4 h-4 text-blue-200" />
              <span>Platform &amp; Navigation</span>
            </h3>
            <ul className="space-y-2.5 text-sm font-semibold">
              <li>
                <a href="/" onClick={(e) => handleNavigatePublic(e, 'home', '/')} className="text-blue-100/90 hover:text-white transition-colors cursor-pointer flex items-center space-x-1.5 group">
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">Home</span>
                </a>
              </li>
              <li>
                <a
                  href={`/${aboutSlug}`}
                  onClick={handleNavigateAbout}
                  className="text-blue-100/90 hover:text-white transition-colors cursor-pointer flex items-center space-x-1.5 group"
                >
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">About</span>
                </a>
              </li>
              <li>
                <a href="/readiness-calculator" onClick={(e) => handleNavigatePublic(e, 'readiness', '/readiness-calculator')} className="text-blue-100/90 hover:text-white transition-colors cursor-pointer flex items-center space-x-1.5 group">
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">Readiness Calculator</span>
                </a>
              </li>
              <li>
                <a href="/ai-planner" onClick={(e) => handleNavigatePublic(e, 'planner', '/ai-planner')} className="text-blue-100/90 hover:text-white transition-colors cursor-pointer flex items-center space-x-1.5 group">
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">AI Campaign Planner</span>
                </a>
              </li>
              <li>
                <a href="/services" onClick={handleNavigateServices} className="text-blue-100/90 hover:text-white transition-colors cursor-pointer flex items-center space-x-1.5 group">
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">Services</span>
                </a>
              </li>
              <li>
                <a href="/success-stories" onClick={(e) => handleNavigatePublic(e, 'case-studies', '/success-stories')} className="text-blue-100/90 hover:text-white transition-colors cursor-pointer flex items-center space-x-1.5 group">
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">Success Stories</span>
                </a>
              </li>

              <li>
                <a href="/blogs" onClick={handleNavigateBlogs} className="text-blue-100/90 hover:text-white transition-colors cursor-pointer flex items-center space-x-1.5 group">
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">Blogs</span>
                </a>
              </li>
              <li>
                <a href="/citizen-portal" onClick={(e) => handleNavigatePublic(e, 'citizen', '/citizen-portal')} className="text-emerald-300 hover:text-emerald-200 font-extrabold transition-colors cursor-pointer flex items-center space-x-1.5 group">
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">Citizen Portal</span>
                </a>
              </li>
              <li>
                <a href="/contact" onClick={(e) => handleNavigatePublic(e, 'contact', '/contact')} className="text-amber-300 hover:text-amber-200 font-extrabold transition-colors cursor-pointer flex items-center space-x-1.5 group">
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">Contact Us</span>
                </a>
              </li>
              {platformBranding?.mobileAppConfig?.footerLinkEnabled !== false && (
                <li>
                  <button onClick={() => {
                    setActiveTab('home', '/');
                    setTimeout(() => {
                      const el = document.getElementById('download-voterise-app-section');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }, 100);
                  }} className="text-amber-300 hover:text-amber-200 font-extrabold transition-colors cursor-pointer flex items-center space-x-1.5 group">
                    <Smartphone className="w-4 h-4 text-amber-400" />
                    <span className="group-hover:translate-x-1.5 transition-transform duration-200">{platformBranding?.mobileAppConfig?.footerLinkText || 'Download App'}</span>
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Column 3: Dynamic Contact Details */}
          <div>
            <h3 className="text-white font-black mb-4 text-xs sm:text-sm uppercase tracking-wider flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-blue-200" />
              <span>Contact &amp; Headquarters</span>
            </h3>
            <div className="space-y-4 text-sm">
              <div className="flex items-start space-x-3">
                <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 text-white shrink-0 mt-0.5 backdrop-blur-xs">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[11px] text-blue-200/80 block font-bold uppercase tracking-wider">Headquarters</span>
                  <span className="text-white font-extrabold leading-snug">{address}</span>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 text-white shrink-0 mt-0.5 backdrop-blur-xs">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[11px] text-blue-200/80 block font-bold uppercase tracking-wider">Official Inquiries</span>
                  <a href={`mailto:${email}`} className="text-white hover:text-amber-300 transition-colors font-bold break-all">
                    {email}
                  </a>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 text-white shrink-0 mt-0.5 backdrop-blur-xs">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[11px] text-blue-200/80 block font-bold uppercase tracking-wider">Helpline / Contact No</span>
                  <a href={`tel:${phone}`} className="text-amber-300 hover:text-amber-200 transition-colors font-black text-base">
                    {phone}
                  </a>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => openOnboardingModal(heroElectionType, 'Premium')}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-indigo-950 font-black shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all cursor-pointer text-center group flex items-center justify-center space-x-2"
                >
                  <Sparkles className="w-4 h-4 text-indigo-950 group-hover:rotate-12 transition-transform" />
                  <span>Get Campaign Proposal</span>
                </button>
              </div>
            </div>
          </div>

          {/* Column 4: Legal Policies, Cookies, Terms & FAQ */}
          <div>
            <h3 className="text-white font-black mb-4 text-xs sm:text-sm uppercase tracking-wider flex items-center space-x-2">
              <FileCheck2 className="w-4 h-4 text-violet-200" />
              <span>Policies, Terms &amp; FAQ</span>
            </h3>
             <ul className="space-y-3 text-sm font-semibold">
              <li>
                <a
                  href="/privacy-policy"
                  onClick={(e) => handleNavigatePolicy('privacy-policy', '/privacy-policy', e)}
                  className="text-blue-100/90 hover:text-white transition-colors cursor-pointer flex items-center space-x-2.5 group"
                >
                  <div className="p-1.5 rounded-lg bg-white/10 text-white group-hover:bg-white group-hover:text-indigo-900 transition-colors">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                  </div>
                  <span>Privacy Policy</span>
                </a>
              </li>
              <li>
                <a
                  href="/cookies-policy"
                  onClick={(e) => handleNavigatePolicy('cookies-policy', '/cookies-policy', e)}
                  className="text-blue-100/90 hover:text-white transition-colors cursor-pointer flex items-center space-x-2.5 group"
                >
                  <div className="p-1.5 rounded-lg bg-white/10 text-white group-hover:bg-white group-hover:text-indigo-900 transition-colors">
                    <Layers className="w-4 h-4 shrink-0" />
                  </div>
                  <span>Cookies Policy</span>
                </a>
              </li>
              <li>
                <a
                  href="/terms-and-conditions"
                  onClick={(e) => handleNavigatePolicy('terms-and-conditions', '/terms-and-conditions', e)}
                  className="text-blue-100/90 hover:text-white transition-colors cursor-pointer flex items-center space-x-2.5 group"
                >
                  <div className="p-1.5 rounded-lg bg-white/10 text-white group-hover:bg-white group-hover:text-indigo-900 transition-colors">
                    <FileText className="w-4 h-4 shrink-0" />
                  </div>
                  <span>Terms &amp; Conditions</span>
                </a>
              </li>
              <li>
                <a
                  href="/faq"
                  onClick={(e) => handleNavigatePublic(e, 'faq', '/faq')}
                  className="text-blue-100/90 hover:text-white transition-colors cursor-pointer flex items-center space-x-2.5 group"
                >
                  <div className="p-1.5 rounded-lg bg-white/10 text-white group-hover:bg-white group-hover:text-indigo-900 transition-colors">
                    <HelpCircle className="w-4 h-4 shrink-0" />
                  </div>
                  <span>Frequently Asked Questions</span>
                </a>
              </li>
              <li className="pt-3 border-t border-white/15 text-xs space-y-1.5">
                <div className="flex items-center space-x-1.5 text-emerald-300 font-extrabold">
                  <Lock className="w-3.5 h-3.5 text-emerald-300" />
                  <span>AES-256 Voter Encryption</span>
                </div>
                <div className="flex items-center space-x-1.5 text-blue-200 font-semibold">
                  <Check className="w-3.5 h-3.5 text-blue-200" />
                  <span>ISO 27001 Security Standard</span>
                </div>
              </li>
            </ul>
          </div>

        </div>

        {/* Footer Bottom Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 mt-12 border-t border-white/15 flex flex-col md:flex-row items-center justify-between text-xs text-blue-100/80 font-medium gap-4 relative z-10">
          <p>©2026 voterise.in All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-semibold text-blue-100/90">
            <a
              href="/privacy-policy"
              onClick={(e) => handleNavigatePolicy('privacy-policy', '/privacy-policy', e)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Privacy Policy
            </a>
            <span className="text-white/30">·</span>
            <a
              href="/cookies-policy"
              onClick={(e) => handleNavigatePolicy('cookies-policy', '/cookies-policy', e)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Cookies Policy
            </a>
            <span className="text-white/30">·</span>
            <a
              href="/terms-and-conditions"
              onClick={(e) => handleNavigatePolicy('terms-and-conditions', '/terms-and-conditions', e)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Terms &amp; Conditions
            </a>
            <span className="text-white/30">·</span>
            <a
              href="/faq"
              onClick={(e) => handleNavigatePublic(e, 'faq', '/faq')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              FAQ
            </a>
          </div>
        </div>
      </footer>

      {/* Voter Slip Modal */}
      {selectedSlipVoter && (
        <VoterSlipModal
          voterId={selectedSlipVoter.voterId}
          epicNo={selectedSlipVoter.epicNo}
          onClose={() => setSelectedSlipVoter(null)}
        />
      )}

    </div>
  );
};

export default PublicLandingPage;
