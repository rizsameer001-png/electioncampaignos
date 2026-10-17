import React, { useState, useEffect } from 'react';
import {
  Compass,
  Users,
  Award,
  Plus,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Save,
  X,
  Sparkles,
  Layers
} from 'lucide-react';
import { CloudinaryImageUploader } from '../../common/CloudinaryImageUploader.jsx';
import {
  fetchAboutSettingsApi,
  saveAboutSettingsApi,
  fetchAboutApi,
  createOrUpdateAboutApi,
  deleteAboutApi,
  fetchTeamApi,
  createOrUpdateTeamApi,
  deleteTeamApi,
  fetchSpecialistsApi,
  createOrUpdateSpecialistsApi,
  deleteSpecialistsApi
} from '../../../services/cmsService.js';

export function AboutPageBuilderCMS({ initialSubTab = 'sections' }) {
  const [subTab, setSubTab] = useState(initialSubTab); // 'settings', 'sections', 'team', 'specialists'
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const showToast = (msg, type = 'success') => {
    setToastMessage({ msg, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // --------------------------------------------------------------------------
  // 1. PAGE SETTINGS STATE
  // --------------------------------------------------------------------------
  const [settings, setSettings] = useState({
    title: 'About AI Election Campaign OS',
    subtitle: 'Empowering Democratic Leadership with Intelligence',
    introDescription: '',
    heroImageUrl: '',
    badge: 'About Us - VoteRise',
    slug: 'about',
    teamHeading: 'Our Team',
    teamSubtitle: 'Leadership & Ground Strategy Visionaries',
    specialistsHeading: 'Managers & Specialists',
    specialistsSubtitle: 'Dedicated professionals driving day-to-day excellence',
    bannerEnabled: true,
    bannerHeading: 'Next-Generation Election Command Center',
    bannerDescription: 'Empowering political leaders and campaign workers with state-of-the-art telemetry and AI strategy.',
    bannerImageUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
    bannerImageAlt: 'VoteRise Election Command Center Dashboard',
    bannerPosition: 'center'
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // --------------------------------------------------------------------------
  // 2. DYNAMIC CONTENT SECTIONS STATE
  // --------------------------------------------------------------------------
  const [sections, setSections] = useState([]);
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [deleteSectionConfirm, setDeleteSectionConfirm] = useState(null);
  const [sectionForm, setSectionForm] = useState({
    id: '',
    sectionKey: '',
    title: '',
    subtitle: '',
    content: '',
    imageUrl: '',
    badge: '',
    displayOrder: 1,
    status: 'active'
  });

  // --------------------------------------------------------------------------
  // 3. OUR TEAM STATE
  // --------------------------------------------------------------------------
  const [teamMembers, setTeamMembers] = useState([]);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [deleteTeamConfirm, setDeleteTeamConfirm] = useState(null);
  const [teamForm, setTeamForm] = useState({
    id: null,
    name: '',
    role: '',
    photoUrl: '',
    shortDescription: '',
    longDescription: '',
    displayOrder: 1,
    status: 'active'
  });

  // --------------------------------------------------------------------------
  // 4. MANAGERS & SPECIALISTS STATE
  // --------------------------------------------------------------------------
  const [specialists, setSpecialists] = useState([]);
  const [isSpecialistModalOpen, setIsSpecialistModalOpen] = useState(false);
  const [editingSpecialist, setEditingSpecialist] = useState(null);
  const [deleteSpecialistConfirm, setDeleteSpecialistConfirm] = useState(null);
  const [specialistForm, setSpecialistForm] = useState({
    id: null,
    name: '',
    role: '',
    photoUrl: '',
    description: '',
    displayOrder: 1,
    status: 'active'
  });

  // --------------------------------------------------------------------------
  // INITIAL DATA LOADING
  // --------------------------------------------------------------------------
  const loadAll = async () => {
    setLoading(true);
    try {
      const [settRes, secRes, teamRes, specRes] = await Promise.all([
        fetchAboutSettingsApi(),
        fetchAboutApi(),
        fetchTeamApi(),
        fetchSpecialistsApi()
      ]);

      if (settRes) {
        setSettings(prev => ({ ...prev, ...settRes }));
      }
      if (Array.isArray(secRes)) {
        // Exclude settings record from content sections list
        const cleanSecs = secRes.filter(s => s.sectionKey !== 'page_settings' && s.id !== 'about_page_settings');
        setSections(cleanSecs.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)));
      }
      if (Array.isArray(teamRes)) {
        setTeamMembers(teamRes.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)));
      }
      if (Array.isArray(specRes)) {
        setSpecialists(specRes.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)));
      }
    } catch (err) {
      console.error('Error loading about CMS data:', err);
      showToast('Failed to load some About CMS data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // --------------------------------------------------------------------------
  // HANDLERS: SETTINGS
  // --------------------------------------------------------------------------
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const cleanSlug = (settings.slug || 'about').trim().toLowerCase().replace(/^\/+|\/+$/g, '') || 'about';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
      showToast('Slug must only contain lowercase alphanumeric characters and hyphens (e.g. "about" or "our-team")', 'error');
      return;
    }
    const RESERVED = ['api', 'auth', 'login', 'signup', 'signin', 'admin', 'candidate', 'system', 'dashboard'];
    if (RESERVED.includes(cleanSlug)) {
      showToast(`Slug "${cleanSlug}" is reserved by system navigation.`, 'error');
      return;
    }
    setIsSavingSettings(true);
    try {
      const payload = { ...settings, slug: cleanSlug };
      const res = await saveAboutSettingsApi(payload);
      if (res) {
        setSettings(prev => ({ ...prev, ...res, slug: res.slug || cleanSlug }));
        showToast('About Page Header & Global Settings saved successfully!');
      } else {
        showToast('Failed to save settings to database', 'error');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // --------------------------------------------------------------------------
  // HANDLERS: DYNAMIC SECTIONS
  // --------------------------------------------------------------------------
  const handleOpenNewSection = () => {
    setEditingSection(null);
    const nextOrder = sections.length > 0 ? Math.max(...sections.map(s => s.displayOrder || 0)) + 1 : 1;
    setSectionForm({
      id: `sec-${Date.now()}`,
      sectionKey: `section_${nextOrder}`,
      title: '',
      subtitle: '',
      content: '',
      imageUrl: '',
      badge: '',
      displayOrder: nextOrder,
      status: 'active'
    });
    setIsSectionModalOpen(true);
  };

  const handleOpenEditSection = (sec) => {
    setEditingSection(sec);
    setSectionForm({
      id: sec.id,
      sectionKey: sec.sectionKey || `section_${sec.displayOrder || 1}`,
      title: sec.title || '',
      subtitle: sec.subtitle || '',
      content: sec.content || '',
      imageUrl: sec.imageUrl || '',
      badge: sec.badge || '',
      displayOrder: sec.displayOrder ?? 1,
      status: sec.status || 'active'
    });
    setIsSectionModalOpen(true);
  };

  const handleSaveSection = async (e) => {
    e.preventDefault();
    if (!sectionForm.title.trim()) {
      showToast('Section title is required', 'error');
      return;
    }
    try {
      await createOrUpdateAboutApi(sectionForm);
      showToast(editingSection ? 'Section updated' : 'Section created');
      setIsSectionModalOpen(false);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteSection = async (id) => {
    try {
      await deleteAboutApi(id);
      showToast('Section deleted');
      setDeleteSectionConfirm(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleSectionStatus = async (sec) => {
    const newStatus = sec.status === 'active' ? 'hidden' : 'active';
    try {
      await createOrUpdateAboutApi({ ...sec, status: newStatus });
      showToast(`Section ${newStatus === 'active' ? 'published' : 'hidden'}`);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMoveSection = async (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    const current = [...sections];
    const itemA = current[index];
    const itemB = current[targetIndex];

    const tempOrder = itemA.displayOrder ?? index + 1;
    itemA.displayOrder = itemB.displayOrder ?? targetIndex + 1;
    itemB.displayOrder = tempOrder;

    try {
      await Promise.all([
        createOrUpdateAboutApi(itemA),
        createOrUpdateAboutApi(itemB)
      ]);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // --------------------------------------------------------------------------
  // HANDLERS: OUR TEAM
  // --------------------------------------------------------------------------
  const handleOpenNewTeam = () => {
    setEditingTeam(null);
    const nextOrder = teamMembers.length > 0 ? Math.max(...teamMembers.map(t => t.displayOrder || 0)) + 1 : 1;
    setTeamForm({
      id: null,
      name: '',
      role: '',
      photoUrl: '',
      shortDescription: '',
      longDescription: '',
      displayOrder: nextOrder,
      status: 'active'
    });
    setIsTeamModalOpen(true);
  };

  const handleOpenEditTeam = (m) => {
    setEditingTeam(m);
    setTeamForm({
      id: m.id,
      name: m.name || '',
      role: m.role || '',
      photoUrl: m.photoUrl || m.profileImageUrl || '',
      shortDescription: m.shortDescription || '',
      longDescription: m.longDescription || '',
      displayOrder: m.displayOrder ?? 1,
      status: m.status || 'active'
    });
    setIsTeamModalOpen(true);
  };

  const handleSaveTeam = async (e) => {
    e.preventDefault();
    if (!teamForm.name.trim() || !teamForm.role.trim()) {
      showToast('Name and Role/Designation are required', 'error');
      return;
    }
    try {
      await createOrUpdateTeamApi(teamForm);
      showToast(editingTeam ? 'Team member updated' : 'Team member added');
      setIsTeamModalOpen(false);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteTeam = async (id) => {
    try {
      await deleteTeamApi(id);
      showToast('Team member deleted');
      setDeleteTeamConfirm(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleTeamStatus = async (m) => {
    const newStatus = m.status === 'active' ? 'hidden' : 'active';
    try {
      await createOrUpdateTeamApi({ ...m, status: newStatus });
      showToast(`Member ${newStatus === 'active' ? 'visible' : 'hidden'}`);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMoveTeam = async (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= teamMembers.length) return;
    const current = [...teamMembers];
    const itemA = current[index];
    const itemB = current[targetIndex];

    const tempOrder = itemA.displayOrder ?? index + 1;
    itemA.displayOrder = itemB.displayOrder ?? targetIndex + 1;
    itemB.displayOrder = tempOrder;

    try {
      await Promise.all([
        createOrUpdateTeamApi(itemA),
        createOrUpdateTeamApi(itemB)
      ]);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // --------------------------------------------------------------------------
  // HANDLERS: MANAGERS & SPECIALISTS
  // --------------------------------------------------------------------------
  const handleOpenNewSpecialist = () => {
    setEditingSpecialist(null);
    const nextOrder = specialists.length > 0 ? Math.max(...specialists.map(s => s.displayOrder || 0)) + 1 : 1;
    setSpecialistForm({
      id: null,
      name: '',
      role: '',
      photoUrl: '',
      description: '',
      displayOrder: nextOrder,
      status: 'active'
    });
    setIsSpecialistModalOpen(true);
  };

  const handleOpenEditSpecialist = (s) => {
    setEditingSpecialist(s);
    setSpecialistForm({
      id: s.id,
      name: s.name || '',
      role: s.role || '',
      photoUrl: s.photoUrl || s.profileImageUrl || '',
      description: s.description || '',
      displayOrder: s.displayOrder ?? 1,
      status: s.status || 'active'
    });
    setIsSpecialistModalOpen(true);
  };

  const handleSaveSpecialist = async (e) => {
    e.preventDefault();
    if (!specialistForm.name.trim() || !specialistForm.role.trim()) {
      showToast('Name and Role/Designation are required', 'error');
      return;
    }
    try {
      await createOrUpdateSpecialistsApi(specialistForm);
      showToast(editingSpecialist ? 'Specialist updated' : 'Specialist added');
      setIsSpecialistModalOpen(false);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteSpecialist = async (id) => {
    try {
      await deleteSpecialistsApi(id);
      showToast('Specialist deleted');
      setDeleteSpecialistConfirm(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleSpecialistStatus = async (s) => {
    const newStatus = s.status === 'active' ? 'hidden' : 'active';
    try {
      await createOrUpdateSpecialistsApi({ ...s, status: newStatus });
      showToast(`Specialist ${newStatus === 'active' ? 'visible' : 'hidden'}`);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMoveSpecialist = async (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= specialists.length) return;
    const current = [...specialists];
    const itemA = current[index];
    const itemB = current[targetIndex];

    const tempOrder = itemA.displayOrder ?? index + 1;
    itemA.displayOrder = itemB.displayOrder ?? targetIndex + 1;
    itemB.displayOrder = tempOrder;

    try {
      await Promise.all([
        createOrUpdateSpecialistsApi(itemA),
        createOrUpdateSpecialistsApi(itemB)
      ]);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl border text-sm font-bold flex items-center space-x-2 animate-in slide-in-from-bottom-4 ${
          toastMessage.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          {toastMessage.type === 'error' ? <AlertCircle className="w-4 h-4 text-rose-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
          <span>{toastMessage.msg}</span>
        </div>
      )}

      {/* Sub-navigation tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('settings')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer ${
            subTab === 'settings' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Page Header & Global Settings</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('sections')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer ${
            subTab === 'sections' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>Dynamic Content Sections ({sections.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('team')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer ${
            subTab === 'team' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Our Team ({teamMembers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('specialists')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer ${
            subTab === 'specialists' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Award className="w-4 h-4 text-emerald-500" />
          <span>Managers & Specialists ({specialists.length})</span>
        </button>
      </div>

      {loading && (
        <div className="py-12 text-center text-slate-400 font-medium">
          Loading About CMS data from database...
        </div>
      )}

      {/* ======================================================================== */}
      {/* 1. PAGE HEADER & GLOBAL SETTINGS                                         */}
      {/* ======================================================================== */}
      {!loading && subTab === 'settings' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>About Page Header & Global Settings</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Configure the top hero banner, titles, introductory descriptions, and section subtitles rendered on <code className="text-blue-600 font-bold">/about</code>.
            </p>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-6">
            {/* Public URL Slug Configuration */}
            <div className="p-4 bg-blue-50/70 rounded-2xl border border-blue-100 space-y-1.5">
              <label className="block text-xs font-bold text-slate-800">
                Public URL Slug / Route Path *
              </label>
              <div className="flex items-center">
                <span className="px-3.5 py-2 bg-slate-200/90 text-slate-600 rounded-l-xl text-xs font-mono font-bold border border-r-0 border-slate-300">
                  /
                </span>
                <input
                  type="text"
                  required
                  value={settings.slug || 'about'}
                  onChange={(e) => {
                    const clean = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
                    setSettings({ ...settings, slug: clean });
                  }}
                  placeholder="about"
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-r-xl text-xs font-mono font-bold text-blue-700 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>
              <p className="text-[11px] text-slate-600 font-medium">
                Current public route: <span className="font-mono font-bold text-blue-700">/{settings.slug || 'about'}</span>. Desktop nav, mobile menu, and footer links automatically resolve to this slug.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">About Us - VoteRise Label (16px)</label>
                <input
                  type="text"
                  value={settings.badge || ''}
                  onChange={(e) => setSettings({ ...settings, badge: e.target.value })}
                  placeholder="e.g. About Us - VoteRise"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Main Page Title</label>
                <input
                  type="text"
                  value={settings.title || ''}
                  onChange={(e) => setSettings({ ...settings, title: e.target.value })}
                  placeholder="e.g. About AI Election Campaign OS"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Main Subtitle</label>
              <input
                type="text"
                value={settings.subtitle || ''}
                onChange={(e) => setSettings({ ...settings, subtitle: e.target.value })}
                placeholder="e.g. Empowering Democratic Leadership with Intelligence"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Punch Line / Introductory Description</label>
              <textarea
                rows={4}
                value={settings.introDescription || ''}
                onChange={(e) => setSettings({ ...settings, introDescription: e.target.value })}
                placeholder="e.g. Empowering political leaders, candidates, and grassroots campaign cadres with cutting-edge data science and AI."
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden leading-relaxed"
              />
            </div>

            {/* Hero Image */}
            <div className="pt-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Hero Image (Cloudinary Upload / URL)</label>
              <CloudinaryImageUploader
                currentImageUrl={settings.heroImageUrl || ''}
                onImageUploaded={(url) => setSettings({ ...settings, heroImageUrl: url })}
                presetFolder="about"
              />
            </div>

            {/* ======================================================================== */}
            {/* DYNAMIC ABOUT PAGE HERO BANNER CONFIGURATION (1920x500 text-free banner) */}
            {/* ======================================================================== */}
            <div className="pt-6 border-t border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Dynamic Horizontal Banner (1920 × 500 px)</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Upload a clean, text-free image banner rendered at the top of the About page hero.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.bannerEnabled !== false}
                    onChange={(e) => setSettings({ ...settings, bannerEnabled: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  <span className="ml-2 text-xs font-bold text-slate-700">
                    {settings.bannerEnabled !== false ? 'Banner Enabled' : 'Banner Disabled'}
                  </span>
                </label>
              </div>

              {settings.bannerEnabled !== false && (
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Banner Image Positioning</label>
                      <select
                        value={settings.bannerPosition || 'center'}
                        onChange={(e) => setSettings({ ...settings, bannerPosition: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                      >
                        <option value="center">Center</option>
                        <option value="top">Top</option>
                        <option value="bottom">Bottom</option>
                        <option value="left">Left</option>
                        <option value="right">Right</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Banner Image Alt Text (Accessibility)</label>
                      <input
                        type="text"
                        value={settings.bannerImageAlt || ''}
                        onChange={(e) => setSettings({ ...settings, bannerImageAlt: e.target.value })}
                        placeholder="e.g. VoteRise Campaign Banner"
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Banner Image (Cloudinary Upload / URL — 1920 × 500 px)</label>
                    <CloudinaryImageUploader
                      currentImageUrl={settings.bannerImageUrl || ''}
                      onImageUploaded={(url) => setSettings({ ...settings, bannerImageUrl: url })}
                      presetFolder="about"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Sub-section headings configuration */}
            <div className="pt-6 border-t border-slate-100">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-4">
                Section Headings & Subtitles Customization
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  <span className="text-xs font-black text-slate-900 block">Our Team Section</span>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Section Heading</label>
                    <input
                      type="text"
                      value={settings.teamHeading || ''}
                      onChange={(e) => setSettings({ ...settings, teamHeading: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Section Subtitle</label>
                    <input
                      type="text"
                      value={settings.teamSubtitle || ''}
                      onChange={(e) => setSettings({ ...settings, teamSubtitle: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800"
                    />
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  <span className="text-xs font-black text-slate-900 block">Managers & Specialists Section</span>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Section Heading</label>
                    <input
                      type="text"
                      value={settings.specialistsHeading || ''}
                      onChange={(e) => setSettings({ ...settings, specialistsHeading: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Section Subtitle</label>
                    <input
                      type="text"
                      value={settings.specialistsSubtitle || ''}
                      onChange={(e) => setSettings({ ...settings, specialistsSubtitle: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                disabled={isSavingSettings}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isSavingSettings ? 'Saving to Database...' : 'Save Page Header Settings'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ======================================================================== */}
      {/* 2. DYNAMIC CONTENT SECTIONS BUILDER                                      */}
      {/* ======================================================================== */}
      {!loading && subTab === 'sections' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <Compass className="w-5 h-5 text-blue-600" />
                <span>Dynamic About Content Sections</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Add an arbitrary number of editorial sections (Mission, Vision, AI Tech, Methodology, Values, etc.) with custom images, order, and visibility.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenNewSection}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Section</span>
            </button>
          </div>

          {sections.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
              <Compass className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="font-bold text-slate-800 text-sm">No Content Sections Added Yet</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Click "Add New Section" to create your first dynamic content section for the About page.
              </p>
              <button
                type="button"
                onClick={handleOpenNewSection}
                className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer inline-flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Create Section</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                >
                  <div className="flex items-start space-x-4">
                    {/* Reorder Buttons */}
                    <div className="flex flex-col items-center space-y-1 pt-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveSection(idx, 'up')}
                        className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <span className="text-[10px] font-black text-slate-400 font-mono">#{sec.displayOrder ?? idx + 1}</span>
                      <button
                        type="button"
                        disabled={idx === sections.length - 1}
                        onClick={() => handleMoveSection(idx, 'down')}
                        className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Image Preview */}
                    <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {sec.imageUrl ? (
                        <img src={sec.imageUrl} alt={sec.title} className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-6 h-6 text-slate-300" />
                      )}
                    </div>

                    {/* Content Details */}
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        {sec.badge && (
                          <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-md text-[10px] font-black uppercase">
                            {sec.badge}
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                          sec.status === 'active' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {sec.status === 'active' ? 'Published' : 'Hidden'}
                        </span>
                      </div>
                      <h4 className="font-black text-slate-900 text-sm">{sec.title}</h4>
                      {sec.subtitle && <p className="text-xs text-slate-600 font-medium">{sec.subtitle}</p>}
                      <p className="text-xs text-slate-500 line-clamp-2 max-w-2xl">{sec.content}</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2 shrink-0 self-end md:self-center">
                    <button
                      type="button"
                      onClick={() => handleToggleSectionStatus(sec)}
                      className={`p-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1 ${
                        sec.status === 'active' ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                      title={sec.status === 'active' ? 'Hide Section' : 'Publish Section'}
                    >
                      {sec.status === 'active' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditSection(sec)}
                      className="px-3 py-2 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 text-xs font-bold rounded-xl transition-all flex items-center space-x-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteSectionConfirm(sec)}
                      className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition-all cursor-pointer"
                      title="Delete Section"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================================== */}
      {/* 3. OUR TEAM BUILDER                                                      */}
      {/* ======================================================================== */}
      {!loading && subTab === 'team' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <Users className="w-5 h-5 text-blue-600" />
                <span>Our Team Management</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Add, edit, reorder, and manage core team leadership profiles with Cloudinary photos, roles, and descriptions.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenNewTeam}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Team Member</span>
            </button>
          </div>

          {teamMembers.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="font-bold text-slate-800 text-sm">No Team Members Added Yet</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Add members to feature your campaign strategists and core team on the public About page.
              </p>
              <button
                type="button"
                onClick={handleOpenNewTeam}
                className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer inline-flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Member</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {teamMembers.map((m, idx) => (
                <div
                  key={m.id}
                  className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between hover:shadow-md transition-all p-5 space-y-4"
                >
                  <div className="flex items-start space-x-4">
                    {/* Member photo */}
                    <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {m.photoUrl ? (
                        <img src={m.photoUrl} alt={m.name} className="w-full h-full object-cover" />
                      ) : (
                        <Users className="w-8 h-8 text-slate-300" />
                      )}
                    </div>

                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black text-slate-400 font-mono">Order #{m.displayOrder ?? idx + 1}</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                          m.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {m.status === 'active' ? 'Published' : 'Hidden'}
                        </span>
                      </div>
                      <h4 className="font-black text-slate-900 text-sm truncate">{m.name}</h4>
                      <p className="text-xs text-blue-600 font-bold truncate">{m.role}</p>
                    </div>
                  </div>

                  {m.shortDescription && (
                    <p className="text-xs text-slate-600 line-clamp-2">{m.shortDescription}</p>
                  )}

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveTeam(idx, 'up')}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        title="Move Left/Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === teamMembers.length - 1}
                        onClick={() => handleMoveTeam(idx, 'down')}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        title="Move Right/Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleTeamStatus(m)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                        title={m.status === 'active' ? 'Hide' : 'Show'}
                      >
                        {m.status === 'active' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEditTeam(m)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 text-xs font-bold rounded-xl transition-all flex items-center space-x-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTeamConfirm(m)}
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition-all cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
      {/* 4. MANAGERS & SPECIALISTS BUILDER                                        */}
      {/* ======================================================================== */}
      {!loading && subTab === 'specialists' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <Award className="w-5 h-5 text-emerald-500" />
                <span>{settings.specialistsHeading || 'Managers & Specialists'} Management</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {settings.specialistsSubtitle || 'Dedicated professionals driving day-to-day excellence'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenNewSpecialist}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Specialist</span>
            </button>
          </div>

          {specialists.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
              <Award className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="font-bold text-slate-800 text-sm">No Specialists Added Yet</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Add campaign managers, data scientists, and ground specialists driving day-to-day excellence.
              </p>
              <button
                type="button"
                onClick={handleOpenNewSpecialist}
                className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer inline-flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Specialist</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {specialists.map((s, idx) => (
                <div
                  key={s.id}
                  className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between hover:shadow-md transition-all p-5 space-y-4"
                >
                  <div className="flex items-start space-x-4">
                    {/* Specialist photo */}
                    <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {s.photoUrl ? (
                        <img src={s.photoUrl} alt={s.name} className="w-full h-full object-cover" />
                      ) : (
                        <Award className="w-8 h-8 text-slate-300" />
                      )}
                    </div>

                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black text-slate-400 font-mono">Order #{s.displayOrder ?? idx + 1}</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                          s.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {s.status === 'active' ? 'Published' : 'Hidden'}
                        </span>
                      </div>
                      <h4 className="font-black text-slate-900 text-sm truncate">{s.name}</h4>
                      <p className="text-xs text-emerald-600 font-bold truncate">{s.role}</p>
                    </div>
                  </div>

                  {s.description && (
                    <p className="text-xs text-slate-600 line-clamp-2">{s.description}</p>
                  )}

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveSpecialist(idx, 'up')}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        title="Move Left/Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === specialists.length - 1}
                        onClick={() => handleMoveSpecialist(idx, 'down')}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        title="Move Right/Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleSpecialistStatus(s)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                        title={s.status === 'active' ? 'Hide' : 'Show'}
                      >
                        {s.status === 'active' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEditSpecialist(s)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 text-xs font-bold rounded-xl transition-all flex items-center space-x-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteSpecialistConfirm(s)}
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition-all cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
      {/* MODALS: ADD/EDIT DYNAMIC SECTION                                         */}
      {/* ======================================================================== */}
      {isSectionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {editingSection ? 'Edit About Content Section' : 'Add New Content Section'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure editorial headline, subtitle, narrative content, and section image.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSectionModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSection} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Section Badge / Tag</label>
                  <input
                    type="text"
                    value={sectionForm.badge}
                    onChange={(e) => setSectionForm({ ...sectionForm, badge: e.target.value })}
                    placeholder="e.g. Mission, Vision, Tech Stack"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Display Order</label>
                  <input
                    type="number"
                    value={sectionForm.displayOrder}
                    onChange={(e) => setSectionForm({ ...sectionForm, displayOrder: parseInt(e.target.value || 1, 10) })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Section Title *</label>
                <input
                  type="text"
                  required
                  value={sectionForm.title}
                  onChange={(e) => setSectionForm({ ...sectionForm, title: e.target.value })}
                  placeholder="e.g. Transforming Voter Engagement with Ground Intel"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subtitle / Highlight Line</label>
                <input
                  type="text"
                  value={sectionForm.subtitle}
                  onChange={(e) => setSectionForm({ ...sectionForm, subtitle: e.target.value })}
                  placeholder="e.g. Real-time booth telemetry and localized canvassing"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Narrative Content / Description</label>
                <textarea
                  rows={4}
                  value={sectionForm.content}
                  onChange={(e) => setSectionForm({ ...sectionForm, content: e.target.value })}
                  placeholder="Detailed narrative describing this strategic pillar or milestone..."
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Section Illustration / Photograph (Cloudinary)</label>
                <CloudinaryImageUploader
                  currentImageUrl={sectionForm.imageUrl}
                  onImageUploaded={(url) => setSectionForm({ ...sectionForm, imageUrl: url })}
                  presetFolder="about"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <label className="flex items-center space-x-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sectionForm.status === 'active'}
                    onChange={(e) => setSectionForm({ ...sectionForm, status: e.target.checked ? 'active' : 'hidden' })}
                    className="w-4 h-4 text-blue-600 rounded-md focus:ring-blue-500"
                  />
                  <span>Publish Live Immediately</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsSectionModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer"
                >
                  {editingSection ? 'Save Changes' : 'Create Section'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODALS: ADD/EDIT TEAM MEMBER                                             */}
      {/* ======================================================================== */}
      {isTeamModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {editingTeam ? 'Edit Team Member' : 'Add Team Member'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Core campaign leadership, strategists, and electoral architects.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTeamModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTeam} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={teamForm.name}
                    onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                    placeholder="e.g. Dr. Rajesh Sharma"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Role / Designation *</label>
                  <input
                    type="text"
                    required
                    value={teamForm.role}
                    onChange={(e) => setTeamForm({ ...teamForm, role: e.target.value })}
                    placeholder="e.g. Chief Campaign Strategist"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Display Order</label>
                <input
                  type="number"
                  value={teamForm.displayOrder}
                  onChange={(e) => setTeamForm({ ...teamForm, displayOrder: parseInt(e.target.value || 1, 10) })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Profile Photo (Cloudinary)</label>
                <CloudinaryImageUploader
                  currentImageUrl={teamForm.photoUrl}
                  onImageUploaded={(url) => setTeamForm({ ...teamForm, photoUrl: url })}
                  presetFolder="team"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Short Description (Cards view)</label>
                <input
                  type="text"
                  value={teamForm.shortDescription}
                  onChange={(e) => setTeamForm({ ...teamForm, shortDescription: e.target.value })}
                  placeholder="e.g. 15+ years in ground electoral canvassing and booth management"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Long Description (Detailed Bio)</label>
                <textarea
                  rows={3}
                  value={teamForm.longDescription}
                  onChange={(e) => setTeamForm({ ...teamForm, longDescription: e.target.value })}
                  placeholder="Comprehensive background, electoral track record, and achievements..."
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden leading-relaxed"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <label className="flex items-center space-x-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={teamForm.status === 'active'}
                    onChange={(e) => setTeamForm({ ...teamForm, status: e.target.checked ? 'active' : 'hidden' })}
                    className="w-4 h-4 text-blue-600 rounded-md focus:ring-blue-500"
                  />
                  <span>Visible on Public Website</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsTeamModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer"
                >
                  {editingTeam ? 'Save Member' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODALS: ADD/EDIT SPECIALIST                                              */}
      {/* ======================================================================== */}
      {isSpecialistModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {editingSpecialist ? 'Edit Specialist' : 'Add Manager / Specialist'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dedicated professionals driving day-to-day excellence.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSpecialistModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSpecialist} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={specialistForm.name}
                    onChange={(e) => setSpecialistForm({ ...specialistForm, name: e.target.value })}
                    placeholder="e.g. Priya Nair"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Role / Designation *</label>
                  <input
                    type="text"
                    required
                    value={specialistForm.role}
                    onChange={(e) => setSpecialistForm({ ...specialistForm, role: e.target.value })}
                    placeholder="e.g. Lead Electoral Data Analyst"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Display Order</label>
                <input
                  type="number"
                  value={specialistForm.displayOrder}
                  onChange={(e) => setSpecialistForm({ ...specialistForm, displayOrder: parseInt(e.target.value || 1, 10) })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Profile Photo (Cloudinary)</label>
                <CloudinaryImageUploader
                  currentImageUrl={specialistForm.photoUrl}
                  onImageUploaded={(url) => setSpecialistForm({ ...specialistForm, photoUrl: url })}
                  presetFolder="specialists"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description / Expertise</label>
                <textarea
                  rows={3}
                  value={specialistForm.description}
                  onChange={(e) => setSpecialistForm({ ...specialistForm, description: e.target.value })}
                  placeholder="Key areas of focus, booth optimization, telemetry operations, or voter outreach..."
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden leading-relaxed"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <label className="flex items-center space-x-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={specialistForm.status === 'active'}
                    onChange={(e) => setSpecialistForm({ ...specialistForm, status: e.target.checked ? 'active' : 'hidden' })}
                    className="w-4 h-4 text-blue-600 rounded-md focus:ring-blue-500"
                  />
                  <span>Visible on Public Website</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsSpecialistModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer"
                >
                  {editingSpecialist ? 'Save Specialist' : 'Add Specialist'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* DELETE CONFIRMATION MODALS                                               */}
      {/* ======================================================================== */}
      {deleteSectionConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-lg text-slate-900">Delete About Section?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete <strong className="text-slate-800">"{deleteSectionConfirm.title}"</strong>? This will remove it from the database.
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteSectionConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteSection(deleteSectionConfirm.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Yes, Delete Section
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTeamConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-lg text-slate-900">Delete Team Member?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete <strong className="text-slate-800">"{deleteTeamConfirm.name}"</strong>?
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTeamConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteTeam(deleteTeamConfirm.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Yes, Delete Member
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteSpecialistConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-lg text-slate-900">Delete Specialist?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete <strong className="text-slate-800">"{deleteSpecialistConfirm.name}"</strong>?
            </p>
            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteSpecialistConfirm(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteSpecialist(deleteSpecialistConfirm.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Yes, Delete Specialist
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
