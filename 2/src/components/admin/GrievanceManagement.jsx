import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
  Eye,
  Download,
  Plus,
  RefreshCw,
  MoreVertical,
  Calendar,
  User,
  Shield,
  Send,
  X,
  FileText,
  Copy,
  Check,
  Building,
  Sparkles,
  Phone,
  Mail,
  MapPin,
  Flame,
  ArrowUpDown,
  Share2,
  Lock,
  Unlock,
  Layers,
  HelpCircle
} from 'lucide-react';
import {
  getGrievances,
  submitWardGrievance,
  updateGrievance,
  deleteGrievance,
  getGrievanceAccessSettings,
  updateGrievanceAccessSettings,
  exportGrievancesToCSV
} from '../../services/grievanceService.js';

export function GrievanceManagement({ onOpenPublicPortal }) {
  const [grievances, setGrievances] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [accessSettings, setAccessSettings] = useState(getGrievanceAccessSettings());
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [constituencyFilter, setConstituencyFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'severity'

  // Modals & Active Action States
  const [selectedGrievance, setSelectedGrievance] = useState(null);
  const [showLogModal, setShowLogModal] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [copiedTicket, setCopiedTicket] = useState(null);

  // AI & Action Assist States in Modal
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [modalStatus, setModalStatus] = useState('');
  const [modalRemediation, setModalRemediation] = useState('');
  const [modalNotes, setModalNotes] = useState('');
  const [modalAssignedManager, setModalAssignedManager] = useState('');
  const [modalAssignedCandidate, setModalAssignedCandidate] = useState('');
  const [isSavingModal, setIsSavingModal] = useState(false);
  const [citizenNoticeSent, setCitizenNoticeSent] = useState(false);

  // Form State for Manual Walk-in / Phone Grievance
  const [manualForm, setManualForm] = useState({
    citizenName: '',
    citizenPhone: '',
    citizenEmail: '',
    isAnonymous: false,
    category: 'Roads & Lighting',
    constituency: 'Varanasi',
    ward: 'Ward 12 (Assi Ghat)',
    boothNo: 'Booth #14',
    landmark: '',
    title: '',
    description: '',
    severity: 'Medium',
    candidateName: 'Ajay Kumar Rai',
    candidateId: 'cand-002',
    assignedManager: 'Amit Verma (Zonal Incharge)'
  });
  const [isSubmittingManual, setIsSubmittingManual] = useState(false);

  // Feedback Toast
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Load Grievances
  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await getGrievances();
      setGrievances(data);
      setAccessSettings(getGrievanceAccessSettings());
    } catch (err) {
      console.error(err);
      showToast('Failed to load grievances', 'error');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();

    const handleUpdate = () => loadData();
    window.addEventListener('campaign_os_grievances_updated', handleUpdate);
    window.addEventListener('campaign_os_grievance_settings_updated', handleUpdate);
    return () => {
      window.removeEventListener('campaign_os_grievances_updated', handleUpdate);
      window.removeEventListener('campaign_os_grievance_settings_updated', handleUpdate);
    };
  }, []);

  // Handle Candidate Access Permission Toggle
  const handleToggleCandidateAccess = async () => {
    setIsSavingSettings(true);
    try {
      const updated = await updateGrievanceAccessSettings({
        allowCandidateGrievanceAccess: !accessSettings.allowCandidateGrievanceAccess
      });
      setAccessSettings(updated);
      showToast(
        updated.allowCandidateGrievanceAccess
          ? 'Candidate Portal Access ENABLED: Candidates can now view & resolve ward grievances.'
          : 'Candidate Portal Access RESTRICTED: Ward grievances are now managed centrally by Super Admin.',
        'success'
      );
    } catch (err) {
      showToast('Failed to update candidate access permissions', 'error');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Open Detailed Modal
  const handleOpenDetail = (grv) => {
    setSelectedGrievance(grv);
    setModalStatus(grv.status || 'New');
    setModalRemediation(grv.remediationPlan || '');
    setModalNotes(grv.resolutionNotes || '');
    setModalAssignedManager(grv.assignedManager || 'Unassigned');
    setModalAssignedCandidate(grv.candidateName || 'Ajay Kumar Rai');
    setAiSuggestion(null);
    setCitizenNoticeSent(false);
  };

  // Save Modal Updates
  const handleSaveModal = async () => {
    if (!selectedGrievance) return;
    setIsSavingModal(true);
    try {
      const res = await updateGrievance(selectedGrievance.id, {
        status: modalStatus,
        remediationPlan: modalRemediation,
        resolutionNotes: modalNotes,
        assignedManager: modalAssignedManager,
        candidateName: modalAssignedCandidate,
        resolvedBy: modalStatus === 'Resolved' ? 'Super Admin Desk' : ''
      });

      if (res.success) {
        showToast(`Grievance ${selectedGrievance.ticketNo} updated successfully`);
        setSelectedGrievance(null);
        loadData();
      } else {
        showToast('Error updating grievance', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Update failed', 'error');
    } finally {
      setIsSavingModal(false);
    }
  };

  // Generate AI Redressal Action Plan
  const handleGenerateAiRemediation = () => {
    if (!selectedGrievance) return;
    setIsAiGenerating(true);
    setTimeout(() => {
      let plan = '';
      let msg = '';
      if (selectedGrievance.category.includes('Water')) {
        plan = `1. Immediate dispatch of 2 Jal Sansthan water tankers to ${selectedGrievance.ward} (${selectedGrievance.landmark || 'Assigned Zone'}).\n2. Zonal pipeline engineer on-site inspection within 4 hours to repair broken supply valve.\n3. Pressure gauge verification by evening.`;
        msg = `Dear Citizen, your water grievance (${selectedGrievance.ticketNo}) is in active remediation. 2 emergency tankers deployed; repair team on-site. - War Room`;
      } else if (selectedGrievance.category.includes('Road') || selectedGrievance.category.includes('Lighting')) {
        plan = `1. Erect night warning safety cones around pothole in ${selectedGrievance.ward}.\n2. Nagar Nigam Bitumen road maintenance crew scheduled for repair tonight at 10 PM.\n3. Replace 3 non-functional high-mast sodium lamps with energy-efficient LED fittings.`;
        msg = `Dear Citizen, your road/lighting report (${selectedGrievance.ticketNo}) has been prioritized. Repair crew scheduled for tonight. - War Room`;
      } else if (selectedGrievance.category.includes('Sanitation')) {
        plan = `1. Deploy Nagar Nigam heavy compactor truck for full clearance of garbage vat at ${selectedGrievance.ward}.\n2. Disinfect open perimeter with calcium hypochlorite.\n3. Set up daily 7 AM automated route audit.`;
        msg = `Dear Citizen, waste clearing team dispatched for ticket ${selectedGrievance.ticketNo}. Perimeter sanitization underway. - War Room`;
      } else {
        plan = `1. Local ward coordinator assigned to meet affected residents and verify ground situation.\n2. Escalate dossier to Zonal Municipal Officer with 24-hour turnaround SLA.\n3. Follow up with daily status tracking.`;
        msg = `Dear Citizen, your ward grievance (${selectedGrievance.ticketNo}) has been escalated to the Zonal Ward Incharge. Status: In Progress. - War Room`;
      }
      setAiSuggestion({ plan, citizenMsg: msg });
      setModalRemediation(plan);
      setIsAiGenerating(false);
    }, 600);
  };

  // Handle Dispatch Simulated Citizen Notice
  const handleSendCitizenNotice = () => {
    setCitizenNoticeSent(true);
    showToast(`Status update SMS & WhatsApp dispatched to citizen at ${selectedGrievance?.citizenPhone || 'registered phone'}`, 'success');
  };

  // Submit Manual Walk-in Grievance
  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualForm.ward || !manualForm.description) {
      showToast('Ward and Description are required', 'error');
      return;
    }
    setIsSubmittingManual(true);
    try {
      const res = await submitWardGrievance({
        ...manualForm,
        source: 'Super Admin War Room (Walk-in / Phone)'
      });
      if (res.success) {
        showToast(`Ward Grievance logged with Ticket: ${res.ticketNo}`);
        setShowLogModal(false);
        setManualForm({
          citizenName: '',
          citizenPhone: '',
          citizenEmail: '',
          isAnonymous: false,
          category: 'Roads & Lighting',
          constituency: 'Varanasi',
          ward: 'Ward 12 (Assi Ghat)',
          boothNo: 'Booth #14',
          landmark: '',
          title: '',
          description: '',
          severity: 'Medium',
          candidateName: 'Ajay Kumar Rai',
          candidateId: 'cand-002',
          assignedManager: 'Amit Verma (Zonal Incharge)'
        });
        loadData();
      }
    } catch (err) {
      showToast(err.message || 'Failed to submit grievance', 'error');
    } finally {
      setIsSubmittingManual(false);
    }
  };

  // Delete Grievance
  const handleDelete = async (id) => {
    try {
      await deleteGrievance(id);
      showToast('Grievance record removed');
      setDeleteConfirmId(null);
      loadData();
    } catch (err) {
      showToast('Failed to delete grievance', 'error');
    }
  };

  // Copy Ticket ID
  const handleCopyTicket = (ticketNo) => {
    navigator.clipboard?.writeText(ticketNo);
    setCopiedTicket(ticketNo);
    showToast(`Copied Ticket ID: ${ticketNo}`);
    setTimeout(() => setCopiedTicket(null), 2000);
  };

  // Filtered & Sorted List
  const filteredGrievances = useMemo(() => {
    let list = [...grievances];

    if (statusFilter !== 'all') {
      list = list.filter((g) => g.status?.toLowerCase() === statusFilter.toLowerCase());
    }
    if (categoryFilter !== 'all') {
      list = list.filter((g) => g.category?.toLowerCase() === categoryFilter.toLowerCase());
    }
    if (severityFilter !== 'all') {
      list = list.filter((g) => g.severity?.toLowerCase() === severityFilter.toLowerCase());
    }
    if (constituencyFilter !== 'all') {
      list = list.filter((g) => g.constituency?.toLowerCase() === constituencyFilter.toLowerCase());
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (g) =>
          g.ticketNo?.toLowerCase().includes(q) ||
          g.citizenName?.toLowerCase().includes(q) ||
          g.citizenPhone?.toLowerCase().includes(q) ||
          g.ward?.toLowerCase().includes(q) ||
          g.title?.toLowerCase().includes(q) ||
          g.description?.toLowerCase().includes(q) ||
          g.landmark?.toLowerCase().includes(q)
      );
    }

    // Sort
    if (sortBy === 'newest') {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sortBy === 'oldest') {
      list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sortBy === 'severity') {
      const order = { Critical: 4, High: 3, Medium: 2, Low: 1 };
      list.sort((a, b) => (order[b.severity] || 0) - (order[a.severity] || 0));
    }

    return list;
  }, [grievances, statusFilter, categoryFilter, severityFilter, constituencyFilter, searchQuery, sortBy]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredGrievances.length / itemsPerPage) || 1;
  const paginatedGrievances = filteredGrievances.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Statistics Summary
  const stats = useMemo(() => {
    const total = grievances.length;
    const newCount = grievances.filter((g) => g.status === 'New').length;
    const inProgressCount = grievances.filter((g) => g.status === 'In Progress' || g.status === 'Escalated').length;
    const resolvedCount = grievances.filter((g) => g.status === 'Resolved').length;
    const criticalCount = grievances.filter((g) => g.severity === 'Critical' || g.severity === 'High').length;
    const resolutionRate = total > 0 ? Math.round((resolvedCount / total) * 100) : 0;
    return { total, newCount, inProgressCount, resolvedCount, criticalCount, resolutionRate };
  }, [grievances]);

  // Category counts
  const categoriesList = [
    'Roads & Lighting',
    'Water Supply',
    'Public Sanitation',
    'Electricity & Power',
    'Healthcare & PHC',
    'Law & Order',
    'Transport & Traffic',
    'Education & Anganwadi',
    'Ration & PDS',
    'Other Civic Grievance'
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Feedback */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold flex items-center space-x-2 transition-all ${
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Top Header & War Room Control Title */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2.5">
              <div className="p-2.5 bg-blue-50 text-blue-700 rounded-2xl border border-blue-200">
                <AlertTriangle className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-xl font-black text-slate-900 flex items-center space-x-2">
                  <span>Citizen Grievances & Ward Redressal</span>
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] rounded-full font-black uppercase tracking-wider">
                    War Room Desk
                  </span>
                </h1>
                <p className="text-xs text-slate-500 font-medium">
                  Centralized intake, automated ticket dispatch, and candidate delegation for all ward-level civic complaints.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setIsRefreshing(true);
                loadData();
              }}
              disabled={isRefreshing}
              className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold rounded-xl text-xs flex items-center space-x-1.5 cursor-pointer transition-colors shadow-2xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              onClick={() => exportGrievancesToCSV(filteredGrievances)}
              className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold rounded-xl text-xs flex items-center space-x-1.5 cursor-pointer transition-colors shadow-2xs"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => setShowLogModal(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Log Walk-in / Phone Complaint</span>
            </button>
          </div>
        </div>

        {/* Super Admin Candidate Access Permission Control Banner */}
        <div className="bg-linear-to-r from-slate-900 to-blue-950 rounded-2xl p-4 text-white flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-md border border-slate-800">
          <div className="flex items-center space-x-3">
            <div className={`p-2.5 rounded-xl ${accessSettings.allowCandidateGrievanceAccess ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'}`}>
              {accessSettings.allowCandidateGrievanceAccess ? (
                <Unlock className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-black">Candidate Dashboard Access Permission:</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    accessSettings.allowCandidateGrievanceAccess
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-amber-400 text-slate-950'
                  }`}
                >
                  {accessSettings.allowCandidateGrievanceAccess ? 'ENABLED (Candidates Can Manage)' : 'RESTRICTED (Super Admin Only)'}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {accessSettings.allowCandidateGrievanceAccess
                  ? 'Constituency candidates and assigned campaign managers can view, update, and resolve grievances submitted in their respective wards.'
                  : 'Ward grievances are locked to the Super Admin War Room desk. Candidates see a restricted overview and cannot modify status.'}
              </p>
            </div>
          </div>

          <div className="shrink-0 flex items-center space-x-2">
            <button
              onClick={handleToggleCandidateAccess}
              disabled={isSavingSettings}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all shadow-xs flex items-center space-x-2 ${
                accessSettings.allowCandidateGrievanceAccess
                  ? 'bg-rose-500/90 hover:bg-rose-600 text-white'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {accessSettings.allowCandidateGrievanceAccess ? (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Lock to Super Admin Only</span>
                </>
              ) : (
                <>
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Allow Candidate Access</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Total Logged</span>
          <div className="text-2xl font-black text-slate-900">{stats.total}</div>
          <span className="text-[10px] text-slate-500 font-bold">Constituency Wards</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/20 shadow-2xs space-y-1">
          <span className="text-[10px] font-black text-amber-700 uppercase tracking-wider block">New / Unassigned</span>
          <div className="text-2xl font-black text-amber-900">{stats.newCount}</div>
          <span className="text-[10px] text-amber-700 font-bold">Needs War Room Review</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-blue-200 bg-blue-50/20 shadow-2xs space-y-1">
          <span className="text-[10px] font-black text-blue-700 uppercase tracking-wider block">In Remediation</span>
          <div className="text-2xl font-black text-blue-900">{stats.inProgressCount}</div>
          <span className="text-[10px] text-blue-700 font-bold">Field Team Deployed</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/20 shadow-2xs space-y-1">
          <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider block">Resolved & Closed</span>
          <div className="text-2xl font-black text-emerald-900">{stats.resolvedCount}</div>
          <span className="text-[10px] text-emerald-700 font-bold">{stats.resolutionRate}% Resolution Rate</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-rose-200 bg-rose-50/20 shadow-2xs space-y-1">
          <span className="text-[10px] font-black text-rose-700 uppercase tracking-wider block">Critical & High</span>
          <div className="text-2xl font-black text-rose-900">{stats.criticalCount}</div>
          <span className="text-[10px] text-rose-700 font-bold">Priority SLA Escalation</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Avg SLA Turnaround</span>
          <div className="text-2xl font-black text-slate-900">22.4h</div>
          <span className="text-[10px] text-emerald-600 font-bold">Target: &lt; 48 hours</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search Ticket #, Citizen Name, Phone, Ward, Subject..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
            >
              <option value="all">All Statuses</option>
              <option value="New">New / Unassigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Escalated">Escalated</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
            >
              <option value="all">All Categories</option>
              {categoriesList.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Severity & Sort */}
          <div className="flex gap-2">
            <select
              value={severityFilter}
              onChange={(e) => {
                setSeverityFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-1/2 p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
            >
              <option value="all">All Severity</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-1/2 p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="severity">High Severity</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grievances List Table / Cards */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600" />
            <p className="text-xs font-bold">Synchronizing ward grievances with War Room desk...</p>
          </div>
        ) : filteredGrievances.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">No grievances match current filters</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Try adjusting your search query, status filters, or category dropdown.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setCategoryFilter('all');
                setSeverityFilter('all');
              }}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Ticket & Date</th>
                  <th className="py-3 px-4">Citizen Contact</th>
                  <th className="py-3 px-4">Ward / Polling Booth</th>
                  <th className="py-3 px-4">Category & Subject</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Assigned Team</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedGrievances.map((grv) => {
                  const isCritical = grv.severity === 'Critical';
                  const isHigh = grv.severity === 'High';
                  const isResolved = grv.status === 'Resolved';
                  const isNew = grv.status === 'New';

                  return (
                    <tr
                      key={grv.id}
                      className="hover:bg-slate-50/70 transition-colors group cursor-pointer"
                      onClick={() => handleOpenDetail(grv)}
                    >
                      {/* Ticket & Date */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-1.5">
                            <span className="font-mono font-black text-slate-900 text-xs bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                              {grv.ticketNo}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyTicket(grv.ticketNo);
                              }}
                              className="text-slate-400 hover:text-blue-600 p-0.5 rounded"
                              title="Copy Ticket ID"
                            >
                              {copiedTicket === grv.ticketNo ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          <span className="text-[10px] text-slate-400 block font-medium">
                            {new Date(grv.createdAt).toLocaleDateString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                      </td>

                      {/* Citizen Contact */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <strong className="text-slate-900 font-extrabold block">
                            {grv.citizenName}
                          </strong>
                          {grv.citizenPhone && (
                            <span className="text-[11px] text-slate-600 flex items-center space-x-1 font-mono">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span>{grv.citizenPhone}</span>
                            </span>
                          )}
                          {grv.isAnonymous && (
                            <span className="px-1.5 py-0.2 bg-slate-200 text-slate-700 text-[9px] font-bold rounded">
                              Anonymous Report
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Ward & Booth */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5 max-w-[180px]">
                          <strong className="text-slate-900 font-bold block truncate">
                            {grv.ward}
                          </strong>
                          <span className="text-[10px] text-slate-500 block truncate">
                            {grv.boothNo || grv.landmark || grv.constituency}
                          </span>
                        </div>
                      </td>

                      {/* Category & Subject */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1 max-w-[240px]">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] rounded-full font-bold border border-slate-200">
                            {grv.category}
                          </span>
                          <p className="text-xs font-bold text-slate-900 line-clamp-1">
                            {grv.title}
                          </p>
                          <p className="text-[10px] text-slate-500 line-clamp-1">
                            {grv.description}
                          </p>
                        </div>
                      </td>

                      {/* Severity */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full font-black text-[10px] uppercase flex items-center space-x-1 w-max ${
                            isCritical
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : isHigh
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {(isCritical || isHigh) && <Flame className="w-2.5 h-2.5 mr-0.5 shrink-0" />}
                          <span>{grv.severity}</span>
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full font-black text-[10px] uppercase ${
                            isResolved
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : isNew
                              ? 'bg-amber-100 text-amber-800 border border-amber-200 animate-pulse'
                              : 'bg-blue-100 text-blue-800 border border-blue-200'
                          }`}
                        >
                          {grv.status}
                        </span>
                      </td>

                      {/* Assigned Team */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5 text-[11px]">
                          <span className="text-slate-900 font-bold block truncate max-w-[140px]">
                            {grv.candidateName || 'Ajay Kumar Rai'}
                          </span>
                          <span className="text-[10px] text-slate-500 block truncate max-w-[140px]">
                            {grv.assignedManager || 'Unassigned'}
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end space-x-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(grv)}
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="View / Resolve Dossier"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(grv.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 font-medium">
          <div>
            Showing <strong>{filteredGrievances.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}</strong> to{' '}
            <strong>{Math.min(currentPage * itemsPerPage, filteredGrievances.length)}</strong> of{' '}
            <strong>{filteredGrievances.length}</strong> grievances
          </div>
          <div className="flex items-center space-x-1.5">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none font-bold"
            >
              Prev
            </button>
            <span className="px-2 font-bold text-slate-800">
              Page {currentPage} of {totalPages}
            </span>
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none font-bold"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DETAILED GRIEVANCE VIEW & RESOLUTION MODAL                                 */}
      {/* ========================================================================= */}
      {selectedGrievance && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-mono font-black text-sm bg-blue-500/30 text-blue-300 px-2.5 py-0.5 rounded-lg border border-blue-400/40">
                    {selectedGrievance.ticketNo}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-black text-[10px] uppercase ${
                      modalStatus === 'Resolved'
                        ? 'bg-emerald-500 text-slate-950'
                        : modalStatus === 'New'
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-blue-400 text-slate-950'
                    }`}
                  >
                    {modalStatus}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-white line-clamp-1">
                  {selectedGrievance.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedGrievance(null)}
                className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-6 text-xs">
              {/* Citizen & Location Metadata Card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Citizen Info</span>
                  <div className="text-sm font-extrabold text-slate-900">{selectedGrievance.citizenName}</div>
                  <div className="space-y-1 text-slate-600">
                    {selectedGrievance.citizenPhone && (
                      <div className="flex items-center space-x-1.5 font-mono">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{selectedGrievance.citizenPhone}</span>
                      </div>
                    )}
                    {selectedGrievance.citizenEmail && (
                      <div className="flex items-center space-x-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{selectedGrievance.citizenEmail}</span>
                      </div>
                    )}
                    <div className="text-[10px] text-slate-400 pt-1">
                      Reported on: {new Date(selectedGrievance.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Location & Ward</span>
                  <div className="text-sm font-extrabold text-slate-900 flex items-center space-x-1">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" />
                    <span>{selectedGrievance.ward}</span>
                  </div>
                  <div className="space-y-1 text-slate-600 text-[11px]">
                    <div><span className="text-slate-400">Constituency:</span> {selectedGrievance.constituency}</div>
                    {selectedGrievance.boothNo && <div><span className="text-slate-400">Booth:</span> {selectedGrievance.boothNo}</div>}
                    {selectedGrievance.landmark && <div><span className="text-slate-400">Landmark:</span> {selectedGrievance.landmark}</div>}
                  </div>
                </div>
              </div>

              {/* Detailed Description */}
              <div className="space-y-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Detailed Citizen Grievance</span>
                <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-2xl text-slate-800 leading-relaxed text-xs">
                  {selectedGrievance.description}
                </div>
              </div>

              {/* Status & Assignment Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Grievance Status</label>
                  <select
                    value={modalStatus}
                    onChange={(e) => setModalStatus(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="New">New / Under Review</option>
                    <option value="In Progress">In Progress (Field Team Deployed)</option>
                    <option value="Escalated">Escalated (Municipal Authority)</option>
                    <option value="Resolved">Resolved & Remediation Complete</option>
                    <option value="Rejected">Rejected / Out of Scope</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assigned Candidate</label>
                  <input
                    type="text"
                    value={modalAssignedCandidate}
                    onChange={(e) => setModalAssignedCandidate(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assigned Campaign Manager</label>
                  <select
                    value={modalAssignedManager}
                    onChange={(e) => setModalAssignedManager(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="Amit Verma (Zonal Incharge)">Amit Verma (Zonal Incharge)</option>
                    <option value="Rahul Kumar (Ground Operations)">Rahul Kumar (Ground Operations)</option>
                    <option value="Pooja Mishra (Field Canvassing)">Pooja Mishra (Field Canvassing)</option>
                    <option value="Suresh Yadav (Booth Coordinator)">Suresh Yadav (Booth Coordinator)</option>
                    <option value="Unassigned">Unassigned</option>
                  </select>
                </div>
              </div>

              {/* AI Remediation Recommendation Tool */}
              <div className="p-4 bg-linear-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-blue-900 font-extrabold">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    <span>AI Ward Remediation Assistant</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateAiRemediation}
                    disabled={isAiGenerating}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-[11px] flex items-center space-x-1 shadow-xs cursor-pointer"
                  >
                    <Sparkles className={`w-3 h-3 ${isAiGenerating ? 'animate-spin' : ''}`} />
                    <span>{isAiGenerating ? 'Analyzing...' : 'Generate Action Plan'}</span>
                  </button>
                </div>

                {aiSuggestion && (
                  <div className="space-y-2 pt-1 animate-in fade-in">
                    <div className="bg-white p-3 rounded-xl border border-blue-200 space-y-1">
                      <span className="text-[10px] font-black text-blue-800 uppercase block">Suggested Field Remediation Plan:</span>
                      <pre className="text-slate-800 font-sans text-xs whitespace-pre-line">{aiSuggestion.plan}</pre>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-blue-200 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-black text-slate-500 uppercase block">Citizen SMS / WhatsApp Notice Draft:</span>
                        <p className="text-slate-800 text-[11px] italic font-mono">{aiSuggestion.citizenMsg}</p>
                      </div>
                      <button
                        type="button"
                        onClick={handleSendCitizenNotice}
                        disabled={citizenNoticeSent}
                        className="ml-3 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-[10px] flex items-center space-x-1 shrink-0 cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                        <span>{citizenNoticeSent ? 'Notice Dispatched!' : 'Send SMS / WhatsApp'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Remediation Plan & Resolution Notes */}
              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    War Room Remediation Plan & Field Instructions
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Specific ground actions, team deployment, or municipal escalation notes..."
                    value={modalRemediation}
                    onChange={(e) => setModalRemediation(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Final Resolution Summary & Closure Remarks
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Outcome when marked Resolved (e.g., Pipe repaired by Jal Sansthan, Bitumen filled)..."
                    value={modalNotes}
                    onChange={(e) => setModalNotes(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setSelectedGrievance(null)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>

              <div className="flex items-center space-x-2">
                {modalStatus !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() => {
                      setModalStatus('Resolved');
                      setModalNotes(modalNotes || 'Issue verified and resolved by field team.');
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Quick Mark Resolved</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSaveModal}
                  disabled={isSavingModal}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSavingModal ? 'Saving...' : 'Save Grievance Record'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MANUAL LOG COMPLAINT MODAL (Walk-in / Telephone)                           */}
      {/* ========================================================================= */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="p-5 bg-blue-600 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2">
                <Plus className="w-5 h-5" />
                <h3 className="text-base font-extrabold">Log Ward Grievance (War Room Entry)</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowLogModal(false)}
                className="text-blue-100 hover:text-white p-1.5 rounded-lg hover:bg-blue-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Citizen Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Chandra"
                    value={manualForm.citizenName}
                    onChange={(e) => setManualForm({ ...manualForm, citizenName: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98390 12345"
                    value={manualForm.citizenPhone}
                    onChange={(e) => setManualForm({ ...manualForm, citizenPhone: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Issue Category *</label>
                  <select
                    value={manualForm.category}
                    onChange={(e) => setManualForm({ ...manualForm, category: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    {categoriesList.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Severity Level</label>
                  <select
                    value={manualForm.severity}
                    onChange={(e) => setManualForm({ ...manualForm, severity: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="Critical">Critical (Immediate safety / hazard)</option>
                    <option value="High">High (Major service disruption)</option>
                    <option value="Medium">Medium (Standard civic issue)</option>
                    <option value="Low">Low (Minor aesthetic / suggestion)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ward / Location *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ward 12 (Assi Ghat)"
                    value={manualForm.ward}
                    onChange={(e) => setManualForm({ ...manualForm, ward: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Landmark / Booth No</label>
                  <input
                    type="text"
                    placeholder="Near Tulsi Akhada, Booth #14"
                    value={manualForm.landmark}
                    onChange={(e) => setManualForm({ ...manualForm, landmark: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Grievance Subject Line *</label>
                <input
                  type="text"
                  required
                  placeholder="Short summary of the civic problem"
                  value={manualForm.title}
                  onChange={(e) => setManualForm({ ...manualForm, title: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Detailed Description *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Complete description of the complaint as received from the citizen..."
                  value={manualForm.description}
                  onChange={(e) => setManualForm({ ...manualForm, description: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-200 -mx-6 -mb-6 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingManual}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  {isSubmittingManual ? 'Logging...' : 'Register Grievance & Dispatch Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl max-w-sm w-full space-y-4 text-xs">
            <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-5 h-5" />
            </div>
            <div className="text-center space-y-1">
              <h4 className="text-sm font-extrabold text-slate-900">Delete Grievance Record?</h4>
              <p className="text-slate-500">
                Are you sure you want to delete this grievance? This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteConfirmId)}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
