import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { manualService } from '../../services/manualService.js';
import { SectionEditorModal } from './SectionEditorModal.jsx';
import {
  BookOpen,
  HelpCircle,
  Compass,
  CheckCircle2,
  XCircle,
  Shield,
  ShieldCheck,
  Users,
  CheckSquare,
  Sparkles,
  Layers,
  Search,
  ArrowRight,
  Printer,
  Copy,
  ExternalLink,
  X,
  ChevronDown,
  ChevronRight,
  Flame,
  Award,
  AlertTriangle,
  Lightbulb,
  FileText,
  UserCheck,
  Key,
  RotateCcw,
  Sliders,
  Eye,
  Maximize2,
  Minimize2,
  Plus,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  ZoomIn,
  ZoomOut,
  Info,
  RefreshCw,
  Globe,
  Share2
} from 'lucide-react';

const ROLE_PROFILES = [
  { id: 'all', label: 'All Roles', badge: 'All', badgeColor: 'slate', desc: 'Browse all operational campaign modules' },
  { id: 'candidate', label: 'Candidate', badge: 'Candidate', badgeColor: 'emerald', desc: 'Candidate Setup, Constituency Command & Delegation' },
  { id: 'campaign_manager', label: 'Campaign Manager', badge: 'Manager', badgeColor: 'blue', desc: 'War Room Field Execution & Volunteer Dispatch' },
  { id: 'volunteer', label: 'Volunteer', badge: 'Volunteer', badgeColor: 'amber', desc: 'Ground Canvassing, Polling Booths & Voter Slips' },
  { id: 'admin', label: 'Campaign Admin', badge: 'Admin', badgeColor: 'rose', desc: 'Campaign Settings, CRM, & Grievance Management' },
  { id: 'super_admin', label: 'Super Admin', badge: 'Super Admin', badgeColor: 'purple', desc: 'Master Platform Governance, Security & User Roles' },
  { id: 'party', label: 'Party', badge: 'Party HQ', badgeColor: 'indigo', desc: 'Statewide Ticket Nominations & Manifesto Compliance' },
  { id: 'survey_intel', label: 'Survey / Intelligence', badge: 'Survey / Intel', badgeColor: 'teal', desc: 'Field Opinion Polling, Swing Analysis & Civic Grievances' }
];

