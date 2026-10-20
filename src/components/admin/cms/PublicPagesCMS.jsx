import React, { useState, useEffect } from 'react';
import {
  Globe,
  FileText,
  HelpCircle,
  ShieldCheck,
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  Check,
  X,
  ExternalLink,
  Sparkles,
  Cloud,
  Layers,
  Calendar,
  Clock,
  User,
  Tag,
  Share2,
  Copy,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  Filter,
  RefreshCw,
  Lock,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  BookOpen,
  MessageSquare,
  Sliders,
  Maximize2,
  Users,
  Award,
  Newspaper,
  Quote,
  Compass,
  Trophy
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { CloudinaryImageUploader } from '../../common/CloudinaryImageUploader.jsx';
import {
  getStoredBlogs,
  createOrUpdateBlogApi,
  deleteBlogApi,
  getStoredPolicies,
  savePolicyApi,
  createOrUpdatePolicyApi,
  deletePolicyApi,
  getStoredFaqs,
  createOrUpdateFaqApi,
  deleteFaqApi,
  getStoredPagesConfig,
  saveStoredPagesConfig,
  fetchBlogsApi,
  fetchPoliciesApi,
  fetchFaqsApi,
  getStoredAdvisers,
  fetchAdvisersApi,
  createOrUpdateAdviserApi,
  deleteAdviserApi,
  getStoredMediaPartners,
  fetchMediaPartnersApi,
  createOrUpdateMediaPartnerApi,
  deleteMediaPartnerApi,
  getStoredTestimonials,
  fetchTestimonialsApi,
  createOrUpdateTestimonialApi,
  deleteTestimonialApi,
  getStoredServices,
  fetchServicesApi,
  createOrUpdateServiceApi,
  deleteServiceApi,
  getStoredAbout,
  fetchAboutApi,
  createOrUpdateAboutApi,
  deleteAboutApi,
  getStoredSuccessStories,
  fetchAdminSuccessStoriesApi,
  createOrUpdateSuccessStoryApi,
  deleteSuccessStoryApi,
  SUCCESS_STORY_CATEGORIES,
  getStoryCategoryCode,
  getStoryCategoryLabel
} from '../../../services/cmsService.js';
import { AboutPageBuilderCMS } from './AboutPageBuilderCMS.jsx';

export function PublicPagesCMS({ onOpenPublicTab }) {
  const { role, platformBranding } = useAuth();
  const [activeCmsTab, setActiveCmsTab] = useState('blogs'); // 'blogs', 'policies', 'faqs', 'pages', 'about-team', 'about-specialists'
  const [toastMessage, setToastMessage] = useState(null);

  // --------------------------------------------------------------------------
  // BLOGS STATE
  // --------------------------------------------------------------------------
  const [blogs, setBlogs] = useState(getStoredBlogs);
  const [blogSearch, setBlogSearch] = useState('');
  const [blogCategoryFilter, setBlogCategoryFilter] = useState('All');
  const [blogStatusFilter, setBlogStatusFilter] = useState('All');
  
  // Blog Edit / Create Modal State
  const [isBlogModalOpen, setIsBlogModalOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState(null);
  const [blogPreviewModal, setBlogPreviewModal] = useState(null);
  const [deleteBlogConfirm, setDeleteBlogConfirm] = useState(null);

  // Form State for Blog
  const [blogFormData, setBlogFormData] = useState({
    id: '',
    title: '',
    slug: '',
    category: 'Election Strategy',
    tag: '#MicroTargeting',
    tags: ['MicroTargeting', 'Assembly2026'],
    tagInput: '',
    date: 'Aug 2026',
    readTime: '5 min read',
    author: 'Chief Political Strategist',
    authorRole: 'Campaign Intelligence Director',
    imageUrl: '',
    isFeatured: false,
    isPublished: true,
    excerpt: '',
    content: '',
    seoTitle: '',
    seoDescription: ''
  });

  // --------------------------------------------------------------------------
  // POLICIES STATE
  // --------------------------------------------------------------------------
  const [policies, setPolicies] = useState(getStoredPolicies);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [policyPreviewModal, setPolicyPreviewModal] = useState(null);
  const [policyFormData, setPolicyFormData] = useState(null);
  const [deletePolicyConfirm, setDeletePolicyConfirm] = useState(null);

  // --------------------------------------------------------------------------
  // FAQS (QUESTIONS & ANSWERS) STATE
  // --------------------------------------------------------------------------
  const [faqs, setFaqs] = useState(getStoredFaqs);
  const [faqSearch, setFaqSearch] = useState('');
  const [faqCategoryFilter, setFaqCategoryFilter] = useState('All');
  const [isFaqModalOpen, setIsFaqModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState(null);
  const [deleteFaqConfirm, setDeleteFaqConfirm] = useState(null);
  const [faqFormData, setFaqFormData] = useState({
    id: '',
    question: '',
    answer: '',
    category: 'General Overview',
    audience: 'All',
    orderIndex: 1,
    isActive: true
  });

  // --------------------------------------------------------------------------
  // PUBLIC PAGES STATE
  // --------------------------------------------------------------------------
  const [publicPages, setPublicPages] = useState(getStoredPagesConfig);
  const [editingPage, setEditingPage] = useState(null);
  const [pageFormData, setPageFormData] = useState(null);

  // --------------------------------------------------------------------------
  // ADVISERS STATE
  // --------------------------------------------------------------------------
  const [advisers, setAdvisers] = useState(getStoredAdvisers);
  const [adviserSearch, setAdviserSearch] = useState('');
  const [adviserStatusFilter, setAdviserStatusFilter] = useState('All');
  const [isAdviserModalOpen, setIsAdviserModalOpen] = useState(false);
  const [editingAdviser, setEditingAdviser] = useState(null);
  const [deleteAdviserConfirm, setDeleteAdviserConfirm] = useState(null);
  const [adviserFormData, setAdviserFormData] = useState({
    id: '',
    name: '',
    designation: '',
    expertise: '',
    bio: '',
    photoUrl: '',
    displayOrder: 1,
    status: 'active'
  });

  // --------------------------------------------------------------------------
  // MEDIA PARTNERS STATE
  // --------------------------------------------------------------------------
  const [mediaPartners, setMediaPartners] = useState(getStoredMediaPartners);
  const [mediaSearch, setMediaSearch] = useState('');
  const [mediaStatusFilter, setMediaStatusFilter] = useState('All');
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [editingMedia, setEditingMedia] = useState(null);
  const [deleteMediaConfirm, setDeleteMediaConfirm] = useState(null);
  const [mediaFormData, setMediaFormData] = useState({
    id: '',
    partnerName: '',
    logoUrl: '',
    websiteUrl: '',
    description: '',
    displayOrder: 1,
    status: 'active'
  });

  // --------------------------------------------------------------------------
  // TESTIMONIALS STATE
  // --------------------------------------------------------------------------
  const [testimonials, setTestimonials] = useState(getStoredTestimonials);
  const [testimonialSearch, setTestimonialSearch] = useState('');
  const [testimonialStatusFilter, setTestimonialStatusFilter] = useState('All');
  const [isTestimonialModalOpen, setIsTestimonialModalOpen] = useState(false);
  const [editingTestimonial, setEditingTestimonial] = useState(null);
  const [deleteTestimonialConfirm, setDeleteTestimonialConfirm] = useState(null);
  const [testimonialFormData, setTestimonialFormData] = useState({
    id: '',
    clientName: '',
    designation: '',
    organization: '',
    testimonial: '',
    campaign: '',
    photoUrl: '',
    displayOrder: 1,
    status: 'active'
  });

  // --------------------------------------------------------------------------
  // ABOUT SECTIONS STATE
  // --------------------------------------------------------------------------
  const [aboutSections, setAboutSections] = useState(getStoredAbout);
  const [aboutSearch, setAboutSearch] = useState('');
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [editingAbout, setEditingAbout] = useState(null);
  const [deleteAboutConfirm, setDeleteAboutConfirm] = useState(null);
  const [aboutFormData, setAboutFormData] = useState({
    id: '',
    sectionKey: 'introduction',
    title: '',
    subtitle: '',
    content: '',
    imageUrl: '',
    badge: '',
    displayOrder: 1,
    status: 'active'
  });

  useEffect(() => {
    async function loadAbout() {
      const data = await fetchAboutApi();
      if (Array.isArray(data)) setAboutSections(data);
    }
    loadAbout();

    const handleAboutUpdate = (e) => {
      if (e.detail) setAboutSections(e.detail);
    };
    window.addEventListener('campaign_os_about_updated', handleAboutUpdate);
    return () => window.removeEventListener('campaign_os_about_updated', handleAboutUpdate);
  }, []);

  const handleOpenNewAbout = () => {
    setEditingAbout(null);
    setAboutFormData({
      id: `about-${Date.now()}`,
      sectionKey: 'custom_section',
      title: '',
      subtitle: '',
      content: '',
      imageUrl: '',
      badge: '',
      displayOrder: aboutSections.length + 1,
      status: 'active'
    });
    setIsAboutModalOpen(true);
  };

  const handleOpenEditAbout = (sec) => {
    setEditingAbout(sec);
    setAboutFormData({
      id: sec.id,
      sectionKey: sec.sectionKey || 'section',
      title: sec.title || '',
      subtitle: sec.subtitle || '',
      content: sec.content || '',
      imageUrl: sec.imageUrl || '',
      badge: sec.badge || '',
      displayOrder: sec.displayOrder || 1,
      status: sec.status || 'active'
    });
    setIsAboutModalOpen(true);
  };

  const handleSaveAbout = async (e) => {
    e.preventDefault();
    if (!aboutFormData.title.trim()) {
      triggerToast('⚠️ Please enter a section title');
      return;
    }
    const updated = await createOrUpdateAboutApi(aboutFormData);
    setAboutSections(updated);
    setIsAboutModalOpen(false);
    triggerToast('✅ About section saved successfully');
  };

  const handleDeleteAbout = async (id) => {
    const updated = await deleteAboutApi(id);
    setAboutSections(updated);
    setDeleteAboutConfirm(null);
    triggerToast('🗑️ About section deleted');
  };

  const filteredAboutSections = aboutSections.filter(s =>
    (s.title || '').toLowerCase().includes(aboutSearch.toLowerCase()) ||
    (s.sectionKey || '').toLowerCase().includes(aboutSearch.toLowerCase()) ||
    (s.content || '').toLowerCase().includes(aboutSearch.toLowerCase())
  );

  // --------------------------------------------------------------------------
  // SERVICES STATE
  // --------------------------------------------------------------------------
  const [services, setServices] = useState(getStoredServices);
  const [serviceSearch, setServiceSearch] = useState('');
  const [serviceCategoryFilter, setServiceCategoryFilter] = useState('All');
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [deleteServiceConfirm, setDeleteServiceConfirm] = useState(null);
  const [serviceFormData, setServiceFormData] = useState({
    id: '',
    category: 'strategy',
    categoryLabel: 'Campaign Strategy',
    title: '',
    slug: '',
    iconName: 'BarChart3',
    description: '',
    detailedDescription: '',
    pricing: '₹ 1,00,000 / Campaign',
    features: '',
    imageUrl: '',
    displayOrder: 1,
    isPublished: true,
    isFeatured: false,
    ctaText: 'Request Service'
  });

  // --------------------------------------------------------------------------
  // SUCCESS STORIES STATE
  // --------------------------------------------------------------------------
  const [successStories, setSuccessStories] = useState(getStoredSuccessStories);
  const [storySearch, setStorySearch] = useState('');
  const [storyTypeFilter, setStoryTypeFilter] = useState('All'); // 'All', 'Lok Sabha', 'Assembly', 'MLC', 'Municipal', 'Panchayat'
  const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);
  const [editingStory, setEditingStory] = useState(null);
  const [deleteStoryConfirm, setDeleteStoryConfirm] = useState(null);
  const [storyFormData, setStoryFormData] = useState({
    id: '',
    electionType: 'Assembly',
    partyOrCandidate: '',
    title: '',
    description: '',
    population: '',
    votersReached: '',
    outcomeResult: '',
    displayOrder: 1,
    isPublished: true
  });

  // Load from backend on mount
  useEffect(() => {
    fetchBlogsApi().then(data => data && setBlogs(data));
    fetchPoliciesApi().then(data => data && setPolicies(data));
    fetchFaqsApi().then(data => data && setFaqs(data));
    fetchAdvisersApi().then(data => data && setAdvisers(data));
    fetchMediaPartnersApi().then(data => data && setMediaPartners(data));
    fetchTestimonialsApi().then(data => data && setTestimonials(data));
    fetchServicesApi().then(data => data && setServices(data));
    fetchAboutApi().then(data => data && setAboutSections(data));
    fetchAdminSuccessStoriesApi().then(data => data && setSuccessStories(data));

    const handleBlogsUpdate = (e) => setBlogs(e.detail);
    const handlePoliciesUpdate = (e) => setPolicies(e.detail);
    const handleFaqsUpdate = (e) => setFaqs(e.detail);
    const handlePagesUpdate = (e) => setPublicPages(e.detail);
    const handleAdvisersUpdate = (e) => setAdvisers(e.detail);
    const handleMediaUpdate = (e) => setMediaPartners(e.detail);
    const handleTestimonialsUpdate = (e) => setTestimonials(e.detail);
    const handleServicesUpdate = (e) => setServices(e.detail);
    const handleAboutUpdate = (e) => setAboutSections(e.detail);
    const handleStoriesUpdate = (e) => setSuccessStories(e.detail);

    window.addEventListener('campaign_os_blogs_updated', handleBlogsUpdate);
    window.addEventListener('campaign_os_policies_updated', handlePoliciesUpdate);
    window.addEventListener('campaign_os_faqs_updated', handleFaqsUpdate);
    window.addEventListener('campaign_os_pages_config_updated', handlePagesUpdate);
    window.addEventListener('campaign_os_advisers_updated', handleAdvisersUpdate);
    window.addEventListener('campaign_os_media_partners_updated', handleMediaUpdate);
    window.addEventListener('campaign_os_testimonials_updated', handleTestimonialsUpdate);
    window.addEventListener('campaign_os_services_updated', handleServicesUpdate);
    window.addEventListener('campaign_os_about_updated', handleAboutUpdate);
    window.addEventListener('campaign_os_success_stories_updated', handleStoriesUpdate);

    return () => {
      window.removeEventListener('campaign_os_blogs_updated', handleBlogsUpdate);
      window.removeEventListener('campaign_os_policies_updated', handlePoliciesUpdate);
      window.removeEventListener('campaign_os_faqs_updated', handleFaqsUpdate);
      window.removeEventListener('campaign_os_pages_config_updated', handlePagesUpdate);
      window.removeEventListener('campaign_os_advisers_updated', handleAdvisersUpdate);
      window.removeEventListener('campaign_os_media_partners_updated', handleMediaUpdate);
      window.removeEventListener('campaign_os_testimonials_updated', handleTestimonialsUpdate);
      window.removeEventListener('campaign_os_services_updated', handleServicesUpdate);
      window.removeEventListener('campaign_os_about_updated', handleAboutUpdate);
      window.removeEventListener('campaign_os_success_stories_updated', handleStoriesUpdate);
    };
  }, []);

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // --------------------------------------------------------------------------
  // SUCCESS STORIES HANDLERS
  // --------------------------------------------------------------------------
  const handleOpenNewStory = () => {
    setEditingStory(null);
    setStoryFormData({
      id: `story-${Date.now()}`,
      category: 'seq-assembly',
      electionType: 'Assembly',
      partyOrCandidate: '',
      title: '',
      description: '',
      population: '',
      votersReached: '',
      outcomeResult: '',
      displayOrder: successStories.length + 1,
      isPublished: true
    });
    setIsStoryModalOpen(true);
  };

  const handleOpenEditStory = (story) => {
    setEditingStory(story);
    const catCode = story.category || getStoryCategoryCode(story.electionType || story.election_type);
    const catLabel = getStoryCategoryLabel(catCode);
    setStoryFormData({
      id: story.id,
      category: catCode,
      electionType: catLabel,
      partyOrCandidate: story.partyOrCandidate || story.party_or_candidate || '',
      title: story.title || '',
      description: story.description || story.summary || '',
      population: story.population || '',
      votersReached: story.votersReached || story.voters_reached || '',
      outcomeResult: story.outcomeResult || story.outcome_result || story.result || '',
      displayOrder: story.displayOrder ?? story.display_order ?? 1,
      isPublished: story.isPublished !== undefined ? Boolean(story.isPublished) : (story.is_published !== undefined ? Boolean(story.is_published) : true)
    });
    setIsStoryModalOpen(true);
  };

  const handleSaveStory = async (e) => {
    e.preventDefault();
    if (!storyFormData.title.trim()) {
      triggerToast('⚠️ Please enter a story title');
      return;
    }
    const catCode = storyFormData.category || getStoryCategoryCode(storyFormData.electionType);
    const catLabel = getStoryCategoryLabel(catCode);
    const payload = {
      ...storyFormData,
      category: catCode,
      categoryLabel: catLabel,
      electionType: catLabel
    };
    const updated = await createOrUpdateSuccessStoryApi(payload);
    if (Array.isArray(updated)) setSuccessStories(updated);
    setIsStoryModalOpen(false);
    triggerToast('✅ Success story saved successfully');
  };

  const handleTogglePublishStory = async (story) => {
    const isCurrentlyPublished = story.isPublished !== undefined ? Boolean(story.isPublished) : (story.is_published !== undefined ? Boolean(story.is_published) : true);
    const updatedObj = {
      ...story,
      id: story.id,
      title: story.title,
      isPublished: !isCurrentlyPublished
    };
    const updated = await createOrUpdateSuccessStoryApi(updatedObj);
    if (Array.isArray(updated)) setSuccessStories(updated);
    triggerToast(!isCurrentlyPublished ? '👁️ Story published' : '🙈 Story unpublished');
  };

  const handleDeleteStory = async (id) => {
    const updated = await deleteSuccessStoryApi(id);
    if (Array.isArray(updated)) setSuccessStories(updated);
    setDeleteStoryConfirm(null);
    triggerToast('🗑️ Success story deleted');
  };

  const filteredSuccessStories = successStories.filter(s => {
    const normCat = s.category || getStoryCategoryCode(s.electionType || s.election_type);
    const catLabel = s.categoryLabel || s.electionType || s.election_type || 'Assembly';
    const typeMatches = storyTypeFilter === 'All' || catLabel === storyTypeFilter || normCat === storyTypeFilter;
    const searchLower = storySearch.toLowerCase();
    const titleMatches = (s.title || '').toLowerCase().includes(searchLower);
    const partyMatches = (s.partyOrCandidate || s.party_or_candidate || s.party || '').toLowerCase().includes(searchLower);
    const descMatches = (s.description || s.summary || '').toLowerCase().includes(searchLower);
    const outcomeMatches = (s.outcomeResult || s.outcome_result || s.result || '').toLowerCase().includes(searchLower);
    return typeMatches && (titleMatches || partyMatches || descMatches || outcomeMatches);
  });

  // --------------------------------------------------------------------------
  // ADVISERS HANDLERS
  // --------------------------------------------------------------------------
  const handleOpenNewAdviser = () => {
    setEditingAdviser(null);
    setAdviserFormData({
      id: `adv-${Date.now()}`,
      name: '',
      designation: '',
      expertise: '',
      bio: '',
      photoUrl: '',
      displayOrder: advisers.length + 1,
      status: 'active'
    });
    setIsAdviserModalOpen(true);
  };

  const handleEditAdviser = (adv) => {
    setEditingAdviser(adv);
    setAdviserFormData({ ...adv });
    setIsAdviserModalOpen(true);
  };

  const handleSaveAdviser = async (e) => {
    e.preventDefault();
    if (!adviserFormData.name.trim()) return;
    const updated = await createOrUpdateAdviserApi(adviserFormData);
    setAdvisers(updated);
    setIsAdviserModalOpen(false);
    triggerToast(editingAdviser ? '✨ Adviser updated successfully' : '🎉 New Adviser added successfully');
  };

  const handleToggleAdviserStatus = async (adv) => {
    const updatedObj = { ...adv, status: adv.status === 'active' ? 'inactive' : 'active' };
    const updated = await createOrUpdateAdviserApi(updatedObj);
    setAdvisers(updated);
    triggerToast(updatedObj.status === 'active' ? '🟢 Adviser activated' : '🟡 Adviser deactivated');
  };

  const handleDeleteAdviser = async (id) => {
    const updated = await deleteAdviserApi(id);
    setAdvisers(updated);
    setDeleteAdviserConfirm(null);
    triggerToast('🗑️ Adviser deleted');
  };

  // Filtered Advisers
  const filteredAdvisers = advisers.filter(a => {
    const matchesSearch = (a.name || '').toLowerCase().includes(adviserSearch.toLowerCase()) ||
      (a.designation || '').toLowerCase().includes(adviserSearch.toLowerCase()) ||
      (a.expertise || '').toLowerCase().includes(adviserSearch.toLowerCase()) ||
      (a.bio || '').toLowerCase().includes(adviserSearch.toLowerCase());
    const matchesStatus = adviserStatusFilter === 'All' ||
      (adviserStatusFilter === 'Active' && a.status === 'active') ||
      (adviserStatusFilter === 'Inactive' && a.status === 'inactive');
    return matchesSearch && matchesStatus;
  });

  // --------------------------------------------------------------------------
  // MEDIA PARTNERS HANDLERS
  // --------------------------------------------------------------------------
  const handleOpenNewMedia = () => {
    setEditingMedia(null);
    setMediaFormData({
      id: `partner-${Date.now()}`,
      partnerName: '',
      logoUrl: '',
      websiteUrl: '',
      description: '',
      displayOrder: mediaPartners.length + 1,
      status: 'active'
    });
    setIsMediaModalOpen(true);
  };

  const handleEditMedia = (partner) => {
    setEditingMedia(partner);
    setMediaFormData({ ...partner });
    setIsMediaModalOpen(true);
  };

  const handleSaveMedia = async (e) => {
    e.preventDefault();
    if (!mediaFormData.partnerName.trim()) return;
    const updated = await createOrUpdateMediaPartnerApi(mediaFormData);
    setMediaPartners(updated);
    setIsMediaModalOpen(false);
    triggerToast(editingMedia ? '✨ Media partner updated' : '🎉 New Media partner added');
  };

  const handleToggleMediaStatus = async (partner) => {
    const updatedObj = { ...partner, status: partner.status === 'active' ? 'inactive' : 'active' };
    const updated = await createOrUpdateMediaPartnerApi(updatedObj);
    setMediaPartners(updated);
    triggerToast(updatedObj.status === 'active' ? '🟢 Media partner activated' : '🟡 Media partner deactivated');
  };

  const handleDeleteMedia = async (id) => {
    const updated = await deleteMediaPartnerApi(id);
    setMediaPartners(updated);
    setDeleteMediaConfirm(null);
    triggerToast('🗑️ Media partner deleted');
  };

  // Filtered Media Partners
  const filteredMediaPartners = mediaPartners.filter(m => {
    const matchesSearch = (m.partnerName || m.name || '').toLowerCase().includes(mediaSearch.toLowerCase()) ||
      (m.description || '').toLowerCase().includes(mediaSearch.toLowerCase());
    const matchesStatus = mediaStatusFilter === 'All' ||
      (mediaStatusFilter === 'Active' && m.status === 'active') ||
      (mediaStatusFilter === 'Inactive' && m.status === 'inactive');
    return matchesSearch && matchesStatus;
  });

  // --------------------------------------------------------------------------
  // TESTIMONIALS HANDLERS
  // --------------------------------------------------------------------------
  const handleOpenNewTestimonial = () => {
    setEditingTestimonial(null);
    setTestimonialFormData({
      id: `testim-${Date.now()}`,
      clientName: '',
      designation: '',
      organization: '',
      testimonial: '',
      campaign: '',
      photoUrl: '',
      displayOrder: testimonials.length + 1,
      status: 'active'
    });
    setIsTestimonialModalOpen(true);
  };

  const handleEditTestimonial = (testim) => {
    setEditingTestimonial(testim);
    setTestimonialFormData({ ...testim });
    setIsTestimonialModalOpen(true);
  };

  const handleSaveTestimonial = async (e) => {
    e.preventDefault();
    if (!testimonialFormData.clientName.trim() || !testimonialFormData.testimonial.trim()) return;
    const updated = await createOrUpdateTestimonialApi(testimonialFormData);
    setTestimonials(updated);
    setIsTestimonialModalOpen(false);
    triggerToast(editingTestimonial ? '✨ Testimonial updated' : '🎉 New Testimonial added');
  };

  const handleToggleTestimonialStatus = async (testim) => {
    const updatedObj = { ...testim, status: testim.status === 'active' ? 'inactive' : 'active' };
    const updated = await createOrUpdateTestimonialApi(updatedObj);
    setTestimonials(updated);
    triggerToast(updatedObj.status === 'active' ? '🟢 Testimonial activated' : '🟡 Testimonial deactivated');
  };

  const handleDeleteTestimonial = async (id) => {
    const updated = await deleteTestimonialApi(id);
    setTestimonials(updated);
    setDeleteTestimonialConfirm(null);
    triggerToast('🗑️ Testimonial deleted');
  };

  // --------------------------------------------------------------------------
  // SERVICES HANDLERS
  // --------------------------------------------------------------------------
  const handleOpenNewService = () => {
    setEditingService(null);
    setServiceFormData({
      id: '',
      category: 'strategy',
      categoryLabel: 'Campaign Strategy',
      title: '',
      slug: '',
      iconName: 'BarChart3',
      description: '',
      detailedDescription: '',
      pricing: '₹ 1,00,000 / Campaign',
      features: 'Polling booth swing voter probability scoring\nHistorical voter turnout analysis\nOpponent vulnerability mapping',
      imageUrl: '',
      displayOrder: services.length + 1,
      isPublished: true,
      ctaText: 'Request Service'
    });
    setIsServiceModalOpen(true);
  };

  const handleOpenEditService = (service) => {
    setEditingService(service);
    setServiceFormData({
      id: service.id,
      category: service.category || 'strategy',
      categoryLabel: service.categoryLabel || 'Campaign Strategy',
      title: service.title || '',
      slug: service.slug || '',
      iconName: service.iconName || 'BarChart3',
      description: service.description || '',
      detailedDescription: service.detailedDescription || service.description || '',
      pricing: service.pricing || '₹ 1,00,000 / Campaign',
      features: Array.isArray(service.features) ? service.features.join('\n') : (service.features || ''),
      imageUrl: service.imageUrl || '',
      displayOrder: service.displayOrder || 1,
      isPublished: service.isPublished !== false,
      isFeatured: service.isFeatured || false,
      ctaText: service.ctaText || 'Request Service'
    });
    setIsServiceModalOpen(true);
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    if (!serviceFormData.title.trim()) {
      triggerToast('Please provide a service title.');
      return;
    }
    const featArray = typeof serviceFormData.features === 'string'
      ? serviceFormData.features.split('\n').map(f => f.trim()).filter(Boolean)
      : serviceFormData.features;

    const payload = {
      ...serviceFormData,
      features: featArray
    };

    const updated = await createOrUpdateServiceApi(payload);
    setServices(updated);
    setIsServiceModalOpen(false);
    triggerToast(editingService ? '✨ Service updated successfully' : '🎉 New campaign service added successfully');
  };

  const handleToggleServicePublish = async (service) => {
    const updatedObj = { ...service, isPublished: !service.isPublished };
    const updated = await createOrUpdateServiceApi(updatedObj);
    setServices(updated);
    triggerToast(updatedObj.isPublished ? '🟢 Service published to public catalog' : '🟡 Service unpublished');
  };

  const handleDeleteService = async (id) => {
    const updated = await deleteServiceApi(id);
    setServices(updated);
    setDeleteServiceConfirm(null);
    triggerToast('🗑️ Service deleted');
  };

  const filteredServices = services.filter(s => {
    const matchesSearch = (s.title || '').toLowerCase().includes(serviceSearch.toLowerCase()) ||
      (s.description || '').toLowerCase().includes(serviceSearch.toLowerCase());
    const matchesCat = serviceCategoryFilter === 'All' || s.category === serviceCategoryFilter;
    return matchesSearch && matchesCat;
  });

  // Filtered Testimonials
  const filteredTestimonials = testimonials.filter(t => {
    const matchesSearch = (t.clientName || '').toLowerCase().includes(testimonialSearch.toLowerCase()) ||
      (t.organization || '').toLowerCase().includes(testimonialSearch.toLowerCase()) ||
      (t.campaign || '').toLowerCase().includes(testimonialSearch.toLowerCase()) ||
      (t.testimonial || '').toLowerCase().includes(testimonialSearch.toLowerCase());
    const matchesStatus = testimonialStatusFilter === 'All' ||
      (testimonialStatusFilter === 'Active' && t.status === 'active') ||
      (testimonialStatusFilter === 'Inactive' && t.status === 'inactive');
    return matchesSearch && matchesStatus;
  });

  // --------------------------------------------------------------------------
  // BLOGS HANDLERS
  // --------------------------------------------------------------------------
  const handleOpenNewBlog = () => {
    setEditingBlog(null);
    setBlogFormData({
      id: `blog-${Date.now()}`,
      title: '',
      slug: '',
      category: 'Election Strategy',
      tag: '#CampaignStrategy',
      tags: ['CampaignStrategy', 'Elections2026'],
      tagInput: '',
      date: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      readTime: '5 min read',
      author: 'Super Admin Strategy Desk',
      authorRole: 'Campaign Intelligence Director',
      imageUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
      isFeatured: false,
      isPublished: true,
      excerpt: '',
      content: '',
      seoTitle: '',
      seoDescription: ''
    });
    setIsBlogModalOpen(true);
  };

  const handleEditBlog = (blog) => {
    setEditingBlog(blog);
    setBlogFormData({
      id: blog.id,
      title: blog.title || '',
      slug: blog.slug || '',
      category: blog.category || 'Election Strategy',
      tag: blog.tag || '#ElectionInsight',
      tags: blog.tags || [],
      tagInput: '',
      date: blog.date || 'Aug 2026',
      readTime: blog.readTime || '5 min read',
      author: blog.author || 'Campaign Desk',
      authorRole: blog.authorRole || 'Strategist',
      imageUrl: blog.imageUrl || '',
      isFeatured: !!blog.isFeatured,
      isPublished: blog.isPublished !== undefined ? blog.isPublished : true,
      excerpt: blog.excerpt || '',
      content: blog.content || '',
      seoTitle: blog.seoTitle || '',
      seoDescription: blog.seoDescription || ''
    });
    setIsBlogModalOpen(true);
  };

  const handleSaveBlog = async (e) => {
    e.preventDefault();
    if (!blogFormData.title.trim()) {
      triggerToast('Please enter an article title');
      return;
    }

    const slug = blogFormData.slug.trim() || blogFormData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const payload = {
      ...blogFormData,
      slug,
      updatedAt: new Date().toISOString()
    };

    const updated = await createOrUpdateBlogApi(payload);
    setBlogs(updated);
    setIsBlogModalOpen(false);
    triggerToast(editingBlog ? '✅ Blog article updated successfully!' : '✨ New blog article published successfully!');
  };

  const handleDeleteBlog = async (id) => {
    const updated = await deleteBlogApi(id);
    setBlogs(updated);
    setDeleteBlogConfirm(null);
    triggerToast('🗑️ Article deleted successfully.');
  };

  const handleDuplicateBlog = async (blog) => {
    const newBlog = {
      ...blog,
      id: `blog-${Date.now()}`,
      title: `${blog.title} (Copy)`,
      slug: `${blog.slug}-copy-${Date.now().toString().slice(-4)}`,
      viewsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const updated = await createOrUpdateBlogApi(newBlog);
    setBlogs(updated);
    triggerToast('📋 Article duplicated successfully!');
  };

  const handleToggleBlogStatus = async (blog) => {
    const updatedBlog = { ...blog, isPublished: !blog.isPublished };
    const updated = await createOrUpdateBlogApi(updatedBlog);
    setBlogs(updated);
    triggerToast(updatedBlog.isPublished ? '🟢 Article marked as Published' : '🟡 Article moved to Drafts');
  };

  const handleToggleFeatured = async (blog) => {
    const updatedBlog = { ...blog, isFeatured: !blog.isFeatured };
    const updated = await createOrUpdateBlogApi(updatedBlog);
    setBlogs(updated);
    triggerToast(updatedBlog.isFeatured ? '⭐ Article marked as Featured' : 'Removed from Featured');
  };

  const handleAddTag = () => {
    if (blogFormData.tagInput.trim()) {
      const cleanTag = blogFormData.tagInput.replace(/^#/, '').trim();
      if (!blogFormData.tags.includes(cleanTag)) {
        setBlogFormData(prev => ({
          ...prev,
          tags: [...prev.tags, cleanTag],
          tagInput: ''
        }));
      }
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setBlogFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tagToRemove)
    }));
  };

  // Filtered Blogs
  const filteredBlogs = blogs.filter(b => {
    const matchesSearch = (b.title || '').toLowerCase().includes(blogSearch.toLowerCase()) ||
      (b.excerpt || '').toLowerCase().includes(blogSearch.toLowerCase()) ||
      (b.category || '').toLowerCase().includes(blogSearch.toLowerCase()) ||
      (b.tags || []).some(t => t.toLowerCase().includes(blogSearch.toLowerCase()));
    const matchesCat = blogCategoryFilter === 'All' || b.category === blogCategoryFilter;
    const matchesStatus = blogStatusFilter === 'All' ||
      (blogStatusFilter === 'Published' && b.isPublished) ||
      (blogStatusFilter === 'Draft' && !b.isPublished) ||
      (blogStatusFilter === 'Featured' && b.isFeatured);
    return matchesSearch && matchesCat && matchesStatus;
  });

  const allBlogCategories = ['All', ...Array.from(new Set(blogs.map(b => b.category).filter(Boolean)))];

  // --------------------------------------------------------------------------
  // POLICIES HANDLERS
  // --------------------------------------------------------------------------
  const handleOpenNewPolicy = () => {
    setSelectedPolicy(null);
    setPolicyFormData({
      id: `policy-${Date.now()}`,
      title: '',
      slug: '',
      subtitle: '',
      badge: 'Official Legal Policy',
      lastUpdated: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      isActive: true,
      sections: [
        {
          id: `sec-${Date.now()}`,
          heading: '1. Introduction & Scope',
          body: 'Enter the legal clause guidelines or compliance standards here.'
        }
      ],
      officerInfo: {
        dpoName: 'Chief Privacy & Compliance Officer',
        email: 'privacy@aielection.in',
        phone: '+91 (800) 246-8800',
        address: '12th Floor, Express Towers, Nariman Point, Mumbai - 400021, India'
      }
    });
    setIsPolicyModalOpen(true);
  };

  const handleEditPolicy = (policy) => {
    setSelectedPolicy(policy);
    setPolicyFormData(JSON.parse(JSON.stringify(policy))); // deep copy
    setIsPolicyModalOpen(true);
  };

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    if (!policyFormData || !policyFormData.title.trim()) {
      triggerToast('⚠️ Please enter a policy title.');
      return;
    }
    const slug = policyFormData.slug.trim() || policyFormData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const payload = {
      ...policyFormData,
      slug
    };
    const updated = await createOrUpdatePolicyApi(payload);
    setPolicies(updated);
    setIsPolicyModalOpen(false);
    triggerToast(selectedPolicy ? '⚖️ Policy documentation updated successfully!' : '✨ New policy page created successfully!');
  };

  const handleDeletePolicy = async (id) => {
    const updated = await deletePolicyApi(id);
    setPolicies(updated);
    setDeletePolicyConfirm(null);
    triggerToast('🗑️ Policy page deleted successfully.');
  };

  const handleTogglePolicyStatus = async (policy) => {
    const updatedObj = { ...policy, isActive: policy.isActive === undefined ? false : !policy.isActive };
    const updated = await createOrUpdatePolicyApi(updatedObj);
    setPolicies(updated);
    triggerToast(updatedObj.isActive ? '🟢 Policy published to public site' : '🟡 Policy unpublished');
  };

  const handleAddPolicySection = () => {
    if (!policyFormData) return;
    const newSection = {
      id: `sec-${Date.now()}`,
      heading: `${(policyFormData.sections?.length || 0) + 1}. New Clause Title`,
      body: 'Enter the legal clause guidelines, data isolation policies, or operational standards here.'
    };
    setPolicyFormData(prev => ({
      ...prev,
      sections: [...(prev.sections || []), newSection]
    }));
  };

  const handleRemovePolicySection = (sectionId) => {
    if (!policyFormData) return;
    setPolicyFormData(prev => ({
      ...prev,
      sections: prev.sections.filter(s => s.id !== sectionId)
    }));
  };

  const handlePolicySectionChange = (sectionId, field, value) => {
    setPolicyFormData(prev => ({
      ...prev,
      sections: prev.sections.map(s => s.id === sectionId ? { ...s, [field]: value } : s)
    }));
  };

  // --------------------------------------------------------------------------
  // FAQS HANDLERS
  // --------------------------------------------------------------------------
  const handleOpenNewFaq = () => {
    setEditingFaq(null);
    setFaqFormData({
      id: `faq-${Date.now()}`,
      question: '',
      answer: '',
      category: 'General Overview',
      audience: 'All',
      orderIndex: faqs.length + 1,
      isActive: true
    });
    setIsFaqModalOpen(true);
  };

  const handleEditFaq = (faq) => {
    setEditingFaq(faq);
    setFaqFormData({ ...faq });
    setIsFaqModalOpen(true);
  };

  const handleSaveFaq = async (e) => {
    e.preventDefault();
    if (!faqFormData.question.trim() || !faqFormData.answer.trim()) {
      triggerToast('Please provide both question and answer text');
      return;
    }
    const updated = await createOrUpdateFaqApi(faqFormData);
    setFaqs(updated);
    setIsFaqModalOpen(false);
    triggerToast(editingFaq ? '✅ FAQ updated successfully!' : '✨ New FAQ added successfully!');
  };

  const handleDeleteFaq = async (id) => {
    const updated = await deleteFaqApi(id);
    setFaqs(updated);
    setDeleteFaqConfirm(null);
    triggerToast('🗑️ FAQ deleted successfully.');
  };

  const handleToggleFaqActive = async (faq) => {
    const updatedFaq = { ...faq, isActive: !faq.isActive };
    const updated = await createOrUpdateFaqApi(updatedFaq);
    setFaqs(updated);
    triggerToast(updatedFaq.isActive ? '🟢 FAQ activated' : '⚪ FAQ deactivated');
  };

  const filteredFaqs = faqs.filter(f => {
    const matchesSearch = f.question.toLowerCase().includes(faqSearch.toLowerCase()) ||
      f.answer.toLowerCase().includes(faqSearch.toLowerCase()) ||
      f.category.toLowerCase().includes(faqSearch.toLowerCase());
    const matchesCat = faqCategoryFilter === 'All' || f.category === faqCategoryFilter;
    return matchesSearch && matchesCat;
  });

  const allFaqCategories = ['All', ...Array.from(new Set(faqs.map(f => f.category).filter(Boolean)))];

  // --------------------------------------------------------------------------
  // PUBLIC PAGES HANDLERS
  // --------------------------------------------------------------------------
  const handleEditPublicPage = (page) => {
    setEditingPage(page);
    setPageFormData({ ...page });
  };

  const handleSavePublicPage = (e) => {
    e.preventDefault();
    if (!pageFormData) return;
    const updated = publicPages.map(p => p.id === pageFormData.id ? { ...p, ...pageFormData, lastModified: new Date().toISOString() } : p);
    setPublicPages(updated);
    saveStoredPagesConfig(updated);
    setEditingPage(null);
    triggerToast('🌐 Page configuration updated!');
  };

  const handleTogglePageStatus = (pageId) => {
    const updated = publicPages.map(p => {
      if (p.id === pageId) {
        const nextStatus = p.status === 'active' ? 'maintenance' : 'active';
        return { ...p, status: nextStatus, lastModified: new Date().toISOString() };
      }
      return p;
    });
    setPublicPages(updated);
    saveStoredPagesConfig(updated);
    triggerToast('Page visibility status toggled.');
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700 text-xs font-bold flex items-center space-x-2 animate-in fade-in slide-in-from-bottom-5">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main CMS Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 p-6 rounded-3xl text-white shadow-md border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2.5">
            <span className="px-3 py-1 bg-purple-500/20 text-purple-300 border border-purple-400/30 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center space-x-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Super Admin HQ • Content & Public Engine</span>
            </span>
            <span className="px-2.5 py-0.5 bg-blue-500/20 text-blue-300 rounded-full text-[10px] font-bold">
              Cloudinary Media Integrated
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight flex items-center space-x-2">
            <Globe className="w-6 h-6 text-blue-400" />
            <span>Public Pages & CMS Command Center</span>
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl font-medium">
            Manage public landing pages, publish SEO-optimized blogs with Cloudinary CDN imagery, customize legal privacy charters, and curate political Q&A databases.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center space-x-2 shrink-0">
          {onOpenPublicTab && (
            <button
              onClick={() => onOpenPublicTab('home')}
              className="px-4 py-2 bg-slate-800/80 hover:bg-slate-800 text-slate-200 hover:text-white font-bold text-xs rounded-xl border border-slate-700 transition-all flex items-center space-x-1.5 cursor-pointer shadow-xs"
            >
              <Eye className="w-3.5 h-3.5 text-blue-400" />
              <span>View Live Public Site</span>
            </button>
          )}
        </div>
      </div>

      {/* Primary CMS Navigation Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between overflow-x-auto gap-2 text-xs font-bold">
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setActiveCmsTab('blogs')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer ${
              activeCmsTab === 'blogs'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Blogs & Articles CMS ({blogs.length})</span>
          </button>

          <button
            onClick={() => setActiveCmsTab('policies')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer ${
              activeCmsTab === 'policies'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Policy Pages & Legal ({policies.length})</span>
          </button>

          <button
            onClick={() => setActiveCmsTab('faqs')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer ${
              activeCmsTab === 'faqs'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>Questions & Answers ({faqs.length})</span>
          </button>

          <button
            onClick={() => setActiveCmsTab('pages')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer ${
              activeCmsTab === 'pages'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Public Pages Directory ({publicPages.length})</span>
          </button>

          <button
            onClick={() => setActiveCmsTab('advisers')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer ${
              activeCmsTab === 'advisers'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Advisers & Strategy Counsel ({advisers.length})</span>
          </button>

          <button
            onClick={() => setActiveCmsTab('media')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer ${
              activeCmsTab === 'media'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Newspaper className="w-4 h-4" />
            <span>Media Partners ({mediaPartners.length})</span>
          </button>

          <button
            onClick={() => setActiveCmsTab('testimonials')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer ${
              activeCmsTab === 'testimonials'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Quote className="w-4 h-4" />
            <span>Client Testimonials ({testimonials.length})</span>
          </button>

          <button
            onClick={() => setActiveCmsTab('services')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer ${
              activeCmsTab === 'services'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Services Catalog ({services.length})</span>
          </button>

          <button
            onClick={() => setActiveCmsTab('about')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer ${
              activeCmsTab === 'about'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>About Page Sections ({aboutSections.length})</span>
          </button>

          <button
            onClick={() => setActiveCmsTab('about-team')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer ${
              activeCmsTab === 'about-team'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>About Team</span>
          </button>

          <button
            onClick={() => setActiveCmsTab('about-specialists')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer ${
              activeCmsTab === 'about-specialists'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Award className="w-4 h-4 text-emerald-500" />
            <span>Managers & Specialists</span>
          </button>

          <button
            onClick={() => setActiveCmsTab('success_stories')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 cursor-pointer ${
              activeCmsTab === 'success_stories'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Success Stories ({successStories.length})</span>
          </button>
        </div>

        {activeCmsTab === 'success_stories' && (
          <button
            onClick={handleOpenNewStory}
            className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Success Story</span>
          </button>
        )}

        {activeCmsTab === 'blogs' && (
          <button
            onClick={handleOpenNewBlog}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Blog Article</span>
          </button>
        )}

        {activeCmsTab === 'services' && (
          <button
            onClick={handleOpenNewService}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Campaign Service</span>
          </button>
        )}

        {activeCmsTab === 'about' && (
          <button
            onClick={handleOpenNewAbout}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create New About Section</span>
          </button>
        )}

        {activeCmsTab === 'faqs' && (
          <button
            onClick={handleOpenNewFaq}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Q&A Item</span>
          </button>
        )}

        {activeCmsTab === 'policies' && (
          <button
            onClick={handleOpenNewPolicy}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Policy Page</span>
          </button>
        )}

        {activeCmsTab === 'advisers' && (
          <button
            onClick={handleOpenNewAdviser}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Adviser</span>
          </button>
        )}

        {activeCmsTab === 'media' && (
          <button
            onClick={handleOpenNewMedia}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Media Partner</span>
          </button>
        )}

        {activeCmsTab === 'testimonials' && (
          <button
            onClick={handleOpenNewTestimonial}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Testimonial</span>
          </button>
        )}
      </div>

      {/* ======================================================================== */}
      {/* TAB 1: BLOGS & ARTICLES CMS                                              */}
      {/* ======================================================================== */}
      {activeCmsTab === 'blogs' && (
        <div className="space-y-6">
          {/* Filter & Search Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search articles by title, tags, or content..."
                value={blogSearch}
                onChange={(e) => setBlogSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-bold w-full md:w-auto">
              <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
                <span className="text-[10px] text-slate-500 uppercase px-2">Category:</span>
                {allBlogCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setBlogCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer text-xs ${
                      blogCategoryFilter === cat
                        ? 'bg-white text-blue-600 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
                <span className="text-[10px] text-slate-500 uppercase px-2">Status:</span>
                {['All', 'Published', 'Draft', 'Featured'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setBlogStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer text-xs ${
                      blogStatusFilter === st
                        ? 'bg-white text-blue-600 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Blogs Grid */}
          {filteredBlogs.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-700 text-sm">No Blog Articles Found</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                No articles match your current search and filter parameters. Try adjusting the category or create a new blog article.
              </p>
              <button
                onClick={handleOpenNewBlog}
                className="px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-xl shadow-xs hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Write First Blog Article
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredBlogs.map((blog) => (
                <div
                  key={blog.id}
                  className="bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group"
                >
                  {/* Article Thumbnail with Cloudinary Tag */}
                  <div className="relative aspect-video w-full bg-slate-900 overflow-hidden">
                    {blog.imageUrl ? (
                      <img
                        src={blog.imageUrl}
                        alt={blog.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-600 bg-slate-100">
                        <ImageIcon className="w-10 h-10 text-slate-400" />
                      </div>
                    )}

                    {/* Overlay Badges */}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-0.5 bg-blue-600 text-white rounded-md text-[10px] font-black uppercase shadow-xs">
                        {blog.category}
                      </span>
                      {blog.isFeatured && (
                        <span className="px-2 py-0.5 bg-amber-500 text-white rounded-md text-[10px] font-black flex items-center space-x-1 shadow-xs">
                          <span>⭐ Featured</span>
                        </span>
                      )}
                    </div>

                    <div className="absolute top-3 right-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase shadow-xs ${
                        blog.isPublished
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800/90 text-amber-300'
                      }`}>
                        {blog.isPublished ? 'Live' : 'Draft'}
                      </span>
                    </div>

                    {/* Cloudinary CDN Indicator */}
                    {blog.imageUrl && (blog.imageUrl.includes('cloudinary.com') || blog.imageUrl.includes('res.cloudinary.com')) && (
                      <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-slate-900/80 backdrop-blur-xs text-blue-300 text-[9px] font-bold rounded-md flex items-center space-x-1">
                        <Cloud className="w-3 h-3" />
                        <span>Cloudinary CDN</span>
                      </div>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
                        <span className="flex items-center space-x-1">
                          <Calendar className="w-3 h-3" />
                          <span>{blog.date}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>{blog.readTime}</span>
                        </span>
                      </div>

                      <h3 className="font-extrabold text-slate-900 text-base leading-snug line-clamp-2">
                        {blog.title}
                      </h3>

                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {blog.excerpt}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      {/* Tags */}
                      {blog.tags && blog.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {blog.tags.slice(0, 3).map((tag, idx) => (
                            <span key={idx} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[10px] font-bold">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Author & Actions Bar */}
                      <div className="flex items-center justify-between pt-1">
                        <div className="text-[11px] text-slate-500 font-medium">
                          <span className="font-bold text-slate-800 block truncate max-w-[120px]">{blog.author}</span>
                          <span className="text-[10px] text-slate-400">{blog.viewsCount || 0} views</span>
                        </div>

                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={() => setBlogPreviewModal(blog)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                            title="Preview Article"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditBlog(blog)}
                            className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors cursor-pointer"
                            title="Edit Article"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateBlog(blog)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors cursor-pointer"
                            title="Duplicate Article"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteBlogConfirm(blog)}
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors cursor-pointer"
                            title="Delete Article"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 2: POLICIES & LEGAL PAGES CMS                                         */}
      {/* ======================================================================== */}
      {activeCmsTab === 'policies' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              <span>Legal Compliance, Privacy Policies & Terms Editor</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Super Admin can customize live legal clauses, DPDP Act 2023 compliance statements, Cookie parameters, and candidate SLAs displayed in public modals and footers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {policies.map((policy) => (
              <div
                key={policy.id}
                className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 bg-blue-100 text-blue-800 rounded-full text-[10px] font-black uppercase">
                      {policy.badge || 'Official Legal Policy'}
                    </span>
                    <span className="text-[11px] text-slate-400 font-semibold">
                      Updated: {policy.lastUpdated}
                    </span>
                  </div>

                  <h3 className="text-lg font-black text-slate-900 leading-tight">
                    {policy.title}
                  </h3>

                  <p className="text-xs text-slate-600 font-medium">
                    {policy.subtitle}
                  </p>

                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Clauses Summary ({policy.sections?.length || 0} Sections)
                    </span>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {policy.sections?.slice(0, 3).map((sec, idx) => (
                        <li key={idx} className="truncate font-semibold flex items-center space-x-1.5">
                          <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span>{sec.heading}</span>
                        </li>
                      ))}
                      {(policy.sections?.length || 0) > 3 && (
                        <li className="text-[10px] text-blue-600 font-bold">
                          + {(policy.sections?.length || 0) - 3} more clauses
                        </li>
                      )}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setPolicyPreviewModal(policy)}
                      className="font-bold text-slate-600 hover:text-slate-900 flex items-center space-x-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePolicyStatus(policy)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase cursor-pointer ${
                        policy.isActive !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                      }`}
                      title="Click to toggle publish status"
                    >
                      {policy.isActive !== false ? 'Live' : 'Draft'}
                    </button>
                  </div>

                  <div className="flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => handleEditPolicy(policy)}
                      className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors cursor-pointer"
                      title="Edit Policy"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletePolicyConfirm(policy)}
                      className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors cursor-pointer"
                      title="Delete Policy"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 3: QUESTIONS & ANSWERS (FAQ) CMS                                      */}
      {/* ======================================================================== */}
      {activeCmsTab === 'faqs' && (
        <div className="space-y-6">
          {/* Search and Category Filter */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search Q&A by question or answer..."
                value={faqSearch}
                onChange={(e) => setFaqSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
              <span className="text-[10px] text-slate-400 uppercase mr-1">Category:</span>
              {allFaqCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFaqCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                    faqCategoryFilter === cat
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* FAQs List */}
          <div className="space-y-3">
            {filteredFaqs.length === 0 ? (
              <div className="bg-white p-10 rounded-3xl border border-slate-200 text-center space-y-3">
                <HelpCircle className="w-10 h-10 text-slate-300 mx-auto" />
                <h3 className="font-bold text-slate-700 text-sm">No Q&A Items Found</h3>
                <p className="text-xs text-slate-400">Add a new Q&A item to populate the public help and onboarding section.</p>
                <button
                  onClick={handleOpenNewFaq}
                  className="px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  Create First Q&A
                </button>
              </div>
            ) : (
              filteredFaqs.map((faq, idx) => (
                <div
                  key={faq.id}
                  className={`bg-white p-5 rounded-2xl border transition-all space-y-2.5 ${
                    faq.isActive ? 'border-slate-200 shadow-xs' : 'border-slate-200 bg-slate-50/70 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center space-x-2 text-[10px] font-black uppercase">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-md">
                          {faq.category}
                        </span>
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded-md">
                          Audience: {faq.audience || 'All'}
                        </span>
                        <span className="text-slate-400 font-mono">
                          Order: #{faq.orderIndex || idx + 1}
                        </span>
                      </div>

                      <h4 className="font-extrabold text-slate-900 text-sm">
                        {faq.question}
                      </h4>

                      <p className="text-xs text-slate-600 leading-relaxed font-medium">
                        {faq.answer}
                      </p>
                    </div>

                    <div className="flex items-center space-x-1 shrink-0 pt-1">
                      <button
                        type="button"
                        onClick={() => handleToggleFaqActive(faq)}
                        className={`p-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          faq.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
                        }`}
                        title={faq.isActive ? 'Active on Public Site' : 'Hidden from Public Site'}
                      >
                        {faq.isActive ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditFaq(faq)}
                        className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg cursor-pointer transition-colors"
                        title="Edit Q&A"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteFaqConfirm(faq)}
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg cursor-pointer transition-colors"
                        title="Delete Q&A"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 4: PUBLIC PAGES DIRECTORY & SEO SETTINGS                              */}
      {/* ======================================================================== */}
      {activeCmsTab === 'pages' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <Globe className="w-5 h-5 text-blue-600" />
              <span>Public Pages Directory, SEO Titles & Route Management</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Super Admin can review all 10 public pages, adjust meta descriptions for search engine crawlers, and control page availability.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {publicPages.map((page) => (
              <div
                key={page.id}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[10px] font-black uppercase">
                      {page.category}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      page.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {page.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">{page.name}</h3>
                    <span className="font-mono text-[11px] text-blue-600 block">{page.path}</span>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
                    <strong className="text-slate-800 block text-[11px] truncate">SEO Title: {page.metaTitle}</strong>
                    <p className="text-slate-500 text-[11px] line-clamp-2">{page.metaDescription}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
                  {onOpenPublicTab && (
                    <button
                      onClick={() => onOpenPublicTab(page.key)}
                      className="text-blue-600 hover:text-blue-800 flex items-center space-x-1 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Page</span>
                    </button>
                  )}

                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => handleTogglePageStatus(page.id)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer text-[11px]"
                    >
                      {page.status === 'active' ? 'Set Maintenance' : 'Set Active'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditPublicPage(page)}
                      className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors cursor-pointer text-[11px]"
                    >
                      Edit SEO Meta
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 5: ADVISERS & STRATEGY COUNSEL CMS                                   */}
      {/* ======================================================================== */}
      {activeCmsTab === 'advisers' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={adviserSearch}
                onChange={(e) => setAdviserSearch(e.target.value)}
                placeholder="Search by name, designation, expertise..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all outline-hidden"
              />
            </div>

            <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
              <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                {['All', 'Active', 'Inactive'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setAdviserStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      adviserStatusFilter === st ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredAdvisers.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3 shadow-xs">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-black text-slate-800">No Senior Advisers Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">No advisers match your current search or status filter.</p>
              <button
                onClick={handleOpenNewAdviser}
                className="px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-xl shadow-xs hover:bg-blue-700 transition-all cursor-pointer inline-flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Adviser</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAdvisers.map((adv) => (
                <div key={adv.id} className="bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-14 h-14 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                          <img
                            src={adv.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'}
                            alt={adv.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div>
                          <h4 className="font-black text-slate-900 text-sm">{adv.name}</h4>
                          <p className="text-xs text-slate-500 font-medium">{adv.designation}</p>
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                        adv.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {adv.status}
                      </span>
                    </div>

                    <div className="inline-block px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold">
                      {adv.expertise}
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 font-medium">{adv.bio}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-500">
                    <span className="flex items-center space-x-1 text-slate-400">
                      <span>Order:</span>
                      <span className="text-slate-800 font-black">#{adv.displayOrder}</span>
                    </span>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleToggleAdviserStatus(adv)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          adv.status === 'active' ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {adv.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        onClick={() => handleEditAdviser(adv)}
                        className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                        title="Edit Adviser"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteAdviserConfirm(adv)}
                        className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                        title="Delete Adviser"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 6: MEDIA PARTNERS CMS                                                */}
      {/* ======================================================================== */}
      {activeCmsTab === 'media' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={mediaSearch}
                onChange={(e) => setMediaSearch(e.target.value)}
                placeholder="Search by partner name or coverage description..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all outline-hidden"
              />
            </div>

            <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
              <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                {['All', 'Active', 'Inactive'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setMediaStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      mediaStatusFilter === st ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredMediaPartners.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3 shadow-xs">
              <Newspaper className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-black text-slate-800">No Media Partners Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">No media partners match your current search or status filter.</p>
              <button
                onClick={handleOpenNewMedia}
                className="px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-xl shadow-xs hover:bg-blue-700 transition-all cursor-pointer inline-flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Media Partner</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMediaPartners.map((m) => (
                <div key={m.id} className="bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-14 h-14 rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0 p-1 flex items-center justify-center">
                          <img
                            src={m.logoUrl || 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=300&q=80'}
                            alt={m.partnerName || m.name}
                            className="max-h-full max-w-full object-contain"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div>
                          <h4 className="font-black text-slate-900 text-sm">{m.partnerName || m.name}</h4>
                          {m.websiteUrl && (
                            <a
                              href={m.websiteUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-blue-600 hover:underline flex items-center space-x-1 font-bold"
                            >
                              <span>Visit Publication</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                        m.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {m.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 font-medium">{m.description}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-500">
                    <span className="flex items-center space-x-1 text-slate-400">
                      <span>Order:</span>
                      <span className="text-slate-800 font-black">#{m.displayOrder}</span>
                    </span>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleToggleMediaStatus(m)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          m.status === 'active' ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {m.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        onClick={() => handleEditMedia(m)}
                        className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                        title="Edit Partner"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteMediaConfirm(m)}
                        className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                        title="Delete Partner"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 7: CLIENT TESTIMONIALS CMS                                           */}
      {/* ======================================================================== */}
      {activeCmsTab === 'testimonials' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={testimonialSearch}
                onChange={(e) => setTestimonialSearch(e.target.value)}
                placeholder="Search candidate name, party, campaign quote..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all outline-hidden"
              />
            </div>

            <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
              <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                {['All', 'Active', 'Inactive'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setTestimonialStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      testimonialStatusFilter === st ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredTestimonials.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3 shadow-xs">
              <Quote className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-black text-slate-800">No Client Testimonials Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">No candidate testimonials match your current search or status filter.</p>
              <button
                onClick={handleOpenNewTestimonial}
                className="px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-xl shadow-xs hover:bg-blue-700 transition-all cursor-pointer inline-flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Testimonial</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTestimonials.map((t) => (
                <div key={t.id} className="bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-slate-200 bg-slate-100 shrink-0">
                          <img
                            src={t.photoUrl || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80'}
                            alt={t.clientName}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div>
                          <h4 className="font-black text-slate-900 text-sm">{t.clientName}</h4>
                          <p className="text-xs text-slate-500 font-medium">{t.designation} • <span className="text-slate-700 font-bold">{t.organization}</span></p>
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                        t.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {t.status}
                      </span>
                    </div>

                    <div className="inline-block px-2.5 py-1 bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-bold">
                      📍 {t.campaign}
                    </div>

                    <p className="text-xs text-slate-700 italic leading-relaxed line-clamp-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      "{t.testimonial}"
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-500">
                    <span className="flex items-center space-x-1 text-slate-400">
                      <span>Order:</span>
                      <span className="text-slate-800 font-black">#{t.displayOrder}</span>
                    </span>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleToggleTestimonialStatus(t)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          t.status === 'active' ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {t.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        onClick={() => handleEditTestimonial(t)}
                        className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                        title="Edit Testimonial"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTestimonialConfirm(t)}
                        className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                        title="Delete Testimonial"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 8: SERVICES CATALOG CMS                                              */}
      {/* ======================================================================== */}
      {activeCmsTab === 'services' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                placeholder="Search services by title, description..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all outline-hidden"
              />
            </div>

            <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
              <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                {['All', 'strategy', 'digital', 'ground', 'intelligence'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setServiceCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer uppercase text-[10px] ${
                      serviceCategoryFilter === cat ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredServices.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3 shadow-xs">
              <Layers className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-black text-slate-800">No Services Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">No services match your current search or category filter.</p>
              <button
                onClick={handleOpenNewService}
                className="px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-xl shadow-xs hover:bg-blue-700 transition-all cursor-pointer inline-flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Create Service</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredServices.map((srv) => (
                <div key={srv.id} className="bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="relative h-36 rounded-2xl overflow-hidden bg-slate-900">
                      {srv.imageUrl ? (
                        <img src={srv.imageUrl} alt={srv.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-blue-900/40 text-blue-300">
                          <Layers className="w-8 h-8" />
                        </div>
                      )}
                      <div className="absolute top-2 left-2">
                        <span className="px-2.5 py-1 bg-white/90 backdrop-blur-md text-blue-900 text-[10px] font-black rounded-lg uppercase">
                          {srv.categoryLabel || srv.category}
                        </span>
                      </div>
                      <div className="absolute bottom-2 right-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${srv.isPublished !== false ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-white'}`}>
                          {srv.isPublished !== false ? 'Published' : 'Unpublished'}
                        </span>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900 tracking-tight">{srv.title}</h4>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">{srv.description}</p>
                    </div>

                    <div className="flex items-center justify-between text-xs font-bold text-blue-900 bg-blue-50 px-3 py-2 rounded-xl">
                      <span>Pricing</span>
                      <span>{srv.pricing || 'Custom'}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => handleToggleServicePublish(srv)}
                      className={`px-3 py-1.5 rounded-xl font-bold text-[11px] cursor-pointer transition-colors ${
                        srv.isPublished !== false ? 'bg-amber-100 text-amber-800 hover:bg-amber-200' : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                      }`}
                    >
                      {srv.isPublished !== false ? 'Unpublish' : 'Publish'}
                    </button>

                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => handleOpenEditService(srv)}
                        className="p-2 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 rounded-xl transition-colors cursor-pointer"
                        title="Edit Service"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteServiceConfirm(srv)}
                        className="p-2 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 rounded-xl transition-colors cursor-pointer"
                        title="Delete Service"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 1: BLOG EDITOR (CREATE & EDIT)                                      */}
      {/* ======================================================================== */}
      {isBlogModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-start justify-center p-2 sm:p-4 md:p-6 overflow-y-auto pt-3 sm:pt-6">
          <div className="relative w-full max-w-5xl lg:max-w-6xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-4 animate-in fade-in zoom-in-95 duration-200 flex flex-col">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2.5">
                <BookOpen className="w-5 h-5 text-blue-400" />
                <h3 className="text-lg font-black">
                  {editingBlog ? 'Edit Blog Article' : 'Create & Publish New Blog Article'}
                </h3>
              </div>
              <button
                onClick={() => setIsBlogModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveBlog} className="p-6 sm:p-8 space-y-6 max-h-[80vh] overflow-y-auto text-xs">
              {/* Row 1: Title & Category */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-800 mb-1">Article Headline / Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 5 Data-Driven Micro-Targeting Strategies for Assembly Elections 2026"
                    value={blogFormData.title}
                    onChange={(e) => setBlogFormData({ ...blogFormData, title: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Category *</label>
                  <select
                    value={blogFormData.category}
                    onChange={(e) => setBlogFormData({ ...blogFormData, category: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="Election Strategy">Election Strategy</option>
                    <option value="Booth Management">Booth Management</option>
                    <option value="Digital Campaigning">Digital Campaigning</option>
                    <option value="Legal Rules">Legal Rules</option>
                    <option value="Voter Outreach">Voter Outreach</option>
                    <option value="AI War Room Intel">AI War Room Intel</option>
                    <option value="ECI Compliance">ECI Compliance</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Featured Image via Cloudinary */}
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-900 text-xs flex items-center space-x-1.5">
                    <Cloud className="w-4 h-4 text-blue-600" />
                    <span>Featured Cover Image (Cloudinary CDN Upload)</span>
                  </label>
                  <span className="text-[10px] text-slate-500 font-semibold">Recommended: 1200x630 (16:9 banner)</span>
                </div>

                <CloudinaryImageUploader
                  value={blogFormData.imageUrl}
                  onChange={(newUrl) => setBlogFormData({ ...blogFormData, imageUrl: newUrl })}
                  folder="election_os/blogs"
                  label="Upload Blog Cover Image via Cloudinary"
                  helpText="Supports PNG, JPG, WEBP, SVG (Max 12MB). Generates global CDN delivery URLs."
                  aspectRatio="banner"
                />
              </div>

              {/* Row 3: Excerpt Summary */}
              <div>
                <label className="block font-bold text-slate-800 mb-1">Article Excerpt / Teaser Summary *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Brief 2-sentence summary shown on blog preview cards and search results..."
                  value={blogFormData.excerpt}
                  onChange={(e) => setBlogFormData({ ...blogFormData, excerpt: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              {/* Row 4: Full Content Editor */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-800">
                    Full Article Content (Markdown & Text Supported) *
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">Use ### for headings, - for bullet lists</span>
                </div>
                <textarea
                  required
                  rows={8}
                  placeholder="Write the full analytical article here. You can use markdown headings, bullet points, and numbered lists..."
                  value={blogFormData.content}
                  onChange={(e) => setBlogFormData({ ...blogFormData, content: e.target.value })}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden leading-relaxed"
                />
              </div>

              {/* Row 5: Author, Read Time, Publish Date & Slug */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Author Name</label>
                  <input
                    type="text"
                    value={blogFormData.author}
                    onChange={(e) => setBlogFormData({ ...blogFormData, author: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Author Title / Role</label>
                  <input
                    type="text"
                    value={blogFormData.authorRole}
                    onChange={(e) => setBlogFormData({ ...blogFormData, authorRole: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Read Time Estimate</label>
                  <input
                    type="text"
                    value={blogFormData.readTime}
                    onChange={(e) => setBlogFormData({ ...blogFormData, readTime: e.target.value })}
                    placeholder="e.g. 5 min read"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Publication Date</label>
                  <input
                    type="text"
                    value={blogFormData.date}
                    onChange={(e) => setBlogFormData({ ...blogFormData, date: e.target.value })}
                    placeholder="e.g. Aug 2026"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              {/* Row 6: Tags & Hashtags */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-700">Article Hashtags & SEO Keywords</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Type tag (e.g. MicroTargeting) and press Add..."
                    value={blogFormData.tagInput}
                    onChange={(e) => setBlogFormData({ ...blogFormData, tagInput: e.target.value })}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddTag(); } }}
                    className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl cursor-pointer"
                  >
                    Add Tag
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {blogFormData.tags.map((t, idx) => (
                    <span key={idx} className="px-2.5 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg font-bold flex items-center space-x-1">
                      <span>#{t}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(t)}
                        className="text-blue-600 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Row 7: Toggles (Featured & Published) */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={blogFormData.isPublished}
                    onChange={(e) => setBlogFormData({ ...blogFormData, isPublished: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded-sm focus:ring-blue-500"
                  />
                  <div>
                    <span className="font-bold text-slate-900 block">Publish Live on Public Website</span>
                    <span className="text-[11px] text-slate-500">Uncheck to save as private draft</span>
                  </div>
                </label>

                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={blogFormData.isFeatured}
                    onChange={(e) => setBlogFormData({ ...blogFormData, isFeatured: e.target.checked })}
                    className="w-4 h-4 text-amber-600 rounded-sm focus:ring-amber-500"
                  />
                  <div>
                    <span className="font-bold text-slate-900 block">⭐ Highlight as Featured Article</span>
                    <span className="text-[11px] text-slate-500">Pins to hero position on blog hub</span>
                  </div>
                </label>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsBlogModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingBlog ? 'Save Changes' : 'Publish Article'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 2: POLICY EDITOR (CLAUSES BUILDER)                                  */}
      {/* ======================================================================== */}
      {isPolicyModalOpen && policyFormData && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-start justify-center p-2 sm:p-4 md:p-6 overflow-y-auto pt-3 sm:pt-6">
          <div className="relative w-full max-w-5xl lg:max-w-6xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-4 animate-in fade-in zoom-in-95 duration-200 flex flex-col">
            <div className="bg-slate-900 text-white p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2.5">
                <ShieldCheck className="w-5 h-5 text-blue-400" />
                <h3 className="text-lg font-black">
                  Edit Legal Policy: {policyFormData.title}
                </h3>
              </div>
              <button
                onClick={() => setIsPolicyModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePolicy} className="p-6 sm:p-8 space-y-6 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Policy Title *</label>
                  <input
                    type="text"
                    required
                    value={policyFormData.title}
                    onChange={(e) => setPolicyFormData({ ...policyFormData, title: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Compliance Badge Label</label>
                  <input
                    type="text"
                    value={policyFormData.badge || ''}
                    onChange={(e) => setPolicyFormData({ ...policyFormData, badge: e.target.value })}
                    placeholder="e.g. DPDP Act 2023 & ISO 27001 Certified"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-blue-700 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Subtitle / Charter Scope</label>
                <input
                  type="text"
                  value={policyFormData.subtitle || ''}
                  onChange={(e) => setPolicyFormData({ ...policyFormData, subtitle: e.target.value })}
                  placeholder="e.g. Comprehensive Data Protection & Candidate Data Sovereignty Charter"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              {/* Clauses Builder */}
              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-extrabold text-slate-900 text-sm">Policy Clauses & Sections</span>
                  <button
                    type="button"
                    onClick={handleAddPolicySection}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add New Clause</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {policyFormData.sections?.map((section, idx) => (
                    <div key={section.id || idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-blue-600">Clause #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => handleRemovePolicySection(section.id)}
                          className="text-rose-600 hover:text-rose-800 font-bold text-[11px] flex items-center space-x-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove Clause</span>
                        </button>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Clause Heading</label>
                        <input
                          type="text"
                          value={section.heading}
                          onChange={(e) => handlePolicySectionChange(section.id, 'heading', e.target.value)}
                          className="w-full p-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Clause Body Text</label>
                        <textarea
                          rows={3}
                          value={section.body}
                          onChange={(e) => handlePolicySectionChange(section.id, 'body', e.target.value)}
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsPolicyModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Policy Document</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 3: FAQ EDITOR (CREATE & EDIT)                                      */}
      {/* ======================================================================== */}
      {isFaqModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-start justify-center p-2 sm:p-4 md:p-6 overflow-y-auto pt-3 sm:pt-6">
          <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-4 animate-in fade-in zoom-in-95 duration-200 flex flex-col">
            <div className="bg-slate-900 text-white p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2.5">
                <HelpCircle className="w-5 h-5 text-blue-400" />
                <h3 className="text-lg font-black">
                  {editingFaq ? 'Edit Question & Answer' : 'Add New Q&A Item'}
                </h3>
              </div>
              <button
                onClick={() => setIsFaqModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFaq} className="p-6 sm:p-8 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Question Text *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. How quickly can our campaign team be onboarded before election day?"
                  value={faqFormData.question}
                  onChange={(e) => setFaqFormData({ ...faqFormData, question: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Detailed Answer *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Provide a comprehensive, authoritative answer for candidates and public visitors..."
                  value={faqFormData.answer}
                  onChange={(e) => setFaqFormData({ ...faqFormData, answer: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={faqFormData.category}
                    onChange={(e) => setFaqFormData({ ...faqFormData, category: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="General Overview">General Overview</option>
                    <option value="Candidate Onboarding">Candidate Onboarding</option>
                    <option value="Data Privacy & Security">Data Privacy & Security</option>
                    <option value="Booth & War Room">Booth & War Room</option>
                    <option value="Pricing & Billing">Pricing & Billing</option>
                    <option value="ECI Compliance">ECI Compliance</option>
                    <option value="Volunteer GPS">Volunteer GPS</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Audience</label>
                  <select
                    value={faqFormData.audience}
                    onChange={(e) => setFaqFormData({ ...faqFormData, audience: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="All">All Audiences</option>
                    <option value="Candidates">Candidates</option>
                    <option value="Campaign Managers">Campaign Managers</option>
                    <option value="Public & Voters">Public & Voters</option>
                    <option value="Ground Volunteers">Ground Volunteers</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Display Order</label>
                  <input
                    type="number"
                    min="1"
                    value={faqFormData.orderIndex}
                    onChange={(e) => setFaqFormData({ ...faqFormData, orderIndex: parseInt(e.target.value) || 1 })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <label className="flex items-center space-x-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={faqFormData.isActive}
                    onChange={(e) => setFaqFormData({ ...faqFormData, isActive: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded-sm"
                  />
                  <span className="font-bold text-slate-900">Show this Q&A on Public FAQ Hub</span>
                </label>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsFaqModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingFaq ? 'Save Q&A' : 'Create Q&A'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 4: PAGE SEO EDITOR                                                 */}
      {/* ======================================================================== */}
      {editingPage && pageFormData && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-start justify-center p-2 sm:p-4 md:p-6 overflow-y-auto pt-3 sm:pt-6">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-4 animate-in fade-in zoom-in-95 duration-200 flex flex-col">
            <div className="bg-slate-900 text-white p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2.5">
                <Globe className="w-5 h-5 text-blue-400" />
                <h3 className="text-lg font-black">
                  Edit Public Page SEO: {pageFormData.name}
                </h3>
              </div>
              <button
                onClick={() => setEditingPage(null)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePublicPage} className="p-6 sm:p-8 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Page Name / Title</label>
                <input
                  type="text"
                  required
                  value={pageFormData.name}
                  onChange={(e) => setPageFormData({ ...pageFormData, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Search Engine Meta Title *</label>
                <input
                  type="text"
                  required
                  value={pageFormData.metaTitle}
                  onChange={(e) => setPageFormData({ ...pageFormData, metaTitle: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Search Engine Meta Description *</label>
                <textarea
                  required
                  rows={3}
                  value={pageFormData.metaDescription}
                  onChange={(e) => setPageFormData({ ...pageFormData, metaDescription: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Page Status</label>
                <select
                  value={pageFormData.status}
                  onChange={(e) => setPageFormData({ ...pageFormData, status: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                >
                  <option value="active">Active (Publicly Visible)</option>
                  <option value="maintenance">Maintenance Mode (Temporary Notice)</option>
                  <option value="hidden">Hidden / Restricted</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingPage(null)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save SEO Settings</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 5: ARTICLE LIVE PREVIEW READER                                      */}
      {/* ======================================================================== */}
      {blogPreviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-start justify-center p-3 sm:p-6 md:p-8 overflow-y-auto pt-4 sm:pt-8">
          <div className="relative w-full max-w-5xl lg:max-w-6xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-4 animate-in fade-in zoom-in-95 duration-200 flex flex-col">
            {/* Header */}
            <div className="relative h-64 sm:h-80 md:h-96 w-full bg-slate-900 overflow-hidden shrink-0">
              {blogPreviewModal.imageUrl ? (
                <img
                  src={blogPreviewModal.imageUrl}
                  alt={blogPreviewModal.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-800 text-slate-400">
                  <BookOpen className="w-16 h-16" />
                </div>
              )}
              <button
                onClick={() => setBlogPreviewModal(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white transition-colors cursor-pointer backdrop-blur-xs"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 left-4 sm:left-8 flex gap-2">
                <span className="px-3.5 py-1 bg-blue-600 text-white rounded-xl text-xs font-black uppercase shadow-md tracking-wider">
                  {blogPreviewModal.category}
                </span>
                {blogPreviewModal.isFeatured && (
                  <span className="px-3 py-1 bg-amber-500 text-white rounded-xl text-xs font-black shadow-md flex items-center space-x-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Featured Article</span>
                  </span>
                )}
              </div>
            </div>

            {/* Article Content */}
            <div className="p-6 sm:p-10 lg:p-12 space-y-6 max-h-[70vh] overflow-y-auto text-slate-800">
              <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 font-semibold border-b border-slate-100 pb-4 gap-2">
                <span>By {blogPreviewModal.author} ({blogPreviewModal.authorRole || 'Strategist'})</span>
                <span>{blogPreviewModal.date} • {blogPreviewModal.readTime}</span>
              </div>

              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-slate-900 leading-tight">
                {blogPreviewModal.title}
              </h1>

              {blogPreviewModal.excerpt && (
                <p className="text-sm sm:text-base font-semibold text-slate-700 bg-blue-50/70 p-5 rounded-2xl border-l-4 border-blue-600 italic leading-relaxed">
                  "{blogPreviewModal.excerpt}"
                </p>
              )}

              <div className="text-base sm:text-lg text-slate-700 whitespace-pre-line leading-relaxed sm:leading-loose font-normal space-y-4">
                {blogPreviewModal.content}
              </div>

              {blogPreviewModal.tags && (
                <div className="pt-6 border-t border-slate-100 flex flex-wrap gap-2">
                  {blogPreviewModal.tags.map((t, idx) => (
                    <span key={idx} className="px-3 py-1 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-6 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs shrink-0">
              <span className="text-slate-500 font-medium">Public Live Preview Rendering</span>
              <button
                onClick={() => setBlogPreviewModal(null)}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl cursor-pointer shadow-xs"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 6: POLICY LIVE PREVIEW READER                                      */}
      {/* ======================================================================== */}
      {policyPreviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-start justify-center p-3 sm:p-6 md:p-8 overflow-y-auto pt-4 sm:pt-8">
          <div className="relative w-full max-w-5xl lg:max-w-6xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-4 animate-in fade-in zoom-in-95 duration-200 flex flex-col">
            <div className="bg-slate-900 text-white p-6 sm:p-8 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="space-y-1">
                <span className="px-2.5 py-0.5 bg-blue-500/20 text-blue-300 border border-blue-400/30 rounded-full text-[10px] font-black uppercase">
                  {policyPreviewModal.badge}
                </span>
                <h3 className="text-xl sm:text-2xl font-black">{policyPreviewModal.title}</h3>
                <p className="text-xs text-slate-300">{policyPreviewModal.subtitle}</p>
              </div>
              <button
                onClick={() => setPolicyPreviewModal(null)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-10 space-y-6 max-h-[70vh] overflow-y-auto text-xs text-slate-700 leading-relaxed">
              <span className="text-[11px] text-slate-400 font-semibold block">
                Last Updated: {policyPreviewModal.lastUpdated} | Effective for all 2026 Campaigns
              </span>

              {policyPreviewModal.sections?.map((sec, idx) => (
                <div key={sec.id || idx} className="space-y-1.5">
                  <h4 className="font-bold text-slate-900 text-sm sm:text-base">{sec.heading}</h4>
                  <p className="font-medium text-slate-600 leading-relaxed text-xs sm:text-sm">{sec.body}</p>
                </div>
              ))}
            </div>

            <div className="p-4 sm:p-6 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
              <button
                onClick={() => setPolicyPreviewModal(null)}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 7: ADVISER EDITOR (CREATE & EDIT)                                  */}
      {/* ======================================================================== */}
      {isAdviserModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-start justify-center p-2 sm:p-4 md:p-6 overflow-y-auto pt-3 sm:pt-6">
          <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-4 animate-in fade-in zoom-in-95 duration-200 flex flex-col">
            <div className="bg-slate-900 text-white p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2.5">
                <Users className="w-5 h-5 text-blue-400" />
                <h3 className="text-lg font-black">
                  {editingAdviser ? 'Edit Strategy Adviser' : 'Add Senior Strategy Adviser'}
                </h3>
              </div>
              <button
                onClick={() => setIsAdviserModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAdviser} className="p-6 sm:p-8 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. K. Radhakrishnan"
                    value={adviserFormData.name}
                    onChange={(e) => setAdviserFormData({ ...adviserFormData, name: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Designation & Role</label>
                  <input
                    type="text"
                    placeholder="e.g. Former Chief Electoral Commissioner"
                    value={adviserFormData.designation}
                    onChange={(e) => setAdviserFormData({ ...adviserFormData, designation: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Expertise Tag</label>
                  <input
                    type="text"
                    placeholder="e.g. Electoral Strategy & Booth Management"
                    value={adviserFormData.expertise}
                    onChange={(e) => setAdviserFormData({ ...adviserFormData, expertise: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Display Order</label>
                    <input
                      type="number"
                      min={1}
                      value={adviserFormData.displayOrder}
                      onChange={(e) => setAdviserFormData({ ...adviserFormData, displayOrder: parseInt(e.target.value) || 1 })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Status</label>
                    <select
                      value={adviserFormData.status}
                      onChange={(e) => setAdviserFormData({ ...adviserFormData, status: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                    >
                      <option value="active">Active (Public)</option>
                      <option value="inactive">Inactive (Hidden)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Adviser Photo (Cloudinary / Direct URL)</label>
                <CloudinaryImageUploader
                  value={adviserFormData.photoUrl}
                  onChange={(url) => setAdviserFormData({ ...adviserFormData, photoUrl: url })}
                  folder="election_os/advisers"
                  label="Adviser Photo (Cloudinary / Direct URL)"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Biography & Credentials</label>
                <textarea
                  rows={4}
                  placeholder="30+ years in election management, campaign architecture, and booth strategy..."
                  value={adviserFormData.bio}
                  onChange={(e) => setAdviserFormData({ ...adviserFormData, bio: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAdviserModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Adviser Record</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 8: MEDIA PARTNER EDITOR (CREATE & EDIT)                            */}
      {/* ======================================================================== */}
      {isMediaModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-start justify-center p-2 sm:p-4 md:p-6 overflow-y-auto pt-3 sm:pt-6">
          <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-4 animate-in fade-in zoom-in-95 duration-200 flex flex-col">
            <div className="bg-slate-900 text-white p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2.5">
                <Newspaper className="w-5 h-5 text-blue-400" />
                <h3 className="text-lg font-black">
                  {editingMedia ? 'Edit Media Partner' : 'Add Media Partner'}
                </h3>
              </div>
              <button
                onClick={() => setIsMediaModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMedia} className="p-6 sm:p-8 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Partner / Publication Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Times of India Electoral Bureau"
                    value={mediaFormData.partnerName}
                    onChange={(e) => setMediaFormData({ ...mediaFormData, partnerName: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Website URL</label>
                  <input
                    type="url"
                    placeholder="https://timesofindia.indiatimes.com"
                    value={mediaFormData.websiteUrl}
                    onChange={(e) => setMediaFormData({ ...mediaFormData, websiteUrl: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={mediaFormData.displayOrder}
                    onChange={(e) => setMediaFormData({ ...mediaFormData, displayOrder: parseInt(e.target.value) || 1 })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Status</label>
                  <select
                    value={mediaFormData.status}
                    onChange={(e) => setMediaFormData({ ...mediaFormData, status: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="active">Active (Public)</option>
                    <option value="inactive">Inactive (Hidden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Media Logo (Cloudinary / Direct URL)</label>
                <CloudinaryImageUploader
                  currentImageUrl={mediaFormData.logoUrl}
                  onImageUploaded={(url) => setMediaFormData({ ...mediaFormData, logoUrl: url })}
                  presetFolder="media-partners"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Coverage Description / Endorsement</label>
                <textarea
                  rows={3}
                  placeholder="Featured coverage on AI Election OS micro-targeting and booth analytics..."
                  value={mediaFormData.description}
                  onChange={(e) => setMediaFormData({ ...mediaFormData, description: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsMediaModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Media Partner</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 9: TESTIMONIAL EDITOR (CREATE & EDIT)                              */}
      {/* ======================================================================== */}
      {isTestimonialModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-start justify-center p-2 sm:p-4 md:p-6 overflow-y-auto pt-3 sm:pt-6">
          <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-4 animate-in fade-in zoom-in-95 duration-200 flex flex-col">
            <div className="bg-slate-900 text-white p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2.5">
                <Quote className="w-5 h-5 text-blue-400" />
                <h3 className="text-lg font-black">
                  {editingTestimonial ? 'Edit Candidate Testimonial' : 'Add Candidate Testimonial'}
                </h3>
              </div>
              <button
                onClick={() => setIsTestimonialModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTestimonial} className="p-6 sm:p-8 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Candidate / Client Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rajesh Kumar"
                    value={testimonialFormData.clientName}
                    onChange={(e) => setTestimonialFormData({ ...testimonialFormData, clientName: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Designation & Role</label>
                  <input
                    type="text"
                    placeholder="e.g. MLA Candidate / State Campaign In-Charge"
                    value={testimonialFormData.designation}
                    onChange={(e) => setTestimonialFormData({ ...testimonialFormData, designation: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Organization / Party</label>
                  <input
                    type="text"
                    placeholder="e.g. National Democratic Alliance"
                    value={testimonialFormData.organization}
                    onChange={(e) => setTestimonialFormData({ ...testimonialFormData, organization: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Campaign / Constituency</label>
                  <input
                    type="text"
                    placeholder="e.g. Lucknow East AC #173 (Vidhan Sabha)"
                    value={testimonialFormData.campaign}
                    onChange={(e) => setTestimonialFormData({ ...testimonialFormData, campaign: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={testimonialFormData.displayOrder}
                    onChange={(e) => setTestimonialFormData({ ...testimonialFormData, displayOrder: parseInt(e.target.value) || 1 })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Status</label>
                  <select
                    value={testimonialFormData.status}
                    onChange={(e) => setTestimonialFormData({ ...testimonialFormData, status: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="active">Active (Public)</option>
                    <option value="inactive">Inactive (Hidden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Candidate Photo (Cloudinary / Direct URL)</label>
                <CloudinaryImageUploader
                  currentImageUrl={testimonialFormData.photoUrl}
                  onImageUploaded={(url) => setTestimonialFormData({ ...testimonialFormData, photoUrl: url })}
                  presetFolder="testimonials"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Testimonial Quote *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="The booth intelligence and voter sentiment engine gave us an insurmountable edge on polling day..."
                  value={testimonialFormData.testimonial}
                  onChange={(e) => setTestimonialFormData({ ...testimonialFormData, testimonial: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsTestimonialModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Testimonial</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* DELETE CONFIRMATION DIALOGS                                              */}
      {/* ======================================================================== */}
      {deleteBlogConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-lg text-slate-900">Delete Blog Article?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete <strong className="text-slate-800">"{deleteBlogConfirm.title}"</strong>? This will permanently remove it from the public blog engine and CMS.
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                onClick={() => setDeleteBlogConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteBlog(deleteBlogConfirm.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Yes, Delete Article
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteFaqConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-lg text-slate-900">Delete Q&A Item?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete <strong className="text-slate-800">"{deleteFaqConfirm.question}"</strong>?
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                onClick={() => setDeleteFaqConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteFaq(deleteFaqConfirm.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Yes, Delete Q&A
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteAdviserConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-lg text-slate-900">Delete Senior Adviser?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete <strong className="text-slate-800">"{deleteAdviserConfirm.name}"</strong>?
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                onClick={() => setDeleteAdviserConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteAdviser(deleteAdviserConfirm.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Yes, Delete Adviser
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteMediaConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-lg text-slate-900">Delete Media Partner?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete <strong className="text-slate-800">"{deleteMediaConfirm.partnerName || deleteMediaConfirm.name}"</strong>?
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                onClick={() => setDeleteMediaConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteMedia(deleteMediaConfirm.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Yes, Delete Partner
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTestimonialConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-lg text-slate-900">Delete Candidate Testimonial?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete the testimonial by <strong className="text-slate-800">"{deleteTestimonialConfirm.clientName}"</strong>?
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                onClick={() => setDeleteTestimonialConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteTestimonial(deleteTestimonialConfirm.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Yes, Delete Testimonial
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SERVICE EDITOR MODAL */}
      {isServiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-start justify-center p-2 sm:p-4 md:p-6 overflow-y-auto pt-3 sm:pt-6">
          <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-4 animate-in fade-in zoom-in-95 duration-200 flex flex-col">
            <div className="bg-slate-900 text-white p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2.5">
                <Layers className="w-5 h-5 text-blue-400" />
                <h3 className="text-lg font-black">
                  {editingService ? 'Edit Campaign Service' : 'Create Campaign Service'}
                </h3>
              </div>
              <button
                onClick={() => setIsServiceModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveService} className="p-6 sm:p-8 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Service Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Constituency Micro-Targeting & Swing Strategy"
                    value={serviceFormData.title}
                    onChange={(e) => setServiceFormData({ ...serviceFormData, title: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Category</label>
                  <select
                    value={serviceFormData.category}
                    onChange={(e) => {
                      const val = e.target.value;
                      const labels = {
                        strategy: 'Campaign Strategy',
                        digital: 'Digital Campaigning',
                        ground: 'Ground Operations',
                        intelligence: 'Political Intelligence'
                      };
                      setServiceFormData({ ...serviceFormData, category: val, categoryLabel: labels[val] || 'Campaign Strategy' });
                    }}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="strategy">Campaign Strategy</option>
                    <option value="digital">Digital Campaigning</option>
                    <option value="ground">Ground Operations</option>
                    <option value="intelligence">Political Intelligence</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Category Label</label>
                  <input
                    type="text"
                    value={serviceFormData.categoryLabel}
                    onChange={(e) => setServiceFormData({ ...serviceFormData, categoryLabel: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Icon Name (Lucide)</label>
                  <select
                    value={serviceFormData.iconName}
                    onChange={(e) => setServiceFormData({ ...serviceFormData, iconName: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="BarChart3">BarChart3 (Strategy/Analytics)</option>
                    <option value="ShieldCheck">ShieldCheck (Audit/Security)</option>
                    <option value="Sparkles">Sparkles (AI/PR)</option>
                    <option value="Megaphone">Megaphone (Broadcast)</option>
                    <option value="Users">Users (Ground Teams)</option>
                    <option value="Globe">Globe (GOTV/War Room)</option>
                    <option value="MessageSquare">MessageSquare (Sentiment)</option>
                    <option value="Award">Award (Opposition Intel)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Pricing / Investment</label>
                  <input
                    type="text"
                    placeholder="e.g. ₹ 1,50,000 / Campaign"
                    value={serviceFormData.pricing}
                    onChange={(e) => setServiceFormData({ ...serviceFormData, pricing: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={serviceFormData.displayOrder}
                    onChange={(e) => setServiceFormData({ ...serviceFormData, displayOrder: parseInt(e.target.value) || 1 })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Featured on Home?</label>
                  <select
                    value={serviceFormData.isFeatured ? 'true' : 'false'}
                    onChange={(e) => setServiceFormData({ ...serviceFormData, isFeatured: e.target.value === 'true' })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="true">Featured (Top 3 on Home)</option>
                    <option value="false">Standard Catalog Only</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Publish Status</label>
                  <select
                    value={serviceFormData.isPublished ? 'true' : 'false'}
                    onChange={(e) => setServiceFormData({ ...serviceFormData, isPublished: e.target.value === 'true' })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="true">Published (Public Catalog)</option>
                    <option value="false">Unpublished (Draft)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">CTA Button Text</label>
                  <input
                    type="text"
                    value={serviceFormData.ctaText}
                    onChange={(e) => setServiceFormData({ ...serviceFormData, ctaText: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Short Description (Cards & Previews)</label>
                <textarea
                  rows={2}
                  value={serviceFormData.description}
                  onChange={(e) => setServiceFormData({ ...serviceFormData, description: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden resize-none"
                  placeholder="Summary of service offerings..."
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Detailed Description (Modal View)</label>
                <textarea
                  rows={3}
                  value={serviceFormData.detailedDescription}
                  onChange={(e) => setServiceFormData({ ...serviceFormData, detailedDescription: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden resize-none"
                  placeholder="Full scope and methodology of this service..."
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Key Features / Deliverables (One feature per line)</label>
                <textarea
                  rows={3}
                  value={serviceFormData.features}
                  onChange={(e) => setServiceFormData({ ...serviceFormData, features: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  placeholder="Feature 1&#10;Feature 2&#10;Feature 3"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Service Banner Image (Cloudinary / Laptop & Mobile Upload)</label>
                <CloudinaryImageUploader
                  currentImageUrl={serviceFormData.imageUrl}
                  onImageUploaded={(url) => setServiceFormData({ ...serviceFormData, imageUrl: url })}
                  presetFolder="services"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsServiceModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md transition-all cursor-pointer"
                >
                  {editingService ? 'Save Changes' : 'Publish Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE SERVICE CONFIRMATION MODAL */}
      {deleteServiceConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-lg text-slate-900">Delete Campaign Service?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete <strong className="text-slate-800">"{deleteServiceConfirm.title}"</strong> from the public catalog?
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                onClick={() => setDeleteServiceConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteService(deleteServiceConfirm.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Yes, Delete Service
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB: ABOUT PAGE BUILDER CMS (SECTIONS, TEAM, SPECIALISTS, SETTINGS)      */}
      {/* ======================================================================== */}
      {(activeCmsTab === 'about' || activeCmsTab === 'about-team' || activeCmsTab === 'about-specialists') && (
        <AboutPageBuilderCMS
          initialSubTab={
            activeCmsTab === 'about-team'
              ? 'team'
              : activeCmsTab === 'about-specialists'
              ? 'specialists'
              : 'sections'
          }
        />
      )}

      {/* ------------------------------------------------------------------------ */}
      {/* SUCCESS STORIES SECTION                                                   */}
      {/* ------------------------------------------------------------------------ */}
      {activeCmsTab === 'success_stories' && (
        <div className="space-y-6">
          {/* Header & Controls */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <span>Candidate Success Stories & Proven Electoral Outcomes</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  PostgreSQL-backed candidate outcome cards displayed on the public home page across Lok Sabha, Assembly, MLC, Municipal & Panchayat seats.
                </p>
              </div>
              <button
                onClick={handleOpenNewStory}
                className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center space-x-2 cursor-pointer transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Success Story</span>
              </button>
            </div>

            {/* Search & Category Filter Tabs */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by title, party, outcome..."
                  value={storySearch}
                  onChange={(e) => setStorySearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              {/* Category Filter Tabs */}
              <div className="flex items-center space-x-1 overflow-x-auto w-full md:w-auto text-xs font-bold">
                {['All', 'Lok Sabha', 'Assembly', 'MLC', 'Municipal', 'Panchayat'].map((type) => (
                  <button
                    key={type}
                    onClick={async () => {
                      setStoryTypeFilter(type);
                      const data = await fetchAdminSuccessStoriesApi(type);
                      if (Array.isArray(data)) setSuccessStories(data);
                    }}
                    className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                      storyTypeFilter === type
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Stories List / Grid */}
          {filteredSuccessStories.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
              <Trophy className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-black text-slate-800 text-base">No Success Stories Found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No published or draft success stories match your active filter. Click "Add Success Story" to create a new outcome record in PostgreSQL.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredSuccessStories.map((story) => {
                const isPublished = story.isPublished !== undefined ? Boolean(story.isPublished) : (story.is_published !== undefined ? Boolean(story.is_published) : true);
                const electionType = story.electionType || story.election_type || 'Assembly';
                const party = story.partyOrCandidate || story.party_or_candidate || 'Candidate';
                const votersReached = story.votersReached || story.voters_reached || 'N/A';
                const outcomeResult = story.outcomeResult || story.outcome_result || story.result || 'N/A';

                return (
                  <div key={story.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all space-y-4 flex flex-col justify-between">
                    <div className="space-y-3">
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center space-x-2">
                          <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-extrabold border border-blue-200">
                            {electionType} Election
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                            {party}
                          </span>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center space-x-1 ${
                          isPublished
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{isPublished ? 'Published' : 'Draft'}</span>
                        </span>
                      </div>

                      {/* Title & Description */}
                      <h3 className="text-lg font-black text-slate-900 leading-snug">{story.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed font-medium">
                        {story.description || story.summary}
                      </p>

                      {/* Population & Voters Reached */}
                      <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Population</div>
                          <div className="font-extrabold text-slate-900 mt-0.5">{story.population || 'N/A'}</div>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Voters Reached</div>
                          <div className="font-extrabold text-blue-700 mt-0.5">{votersReached}</div>
                        </div>
                      </div>

                      {/* Outcome Result Box */}
                      <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center justify-between">
                        <span>🏆 Outcome Result:</span>
                        <span className="text-emerald-700 font-black">{outcomeResult}</span>
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
                      <span className="text-[10px] text-slate-400">
                        Order: #{story.displayOrder ?? story.display_order ?? 1}
                      </span>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleTogglePublishStory(story)}
                          className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center space-x-1 ${
                            isPublished
                              ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isPublished ? 'Unpublish' : 'Publish'}</span>
                        </button>
                        <button
                          onClick={() => handleOpenEditStory(story)}
                          className="p-1.5 bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600 rounded-xl transition-all cursor-pointer"
                          title="Edit Story"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteStoryConfirm(story)}
                          className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition-all cursor-pointer"
                          title="Delete Story"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------------------ */}
      {/* SUCCESS STORY CREATE / EDIT MODAL                                        */}
      {/* ------------------------------------------------------------------------ */}
      {isStoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-2xl w-full space-y-6 shadow-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center space-x-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <span>{editingStory ? 'Edit Candidate Success Story' : 'Add Candidate Success Story'}</span>
                </h3>
                <p className="text-xs text-slate-500">Super Admin PostgreSQL CRUD module for public election outcomes.</p>
              </div>
              <button
                onClick={() => setIsStoryModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveStory} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 text-xs mb-1">Category / Election Type *</label>
                  <select
                    value={storyFormData.category || getStoryCategoryCode(storyFormData.electionType)}
                    onChange={(e) => {
                      const catCode = e.target.value;
                      const catLabel = getStoryCategoryLabel(catCode);
                      setStoryFormData({ ...storyFormData, category: catCode, electionType: catLabel });
                    }}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    {SUCCESS_STORY_CATEGORIES.map(cat => (
                      <option key={cat.code} value={cat.code}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 text-xs mb-1">Party / Candidate Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Progressive Front / Independent"
                    value={storyFormData.partyOrCandidate}
                    onChange={(e) => setStoryFormData({ ...storyFormData, partyOrCandidate: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 text-xs mb-1">Story Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Varanasi South Assembly Election 2026"
                  value={storyFormData.title}
                  onChange={(e) => setStoryFormData({ ...storyFormData, title: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 text-xs mb-1">Description / Summary *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Brief summary of AI strategy and ground execution that led to outcome..."
                  value={storyFormData.description}
                  onChange={(e) => setStoryFormData({ ...storyFormData, description: e.target.value })}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 text-xs mb-1">Population</label>
                  <input
                    type="text"
                    placeholder="e.g. 385,000"
                    value={storyFormData.population}
                    onChange={(e) => setStoryFormData({ ...storyFormData, population: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 text-xs mb-1">Voters Reached</label>
                  <input
                    type="text"
                    placeholder="e.g. 310,000"
                    value={storyFormData.votersReached}
                    onChange={(e) => setStoryFormData({ ...storyFormData, votersReached: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 text-xs mb-1">Outcome Result *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Won by 18,420 Margin (+14% Shift)"
                  value={storyFormData.outcomeResult}
                  onChange={(e) => setStoryFormData({ ...storyFormData, outcomeResult: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-emerald-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 text-xs mb-1">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={storyFormData.displayOrder}
                    onChange={(e) => setStoryFormData({ ...storyFormData, displayOrder: parseInt(e.target.value) || 1 })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 text-xs mb-1">Publishing Status</label>
                  <select
                    value={storyFormData.isPublished ? 'published' : 'draft'}
                    onChange={(e) => setStoryFormData({ ...storyFormData, isPublished: e.target.value === 'published' })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="published">Published (Visible on Home Page)</option>
                    <option value="draft">Draft (Hidden from Public)</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsStoryModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md transition-all cursor-pointer"
                >
                  {editingStory ? 'Save Changes' : 'Publish Success Story'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------------ */}
      {/* DELETE SUCCESS STORY CONFIRMATION MODAL                                  */}
      {/* ------------------------------------------------------------------------ */}
      {deleteStoryConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-lg text-slate-900">Delete Success Story?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete <strong className="text-slate-800">"{deleteStoryConfirm.title}"</strong> from PostgreSQL?
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                onClick={() => setDeleteStoryConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteStory(deleteStoryConfirm.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Yes, Delete Story
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ABOUT SECTION CREATE / EDIT MODAL */}
      {isAboutModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-2xl w-full space-y-6 shadow-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  {editingAbout ? 'Edit About Page Section' : 'Create New About Section'}
                </h3>
                <p className="text-xs text-slate-500">SuperAdmin controlled 100% PostgreSQL & Cloudinary content.</p>
              </div>
              <button
                onClick={() => setIsAboutModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAbout} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Section Unique Key</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. introduction, mission, vision"
                    value={aboutFormData.sectionKey}
                    onChange={(e) => setAboutFormData({ ...aboutFormData, sectionKey: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Badge Tag</label>
                  <input
                    type="text"
                    placeholder="e.g. About AI Election OS"
                    value={aboutFormData.badge}
                    onChange={(e) => setAboutFormData({ ...aboutFormData, badge: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Section Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. The Next-Generation Electoral Intelligence & Campaign Command OS"
                  value={aboutFormData.title}
                  onChange={(e) => setAboutFormData({ ...aboutFormData, title: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Subtitle</label>
                <input
                  type="text"
                  placeholder="Brief descriptive subtitle or tagline"
                  value={aboutFormData.subtitle}
                  onChange={(e) => setAboutFormData({ ...aboutFormData, subtitle: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Detailed Content Paragraph</label>
                <textarea
                  rows={4}
                  placeholder="Comprehensive description for this About page section..."
                  value={aboutFormData.content}
                  onChange={(e) => setAboutFormData({ ...aboutFormData, content: e.target.value })}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-normal text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={aboutFormData.displayOrder}
                    onChange={(e) => setAboutFormData({ ...aboutFormData, displayOrder: parseInt(e.target.value) || 1 })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Status</label>
                  <select
                    value={aboutFormData.status}
                    onChange={(e) => setAboutFormData({ ...aboutFormData, status: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="active">Active (Published)</option>
                    <option value="draft">Draft (Unpublished)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Section Visual / Image (Cloudinary / Laptop & Mobile Upload)</label>
                <CloudinaryImageUploader
                  currentImageUrl={aboutFormData.imageUrl}
                  onImageUploaded={(url) => setAboutFormData({ ...aboutFormData, imageUrl: url })}
                  presetFolder="about"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsAboutModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md transition-all cursor-pointer"
                >
                  {editingAbout ? 'Save Changes' : 'Publish Section'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE ABOUT CONFIRMATION MODAL */}
      {deleteAboutConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-lg text-slate-900">Delete About Section?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete <strong className="text-slate-800">"{deleteAboutConfirm.title}"</strong>?
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                onClick={() => setDeleteAboutConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteAbout(deleteAboutConfirm.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Yes, Delete Section
              </button>
            </div>
          </div>
        </div>
      )}
      {/* POLICY CREATE / EDIT MODAL */}
      {isPolicyModalOpen && policyFormData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-3xl w-full space-y-6 shadow-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  {selectedPolicy ? 'Edit Policy Page & Legal Clauses' : 'Create New Policy Page'}
                </h3>
                <p className="text-xs text-slate-500">Manage clean URL slugs, legal clauses, and publication status.</p>
              </div>
              <button
                onClick={() => setIsPolicyModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePolicy} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 text-xs mb-1">Policy Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Privacy Policy"
                    value={policyFormData.title}
                    onChange={(e) => {
                      const newTitle = e.target.value;
                      const generatedSlug = newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
                      setPolicyFormData({ ...policyFormData, title: newTitle, slug: generatedSlug });
                    }}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 text-xs mb-1">URL Slug (Clean Path)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. privacy-policy"
                    value={policyFormData.slug}
                    onChange={(e) => setPolicyFormData({ ...policyFormData, slug: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs text-blue-600 font-bold focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-800 text-xs mb-1">Subtitle / Charter Summary</label>
                  <input
                    type="text"
                    placeholder="Comprehensive Data Protection Charter"
                    value={policyFormData.subtitle}
                    onChange={(e) => setPolicyFormData({ ...policyFormData, subtitle: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 text-xs mb-1">Badge Tag</label>
                  <input
                    type="text"
                    placeholder="DPDP Act 2023 Certified"
                    value={policyFormData.badge}
                    onChange={(e) => setPolicyFormData({ ...policyFormData, badge: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-bold text-slate-800 text-xs">Legal Clauses & Sections</label>
                  <button
                    type="button"
                    onClick={handleAddPolicySection}
                    className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-600 font-bold text-xs rounded-lg transition-colors cursor-pointer flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Clause Section</span>
                  </button>
                </div>

                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {policyFormData.sections?.map((sec) => (
                    <div key={sec.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 relative group">
                      <div className="flex items-center space-x-2">
                        <input
                          type="text"
                          placeholder="Section Heading"
                          value={sec.heading}
                          onChange={(e) => handlePolicySectionChange(sec.id, 'heading', e.target.value)}
                          className="w-full p-2 bg-white border border-slate-200 rounded-xl font-bold text-xs text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemovePolicySection(sec.id)}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                          title="Remove Section"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Section body text / legal clause guidelines..."
                        value={sec.body}
                        onChange={(e) => handlePolicySectionChange(sec.id, 'body', e.target.value)}
                        className="w-full p-2 bg-white border border-slate-200 rounded-xl font-normal text-xs text-slate-700"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsPolicyModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md transition-all cursor-pointer"
                >
                  Save & Publish Policy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE POLICY CONFIRMATION MODAL */}
      {deletePolicyConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-lg text-slate-900">Delete Policy Page?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete <strong className="text-slate-800">"{deletePolicyConfirm.title}"</strong> ({deletePolicyConfirm.slug})?
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                onClick={() => setDeletePolicyConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeletePolicy(deletePolicyConfirm.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Yes, Delete Policy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PublicPagesCMS;
