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
  Maximize2
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { CloudinaryImageUploader } from '../../common/CloudinaryImageUploader.jsx';
import {
  getStoredBlogs,
  createOrUpdateBlogApi,
  deleteBlogApi,
  getStoredPolicies,
  savePolicyApi,
  getStoredFaqs,
  createOrUpdateFaqApi,
  deleteFaqApi,
  getStoredPagesConfig,
  saveStoredPagesConfig,
  fetchBlogsApi,
  fetchPoliciesApi,
  fetchFaqsApi
} from '../../../services/cmsService.js';

export function PublicPagesCMS({ onOpenPublicTab }) {
  const { role, platformBranding } = useAuth();
  const [activeCmsTab, setActiveCmsTab] = useState('blogs'); // 'blogs', 'policies', 'faqs', 'pages'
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

  // Load from backend on mount
  useEffect(() => {
    fetchBlogsApi().then(data => data && setBlogs(data));
    fetchPoliciesApi().then(data => data && setPolicies(data));
    fetchFaqsApi().then(data => data && setFaqs(data));

    const handleBlogsUpdate = (e) => setBlogs(e.detail);
    const handlePoliciesUpdate = (e) => setPolicies(e.detail);
    const handleFaqsUpdate = (e) => setFaqs(e.detail);
    const handlePagesUpdate = (e) => setPublicPages(e.detail);

    window.addEventListener('campaign_os_blogs_updated', handleBlogsUpdate);
    window.addEventListener('campaign_os_policies_updated', handlePoliciesUpdate);
    window.addEventListener('campaign_os_faqs_updated', handleFaqsUpdate);
    window.addEventListener('campaign_os_pages_config_updated', handlePagesUpdate);

    return () => {
      window.removeEventListener('campaign_os_blogs_updated', handleBlogsUpdate);
      window.removeEventListener('campaign_os_policies_updated', handlePoliciesUpdate);
      window.removeEventListener('campaign_os_faqs_updated', handleFaqsUpdate);
      window.removeEventListener('campaign_os_pages_config_updated', handlePagesUpdate);
    };
  }, []);

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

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
  const handleEditPolicy = (policy) => {
    setSelectedPolicy(policy);
    setPolicyFormData(JSON.parse(JSON.stringify(policy))); // deep copy
    setIsPolicyModalOpen(true);
  };

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    if (!policyFormData) return;
    const updated = await savePolicyApi(policyFormData);
    setPolicies(updated);
    setIsPolicyModalOpen(false);
    triggerToast('⚖️ Policy documentation updated live!');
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
        </div>

        {activeCmsTab === 'blogs' && (
          <button
            onClick={handleOpenNewBlog}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center space-x-1.5 shrink-0 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Blog Article</span>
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

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setPolicyPreviewModal(policy)}
                    className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center space-x-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-500" />
                    <span>Live Preview</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEditPolicy(policy)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Clauses & Text</span>
                  </button>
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
    </div>
  );
}

export default PublicPagesCMS;