export const InteractiveUserManual = ({
  currentView = 'campaign-admin',
  onNavigateToModule,
  isDrawer = false,
  onClose
}) => {
  const { role: actualRole, currentUser, hasPermission, openAuthModal } = useAuth();
  const isSuperAdmin = actualRole === 'super_admin';

  // Authentication & Access Matrix Permission
  const isAuthenticated = Boolean(currentUser && actualRole !== 'public');
  const isPermittedByMatrix = Boolean(
    isAuthenticated && (isSuperAdmin || (hasPermission && hasPermission('user_manual')))
  );

  // Normalize initial view role
  const mapInitialRole = (r) => {
    if (!r) return 'candidate';
    const lower = r.toLowerCase();
    if (lower.includes('super')) return 'super_admin';
    if (lower.includes('manager')) return 'campaign_manager';
    if (lower.includes('volunteer')) return 'volunteer';
    if (lower.includes('candidate')) return 'candidate';
    if (lower.includes('party')) return 'party';
    if (lower.includes('survey') || lower.includes('intel')) return 'survey_intel';
    return 'candidate';
  };

  // State Management
  const [sections, setSections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRole, setSelectedRole] = useState(() => mapInitialRole(actualRole));
  const [selectedSectionId, setSelectedSectionId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [completedSteps, setCompletedSteps] = useState(() => {
    try {
      const saved = localStorage.getItem('user_manual_completed_steps');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // UI Adjustment State
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [readingSize, setReadingSize] = useState('standard'); // 'compact', 'standard', 'spacious'
  const [copiedNotification, setCopiedNotification] = useState(false);
  const [isPdfExporting, setIsPdfExporting] = useState(false);
  const [pdfExportError, setPdfExportError] = useState(null);

  // Super Admin CMS Modal State
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [sectionToEdit, setSectionToEdit] = useState(null);
  const [cmsActionLoading, setCmsActionLoading] = useState(false);
  const [cmsMessage, setCmsMessage] = useState(null);

  // Load sections from database via API
  const loadSections = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await manualService.getSections({
        role: selectedRole === 'all' ? '' : selectedRole,
        includeDrafts: isSuperAdmin
      });
      const list = data.sections || [];
      setSections(list);

      // Auto-select first matching section if none selected or if previous is no longer in list
      if (list.length > 0) {
        setSelectedSectionId(prev => {
          if (prev && list.some(s => s.id === prev || s.slug === prev)) {
            return prev;
          }
          return list[0].id;
        });
      } else {
        setSelectedSectionId(null);
      }
    } catch (err) {
      console.error('[InteractiveUserManual] Error loading sections:', err);
      setError(err.message || 'Failed to load user manual sections');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated || !isPermittedByMatrix) return;
    loadSections();
  }, [selectedRole, isSuperAdmin, isAuthenticated, isPermittedByMatrix]);

  // Persist completed steps
  const handleToggleStep = (sectionId, stepNumber) => {
    const key = `${sectionId}-${stepNumber}`;
    setCompletedSteps(prev => {
      const updated = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('user_manual_completed_steps', JSON.stringify(updated));
      } catch (e) {
        // ignore storage error
      }
      return updated;
    });
  };

  // Copy checklist to clipboard
  const handleCopyChecklist = (section) => {
    if (!section || !section.steps) return;
    const stepsText = section.steps.map((w, idx) => {
      const isDone = completedSteps[`${section.id}-${w.stepNumber || idx + 1}`];
      let str = `[${isDone ? 'X' : ' '}] Step ${w.stepNumber || idx + 1}: ${w.title}\n   Action: ${w.action || ''}\n   Detail: ${w.detail || ''}`;
      if (w.subSteps && w.subSteps.length > 0) {
        str += '\n   Sub-tasks:\n' + w.subSteps.map(s => `     - ${s}`).join('\n');
      }
      return str;
    }).join('\n\n');

    const textToCopy = `📋 ${section.title}\nCategory: ${section.category}\nTarget Roles: ${(section.roles || []).join(', ')}\n\n${stepsText}\n\nGenerated via AI Election Campaign OS`;

    navigator.clipboard?.writeText(textToCopy);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2500);
  };

  // PDF Export Handlers
  const handleExportSinglePdf = async (section) => {
    if (!section || !section.id) return;
    setIsPdfExporting(true);
    setPdfExportError(null);
    try {
      await manualService.downloadSectionPdf(section.id, section.title);
    } catch (err) {
      console.error('[InteractiveUserManual] Single PDF Export Error:', err);
      setPdfExportError(err.message || 'Failed to export PDF');
      setTimeout(() => setPdfExportError(null), 4000);
    } finally {
      setIsPdfExporting(false);
    }
  };

  const handleExportAllPdf = async () => {
    setIsPdfExporting(true);
    setPdfExportError(null);
    try {
      await manualService.downloadAllSectionsPdf(selectedRole);
    } catch (err) {
      console.error('[InteractiveUserManual] All PDFs Export Error:', err);
      setPdfExportError(err.message || 'Failed to export combined PDF');
      setTimeout(() => setPdfExportError(null), 4000);
    } finally {
      setIsPdfExporting(false);
    }
  };

  // Full Screen Toggle Handler
  const handleToggleFullScreen = () => {
    setIsFullScreen(prev => !prev);
  };

  // ESC key to exit full screen
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isFullScreen) {
        setIsFullScreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullScreen]);

  // Categories list derived from current sections
  const availableCategories = useMemo(() => {
    const set = new Set();
    sections.forEach(s => {
      if (s.category) set.add(s.category);
    });
    return Array.from(set);
  }, [sections]);

  // Filter sections by search and category
  const filteredSections = useMemo(() => {
    return sections.filter(s => {
      const matchesCat = selectedCategory === 'all' || s.category === selectedCategory;
      if (!matchesCat) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const inTitle = (s.title || '').toLowerCase().includes(q);
      const inDesc = (s.short_description || '').toLowerCase().includes(q);
      const inCat = (s.category || '').toLowerCase().includes(q);
      const inSteps = Array.isArray(s.steps) && s.steps.some(st =>
        (st.title || '').toLowerCase().includes(q) ||
        (st.action || '').toLowerCase().includes(q) ||
        (st.detail || '').toLowerCase().includes(q) ||
        (Array.isArray(st.subSteps) && st.subSteps.some(sub => sub.toLowerCase().includes(q)))
      );
      const inTips = Array.isArray(s.tips) && s.tips.some(t => t.toLowerCase().includes(q));

      return inTitle || inDesc || inCat || inSteps || inTips;
    });
  }, [sections, selectedCategory, searchQuery]);

  // Active section
  const activeSection = useMemo(() => {
    if (!selectedSectionId && filteredSections.length > 0) return filteredSections[0];
    return sections.find(s => s.id === selectedSectionId || s.slug === selectedSectionId) || filteredSections[0] || null;
  }, [sections, filteredSections, selectedSectionId]);

  // Progress metrics for active section
  const activeSectionProgress = useMemo(() => {
    if (!activeSection || !Array.isArray(activeSection.steps) || activeSection.steps.length === 0) {
      return { completed: 0, total: 0, percent: 0 };
    }
    const total = activeSection.steps.length;
    let completed = 0;
    activeSection.steps.forEach((s, idx) => {
      if (completedSteps[`${activeSection.id}-${s.stepNumber || idx + 1}`]) {
        completed++;
      }
    });
    return {
      completed,
      total,
      percent: Math.round((completed / total) * 100)
    };
  }, [activeSection, completedSteps]);

  // Super Admin CMS Actions
  const handleSaveSection = async (sectionData) => {
    setCmsActionLoading(true);
    try {
      if (sectionData.id && sections.some(s => s.id === sectionData.id)) {
        await manualService.updateSection(sectionData.id, sectionData);
        setCmsMessage('Section updated successfully.');
      } else {
        const created = await manualService.createSection(sectionData);
        if (created.section?.id) {
          setSelectedSectionId(created.section.id);
        }
        setCmsMessage('New operational guide created successfully.');
      }
      await loadSections();
      setTimeout(() => setCmsMessage(null), 3000);
    } catch (err) {
      throw err;
    } finally {
      setCmsActionLoading(false);
    }
  };

  const handleDeleteSection = async (section) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${section.title}" from the PostgreSQL database?`)) {
      return;
    }
    setCmsActionLoading(true);
    try {
      await manualService.deleteSection(section.id);
      setCmsMessage(`Section "${section.title}" deleted.`);
      await loadSections();
      setTimeout(() => setCmsMessage(null), 3000);
    } catch (err) {
      alert('Failed to delete section: ' + err.message);
    } finally {
      setCmsActionLoading(false);
    }
  };

  const handleTogglePublish = async (section) => {
    setCmsActionLoading(true);
    try {
      await manualService.togglePublish(section.id);
      await loadSections();
    } catch (err) {
      alert('Failed to toggle status: ' + err.message);
    } finally {
      setCmsActionLoading(false);
    }
  };

  const handleMoveOrder = async (section, direction) => {
    const currentIndex = sections.findIndex(s => s.id === section.id);
    if (currentIndex < 0) return;
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= sections.length) return;

    const targetSection = sections[targetIndex];
    const items = [
      { id: section.id, order_index: targetSection.order_index || targetIndex * 10 },
      { id: targetSection.id, order_index: section.order_index || currentIndex * 10 }
    ];

    setCmsActionLoading(true);
    try {
      await manualService.reorderSections(items);
      await loadSections();
    } catch (err) {
      alert('Failed to reorder: ' + err.message);
    } finally {
      setCmsActionLoading(false);
    }
  };

  const handleResetDefaults = async () => {
    if (!window.confirm('Reset and synchronize all canonical operational workflow manuals to default in PostgreSQL?')) {
      return;
    }
    setCmsActionLoading(true);
    try {
      await manualService.resetDefaults();
      setCmsMessage('Canonical manuals restored successfully.');
      await loadSections();
      setTimeout(() => setCmsMessage(null), 3000);
    } catch (err) {
      alert('Failed to reset: ' + err.message);
    } finally {
      setCmsActionLoading(false);
    }
  };

  // Typography size styles based on user preference
  const sizeClasses = {
    compact: {
      body: 'text-xs',
      stepTitle: 'text-sm font-bold',
      actionTitle: 'text-xs font-semibold',
      padding: 'p-3',
      gap: 'space-y-3'
    },
    standard: {
      body: 'text-sm',
      stepTitle: 'text-base font-bold',
      actionTitle: 'text-sm font-semibold',
      padding: 'p-4 sm:p-5',
      gap: 'space-y-4'
    },
    spacious: {
      body: 'text-base',
      stepTitle: 'text-lg font-bold',
      actionTitle: 'text-base font-semibold',
      padding: 'p-6',
      gap: 'space-y-6'
    }
  }[readingSize];

  // Screen 1: Not Logged In
  if (!isAuthenticated) {
    return (
      <div className="min-h-[450px] flex items-center justify-center p-6 bg-slate-50 rounded-3xl border border-slate-200">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-8 max-w-md w-full text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-2xs">
            <Key className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900">Authentication Required</h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              The operational user manual and role SOP guides are restricted to authorized campaign personnel. Please sign in to view this documentation.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={() => openAuthModal && openAuthModal('login')}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              Sign In to Campaign OS
            </button>
          </div>
          {isDrawer && onClose && (
            <button
              onClick={onClose}
              className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer pt-1 block mx-auto"
            >
              Dismiss
            </button>
          )}
        </div>
      </div>
    );
  }

  // Screen 2: Logged In, but Super Admin has not granted User Manual permission in Access Control Matrix
  if (!isPermittedByMatrix) {
    return (
      <div className="min-h-[450px] flex items-center justify-center p-6 bg-slate-50 rounded-3xl border border-slate-200">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-8 max-w-md w-full text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shadow-2xs">
            <Shield className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900">Access Restricted by Super Admin</h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Your account role (<span className="font-bold text-slate-700 capitalize">{actualRole?.replace('_', ' ')}</span>) has not been granted User Manual access in the platform <strong>Access Control Matrix</strong>.
            </p>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500 text-left">
            <div className="font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-blue-600" /> Super Admin Access Matrix Policy
            </div>
            A Super Administrator must enable <strong>User Manual & Guides</strong> for the <strong>{actualRole?.replace('_', ' ')}</strong> role in <em>Admin &gt; Access Control Matrix</em>.
          </div>
          {isDrawer && onClose && (
            <button
              onClick={onClose}
              className="w-full py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white transition-all duration-200 overflow-hidden flex flex-col ${
        isFullScreen
          ? 'fixed inset-0 z-50 rounded-none w-screen h-screen'
          : isDrawer
          ? 'h-full rounded-3xl border border-slate-200/90 shadow-2xl'
          : 'min-h-[700px] my-4 rounded-3xl border border-slate-200/90 shadow-xl'
      }`}
    >
      {/* 1. Master Top Header Bar */}
      <div className="bg-slate-900 text-white p-4 sm:p-5 relative overflow-hidden border-b border-slate-800 shrink-0">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-44 h-44 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 -mb-8 w-40 h-40 bg-purple-600/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-blue-600/30 border border-blue-400/40 rounded-2xl text-blue-400 shadow-xs">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  Operational User Manual
                </h2>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-md border border-emerald-400/30">
                  Neon PostgreSQL Managed
                </span>
                {isSuperAdmin && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-purple-500/20 text-purple-300 rounded-md border border-purple-400/30">
                    CMS Enabled
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Role-specific step-by-step guidance, statutory procedures, and interactive checklists
              </p>
            </div>
          </div>

          {/* Window & View Controls */}
          <div className="flex items-center flex-wrap gap-2">
            {/* Reading Density / Zoom Selector */}
            <div className="flex items-center bg-slate-800/80 border border-slate-700 rounded-xl p-1 text-xs">
              <span className="text-[10px] text-slate-400 font-bold px-2 uppercase tracking-wider">Size</span>
              <button
                type="button"
                onClick={() => setReadingSize('compact')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all ${
                  readingSize === 'compact' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                }`}
                title="Compact view for dense data"
              >
                Compact
              </button>
              <button
                type="button"
                onClick={() => setReadingSize('standard')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all ${
                  readingSize === 'standard' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                }`}
                title="Standard comfortable view"
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => setReadingSize('spacious')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all ${
                  readingSize === 'spacious' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                }`}
                title="Spacious large font view"
              >
                Spacious
              </button>
            </div>

            {/* Export All Manuals PDF */}
            <button
              type="button"
              onClick={handleExportAllPdf}
              disabled={isPdfExporting || sections.length === 0}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center space-x-1.5 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
              title="Export all accessible manuals as one PDF"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{isPdfExporting ? 'Exporting...' : 'Export All PDF'}</span>
            </button>

            {/* Print Manual */}
            <button
              type="button"
              onClick={() => window.print()}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 transition-colors shadow-xs"
              title="Print active guide"
            >
              <Printer className="w-4 h-4" />
            </button>

            {/* Fullscreen Toggle Button */}
            <button
              type="button"
              onClick={handleToggleFullScreen}
              className={`p-2 rounded-xl border transition-colors shadow-xs flex items-center space-x-1 text-xs font-semibold ${
                isFullScreen
                  ? 'bg-blue-600 text-white border-blue-500'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700'
              }`}
              title={isFullScreen ? 'Exit Full Screen (ESC)' : 'Make Full Screen'}
            >
              {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              <span className="hidden sm:inline">{isFullScreen ? 'Minimize' : 'Full Screen'}</span>
            </button>

            {/* Close Drawer Button if passed */}
            {isDrawer && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Super Admin CMS Action Bar */}
        {isSuperAdmin && (
          <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-2 text-xs text-purple-300">
              <ShieldCheck className="w-4 h-4 text-purple-400" />
              <span className="font-semibold">Super Admin CMS Controls:</span>
              <span className="text-slate-400">Manage PostgreSQL documentation records live</span>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleResetDefaults}
                disabled={cmsActionLoading}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-colors disabled:opacity-50"
                title="Re-seed canonical manuals"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSectionToEdit(null);
                  setIsEditorOpen(true);
                }}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center space-x-1.5 shadow-sm transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Section</span>
              </button>
            </div>
          </div>
        )}

        {cmsMessage && (
          <div className="mt-2.5 p-2 bg-emerald-500/20 border border-emerald-400/40 rounded-xl text-xs text-emerald-300 font-semibold flex items-center space-x-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{cmsMessage}</span>
          </div>
        )}
      </div>

      {/* 2. Prominent Search & Role Perspective Toolbar */}
      <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200/80 space-y-4 shrink-0">
        {/* Prominent Search Bar */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search user manual by action, title, keyword (e.g. 'onboarding', 'campaign manager', 'voter slips', 'eci', 'tasks')..."
              className="w-full pl-10 pr-10 py-2.5 bg-white rounded-2xl border border-slate-300 text-sm font-medium text-slate-800 placeholder-slate-400 shadow-xs focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category Dropdown */}
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap hidden sm:inline">
              Category:
            </span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2.5 bg-white border border-slate-300 rounded-2xl text-xs font-semibold text-slate-700 shadow-xs focus:outline-hidden focus:ring-2 focus:ring-blue-500 w-full sm:w-auto"
            >
              <option value="all">All Categories ({sections.length})</option>
              {availableCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Role Perspective Selector Tabs */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center space-x-1.5">
              <Compass className="w-3.5 h-3.5 text-blue-600" />
              <span>Role-Based Guidance Filter:</span>
            </span>
            <span className="text-xs text-slate-500">
              Active Login: <span className="font-bold text-slate-800 capitalize">{actualRole || 'Guest'}</span>
            </span>
          </div>

          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
            {ROLE_PROFILES.map(roleItem => {
              const isSelected = selectedRole === roleItem.id;
              return (
                <button
                  key={roleItem.id}
                  type="button"
                  onClick={() => setSelectedRole(roleItem.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 shrink-0 ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-sm ring-2 ring-blue-600/30'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{roleItem.label}</span>
                  {roleItem.id === actualRole && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-white" title="Your current role" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Main Split-Screen Workspace (TOC Sidebar + Active Guide Details) */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-50/50">
        {/* Left TOC Navigation Column */}
        <div className="w-full md:w-80 lg:w-96 border-r border-slate-200 bg-white flex flex-col shrink-0 overflow-hidden">
          <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Manual Sections ({filteredSections.length})
            </span>
            <button
              type="button"
              onClick={loadSections}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-colors"
              title="Refresh sections from database"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {isLoading ? (
              <div className="p-8 text-center space-y-2 text-slate-400">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600" />
                <p className="text-xs font-medium">Fetching PostgreSQL documentation...</p>
              </div>
            ) : filteredSections.length === 0 ? (
              <div className="p-6 text-center space-y-2 text-slate-400">
                <HelpCircle className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs font-bold text-slate-700">No manual sections found</p>
                <p className="text-[11px] text-slate-500">
                  {searchQuery ? `No results for "${searchQuery}"` : 'No sections assigned to this role filter.'}
                </p>
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setSectionToEdit(null);
                      setIsEditorOpen(true);
                    }}
                    className="mt-2 px-3 py-1 bg-blue-600 text-white rounded-lg text-xs font-semibold"
                  >
                    + Add First Section
                  </button>
                )}
              </div>
            ) : (
              filteredSections.map((section, idx) => {
                const isSelected = activeSection?.id === section.id;
                const stepCount = Array.isArray(section.steps) ? section.steps.length : 0;
                let completedCount = 0;
                (section.steps || []).forEach((st, sIdx) => {
                  if (completedSteps[`${section.id}-${st.stepNumber || sIdx + 1}`]) {
                    completedCount++;
                  }
                });
                const isDone = stepCount > 0 && completedCount === stepCount;

                return (
                  <div
                    key={section.id}
                    className={`rounded-2xl border transition-all text-left p-3 relative group ${
                      isSelected
                        ? 'bg-blue-50/80 border-blue-400/80 shadow-xs'
                        : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedSectionId(section.id)}
                      className="w-full text-left"
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 truncate max-w-[170px]">
                          {section.category}
                        </span>
                        {!section.is_published && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded-md">
                            Draft
                          </span>
                        )}
                        {isDone && (
                          <span className="flex items-center text-[10px] font-bold text-emerald-600">
                            <CheckCircle2 className="w-3 h-3 mr-0.5" />
                            Done
                          </span>
                        )}
                      </div>

                      <h4 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                        {section.title}
                      </h4>

                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                        {section.short_description}
                      </p>

                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500">
                        <span>{stepCount} Operational Steps</span>
                        <span className="font-semibold text-slate-700">
                          {completedCount}/{stepCount} Checked
                        </span>
                      </div>
                    </button>

                    {/* Super Admin Quick Reorder & Edit Controls */}
                    {isSuperAdmin && (
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs opacity-80 group-hover:opacity-100">
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveOrder(section, 'up');
                            }}
                            className="p-1 hover:bg-slate-200 rounded text-slate-600"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveOrder(section, 'down');
                            }}
                            className="p-1 hover:bg-slate-200 rounded text-slate-600"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTogglePublish(section);
                            }}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              section.is_published
                                ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                                : 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                            }`}
                          >
                            {section.is_published ? 'Published' : 'Draft'}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSectionToEdit(section);
                              setIsEditorOpen(true);
                            }}
                            className="p-1 hover:bg-blue-100 text-blue-600 rounded"
                            title="Edit Section"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteSection(section);
                            }}
                            className="p-1 hover:bg-rose-100 text-rose-600 rounded"
                            title="Delete Section"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Content Area: Active Operational Guide */}
        <div className="flex-1 flex flex-col overflow-y-auto p-4 sm:p-6 bg-slate-50/40">
          {!activeSection ? (
            <div className="m-auto text-center p-12 max-w-md space-y-3 text-slate-400">
              <BookOpen className="w-12 h-12 mx-auto text-slate-300" />
              <h3 className="text-lg font-bold text-slate-700">Select a User Manual Section</h3>
              <p className="text-xs text-slate-500">
                Choose an operational workflow from the left sidebar to inspect step-by-step instructions.
              </p>
            </div>
          ) : (
            <div className={`space-y-6 max-w-5xl mx-auto w-full ${sizeClasses.body}`}>
              {/* Section Header Card */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
                {activeSection.image_url && (
                  <div className="w-full h-44 sm:h-56 rounded-2xl overflow-hidden mb-2 relative">
                    <img
                      src={activeSection.image_url}
                      alt={activeSection.title}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-4 text-white">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-blue-600 rounded-md">
                        {activeSection.category}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                        {activeSection.category}
                      </span>
                      {(activeSection.roles || []).map(r => (
                        <span key={r} className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md capitalize">
                          {r.replace('_', ' ')}
                        </span>
                      ))}
                      {!activeSection.is_published && (
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md">
                          Unpublished Draft
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                      {activeSection.title}
                    </h2>
                  </div>

                  {/* Actions: Export PDF, Copy checklist, Super Admin Edit */}
                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleExportSinglePdf(activeSection)}
                      disabled={isPdfExporting}
                      className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center space-x-1.5 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
                      title="Export this manual section as a PDF"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{isPdfExporting ? 'Exporting...' : 'Export PDF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyChecklist(activeSection)}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center space-x-1.5 transition-colors"
                      title="Copy operational checklist to clipboard"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedNotification ? 'Copied!' : 'Copy Checklist'}</span>
                    </button>

                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setSectionToEdit(activeSection);
                          setIsEditorOpen(true);
                        }}
                        className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold rounded-xl flex items-center space-x-1.5 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Section</span>
                      </button>
                    )}
                  </div>
                </div>

                {activeSection.short_description && (
                  <p className="text-slate-600 leading-relaxed font-medium">
                    {activeSection.short_description}
                  </p>
                )}

                {/* Progress Bar */}
                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 flex items-center space-x-1.5">
                      <CheckSquare className="w-4 h-4 text-emerald-600" />
                      <span>Operational Step Completion:</span>
                    </span>
                    <span className="font-bold text-emerald-700">
                      {activeSectionProgress.completed} of {activeSectionProgress.total} Steps Done ({activeSectionProgress.percent}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${activeSectionProgress.percent}%` }}
                    />
                  </div>
                </div>

                {/* Related Modules Quick Launch */}
                {Array.isArray(activeSection.related_modules) && activeSection.related_modules.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 flex items-center flex-wrap gap-2 text-xs">
                    <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                      Quick Jump to Module:
                    </span>
                    {activeSection.related_modules.map((mod, idx) => {
                      const modId = typeof mod === 'string' ? mod : mod.id;
                      const modLabel = typeof mod === 'string' ? mod : mod.label;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            if (onNavigateToModule) onNavigateToModule(modId);
                          }}
                          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold flex items-center space-x-1 transition-colors"
                        >
                          <span>{modLabel}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Step-by-Step Instructions List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center space-x-2">
                    <span className="w-2.5 h-6 bg-blue-600 rounded-full inline-block" />
                    <span>Step-by-Step Operational Instructions</span>
                  </h3>
                  <span className="text-xs text-slate-500 font-medium">
                    Click step checkboxes as you complete each phase
                  </span>
                </div>

                {(!activeSection.steps || activeSection.steps.length === 0) ? (
                  <div className="p-6 bg-white rounded-2xl border border-slate-200 text-center text-slate-400">
                    No steps added to this section yet.
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {activeSection.steps.map((step, idx) => {
                      const stepNum = step.stepNumber || idx + 1;
                      const isCompleted = Boolean(completedSteps[`${activeSection.id}-${stepNum}`]);

                      return (
                        <div
                          key={idx}
                          className={`bg-white rounded-2xl border transition-all ${sizeClasses.padding} ${
                            isCompleted
                              ? 'border-emerald-300 bg-emerald-50/20 shadow-xs'
                              : 'border-slate-200/90 hover:border-slate-300 shadow-xs'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start space-x-3">
                              {/* Step Checkbox Toggle */}
                              <button
                                type="button"
                                onClick={() => handleToggleStep(activeSection.id, stepNum)}
                                className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition-all ${
                                  isCompleted
                                    ? 'bg-emerald-600 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-700 hover:bg-blue-100 hover:text-blue-700 border border-slate-200'
                                }`}
                                title={isCompleted ? 'Mark as incomplete' : 'Mark as completed'}
                              >
                                {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : stepNum}
                              </button>

                              <div className="space-y-1">
                                <h4
                                  className={`${sizeClasses.stepTitle} ${
                                    isCompleted ? 'text-emerald-950 line-through decoration-emerald-500' : 'text-slate-900'
                                  }`}
                                >
                                  {step.title}
                                </h4>

                                {step.action && (
                                  <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-blue-50 text-blue-800 rounded-lg text-xs font-semibold border border-blue-200/60">
                                    <span className="uppercase text-[9px] tracking-wider text-blue-600 font-bold">Action:</span>
                                    <span>{step.action}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {step.detail && (
                            <p className="mt-2 text-slate-600 leading-relaxed font-normal pl-10">
                              {step.detail}
                            </p>
                          )}

                          {/* Sub-steps */}
                          {Array.isArray(step.subSteps) && step.subSteps.length > 0 && (
                            <div className="mt-3 pl-10 space-y-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Execution Checklist:
                              </span>
                              <div className="space-y-1">
                                {step.subSteps.map((sub, sIdx) => (
                                  <div
                                    key={sIdx}
                                    className="flex items-start space-x-2 text-xs text-slate-700 bg-slate-50 p-2 rounded-xl border border-slate-100"
                                  >
                                    <span className="text-blue-500 font-bold mt-0.5">•</span>
                                    <span>{sub}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Step-specific tips */}
                          {Array.isArray(step.tips) && step.tips.length > 0 && (
                            <div className="mt-2.5 pl-10">
                              {step.tips.map((t, tIdx) => (
                                <div key={tIdx} className="text-xs text-amber-800 bg-amber-50 p-2 rounded-xl border border-amber-200/80 flex items-center space-x-1.5">
                                  <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  <span>{t}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Callouts: Pro Tips, Important Notes & Warnings */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                {/* Pro Tips */}
                {Array.isArray(activeSection.tips) && activeSection.tips.length > 0 && (
                  <div className="p-4 bg-amber-50/80 border border-amber-200/90 rounded-3xl space-y-2">
                    <div className="flex items-center space-x-2 text-amber-900 font-bold text-xs">
                      <Lightbulb className="w-4 h-4 text-amber-600" />
                      <span>Field Pro Tips</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-amber-900/90 leading-relaxed list-disc list-inside">
                      {activeSection.tips.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Important Notes */}
                {Array.isArray(activeSection.important_notes) && activeSection.important_notes.length > 0 && (
                  <div className="p-4 bg-blue-50/80 border border-blue-200/90 rounded-3xl space-y-2">
                    <div className="flex items-center space-x-2 text-blue-900 font-bold text-xs">
                      <Info className="w-4 h-4 text-blue-600" />
                      <span>Important Compliance Notes</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-blue-900/90 leading-relaxed list-disc list-inside">
                      {activeSection.important_notes.map((note, i) => (
                        <li key={i}>{note}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Warnings */}
                {Array.isArray(activeSection.warnings) && activeSection.warnings.length > 0 && (
                  <div className="p-4 bg-rose-50/80 border border-rose-200/90 rounded-3xl space-y-2">
                    <div className="flex items-center space-x-2 text-rose-900 font-bold text-xs">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>Statutory Warnings</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-rose-900/90 leading-relaxed list-disc list-inside">
                      {activeSection.warnings.map((warn, i) => (
                        <li key={i}>{warn}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. Super Admin Section Editor Modal */}
      {isEditorOpen && (
        <SectionEditorModal
          isOpen={isEditorOpen}
          onClose={() => {
            setIsEditorOpen(false);
            setSectionToEdit(null);
          }}
          sectionToEdit={sectionToEdit}
          onSave={handleSaveSection}
        />
      )}
    </div>
  );
};

export default InteractiveUserManual;
