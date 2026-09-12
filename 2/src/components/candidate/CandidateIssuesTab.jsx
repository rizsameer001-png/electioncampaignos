import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Users,
  Search,
  Filter,
  Layers,
  Sparkles,
  Droplet,
  Zap,
  Briefcase,
  HeartPulse,
  Truck,
  Building,
  CheckSquare,
  Lock,
  Unlock,
  Phone,
  Mail,
  Copy,
  Check,
  Eye,
  Send,
  X,
  RefreshCw,
  Flame,
  Shield,
  FileText
} from 'lucide-react';
import {
  getGrievances,
  updateGrievance,
  getGrievanceAccessSettings
} from '../../services/grievanceService.js';

export const CandidateIssuesTab = ({
  candidate,
  issues = [],
  onUpdateIssueStatus
}) => {
  const [grievances, setGrievances] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [accessSettings, setAccessSettings] = useState(getGrievanceAccessSettings());

  // Filter States
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSeverity, setSelectedSeverity] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Active Modal & Dossier
  const [selectedGrievance, setSelectedGrievance] = useState(null);
  const [modalStatus, setModalStatus] = useState('');
  const [modalRemediation, setModalRemediation] = useState('');
  const [modalNotes, setModalNotes] = useState('');
  const [isSavingModal, setIsSavingModal] = useState(false);
  const [copiedTicket, setCopiedTicket] = useState(null);

  // AI Assistant for Candidate
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [citizenNoticeSent, setCitizenNoticeSent] = useState(false);

  // Toast State
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await getGrievances();
      setGrievances(data);
      setAccessSettings(getGrievanceAccessSettings());
    } catch (err) {
      console.error(err);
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

  const categories = [
    'all',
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

  const getCategoryIcon = (category) => {
    const cat = category?.toLowerCase() || '';
    if (cat.includes('water')) return <Droplet className="w-4 h-4 text-blue-500" />;
    if (cat.includes('drain')) return <Droplet className="w-4 h-4 text-cyan-600" />;
    if (cat.includes('power') || cat.includes('electr')) return <Zap className="w-4 h-4 text-amber-500" />;
    if (cat.includes('road') || cat.includes('light')) return <Truck className="w-4 h-4 text-slate-600" />;
    if (cat.includes('health')) return <HeartPulse className="w-4 h-4 text-rose-500" />;
    if (cat.includes('sanitat')) return <Sparkles className="w-4 h-4 text-emerald-600" />;
    return <Building className="w-4 h-4 text-indigo-500" />;
  };

  // Filter grievances
  const filteredGrievances = useMemo(() => {
    let list = [...grievances];

    if (selectedCategory !== 'all') {
      list = list.filter((g) => g.category?.toLowerCase() === selectedCategory.toLowerCase());
    }
    if (selectedSeverity !== 'all') {
      list = list.filter((g) => g.severity?.toLowerCase() === selectedSeverity.toLowerCase());
    }
    if (selectedStatus !== 'all') {
      list = list.filter((g) => g.status?.toLowerCase() === selectedStatus.toLowerCase());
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
          g.description?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [grievances, selectedCategory, selectedSeverity, selectedStatus, searchQuery]);

  // Open detail modal
  const handleOpenDetail = (grv) => {
    setSelectedGrievance(grv);
    setModalStatus(grv.status || 'New');
    setModalRemediation(grv.remediationPlan || '');
    setModalNotes(grv.resolutionNotes || '');
    setAiSuggestion(null);
    setCitizenNoticeSent(false);
  };

  // Quick Resolve for Candidate
  const handleQuickResolve = async (grv, e) => {
    e.stopPropagation();
    if (!accessSettings.allowCandidateGrievanceAccess) {
      showToast('Super Admin has restricted grievance resolution access.', 'error');
      return;
    }
    try {
      const res = await updateGrievance(grv.id, {
        status: 'Resolved',
        resolvedBy: `Candidate (${candidate?.name || 'Constituency Incharge'})`,
        resolutionNotes: 'Verified and resolved via Candidate Ground Redressal Team.'
      });
      if (res.success) {
        showToast(`Grievance ${grv.ticketNo} marked Resolved!`);
        loadData();
      }
    } catch (err) {
      showToast('Failed to update status', 'error');
    }
  };

  // Save Modal Updates
  const handleSaveModal = async () => {
    if (!selectedGrievance) return;
    if (!accessSettings.allowCandidateGrievanceAccess) {
      showToast('Super Admin has restricted grievance resolution access.', 'error');
      return;
    }
    setIsSavingModal(true);
    try {
      const res = await updateGrievance(selectedGrievance.id, {
        status: modalStatus,
        remediationPlan: modalRemediation,
        resolutionNotes: modalNotes,
        resolvedBy: modalStatus === 'Resolved' ? `Candidate (${candidate?.name || 'Candidate Desk'})` : ''
      });

      if (res.success) {
        showToast(`Grievance ${selectedGrievance.ticketNo} updated`);
        setSelectedGrievance(null);
        loadData();
      }
    } catch (err) {
      showToast(err.message || 'Update failed', 'error');
    } finally {
      setIsSavingModal(false);
    }
  };

  // AI Field Strategy
  const handleGenerateAiRemediation = () => {
    if (!selectedGrievance) return;
    setIsAiGenerating(true);
    setTimeout(() => {
      let plan = `1. Candidate Ground Team inspection in ${selectedGrievance.ward} within 6 hours.\n2. Coordinate with local ward municipal supervisor to expedite work.\n3. Candidate to personally follow up with citizen ${selectedGrievance.citizenName}.`;
      let msg = `Dear ${selectedGrievance.citizenName || 'Citizen'}, this is from Candidate ${candidate?.name || 'Ajay Kumar Rai'}'s office. Your grievance (${selectedGrievance.ticketNo}) is in active remediation.`;
      setAiSuggestion({ plan, citizenMsg: msg });
      setModalRemediation(plan);
      setIsAiGenerating(false);
    }, 600);
  };

  // Copy Ticket
  const handleCopyTicket = (ticketNo, e) => {
    if (e) e.stopPropagation();
    navigator.clipboard?.writeText(ticketNo);
    setCopiedTicket(ticketNo);
    showToast(`Copied: ${ticketNo}`);
    setTimeout(() => setCopiedTicket(null), 2000);
  };

  // Statistics
  const totalCount = grievances.length;
  const criticalCount = grievances.filter((g) => (g.severity === 'Critical' || g.severity === 'High') && g.status !== 'Resolved').length;
  const resolvedCount = grievances.filter((g) => g.status === 'Resolved').length;
  const pendingCount = grievances.filter((g) => g.status !== 'Resolved').length;

  const isAllowed = accessSettings.allowCandidateGrievanceAccess;

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-issues-root">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold flex items-center space-x-2 ${
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                <span>Constituency Ward Grievances & Civic Redressal</span>
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Grassroots citizen complaints logged via Citizen Services Portal, field volunteers, and war room intake.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                setIsRefreshing(true);
                loadData();
              }}
              disabled={isRefreshing}
              className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold rounded-xl text-xs flex items-center space-x-1.5 cursor-pointer shadow-2xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
              <span>Refresh</span>
            </button>

            <div className="flex items-center space-x-2 bg-slate-50 p-2 rounded-2xl border border-slate-200 text-xs">
              <div className="px-3 text-center">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Total Logged</span>
                <span className="text-base font-black text-slate-900">{totalCount}</span>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <div className="px-3 text-center">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Active Pending</span>
                <span className="text-base font-black text-amber-700">{pendingCount}</span>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <div className="px-3 text-center">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Resolved</span>
                <span className="text-base font-black text-emerald-600">{resolvedCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Access Status Banner */}
        {!isAllowed ? (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start space-x-3 text-xs text-amber-950">
            <div className="p-2 bg-amber-100 text-amber-800 rounded-xl shrink-0 mt-0.5">
              <Lock className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <strong className="font-extrabold text-amber-900 block">
                Centralized Super Admin War Room Management Active
              </strong>
              <p className="text-amber-800 text-[11px]">
                Super Admin has configured ward grievances to be managed centrally by the War Room desk. Grievances are displayed in read-only telemetry mode for the candidate until permission is granted in Super Admin settings.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs text-emerald-950">
            <div className="flex items-center space-x-2">
              <Unlock className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-bold text-emerald-900">
                Candidate Management Access: <strong>ENABLED</strong> by Super Admin
              </span>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
              Full Resolution Permissions
            </span>
          </div>
        )}

        {/* Filters Row */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search ticket #, citizen, ward, issue..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-hidden focus:ring-2 focus:ring-blue-500"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? 'All Categories' : c}
                </option>
              ))}
            </select>

            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-hidden focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-hidden focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="New">New</option>
              <option value="In Progress">In Progress</option>
              <option value="Escalated">Escalated</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          <span className="text-xs font-bold text-slate-500">
            Showing {filteredGrievances.length} grievances
          </span>
        </div>
      </div>

      {/* Grievances Grid Cards */}
      {isLoading ? (
        <div className="p-12 text-center text-slate-500 space-y-2 bg-white rounded-3xl border border-slate-200">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600" />
          <p className="text-xs font-bold">Loading ward grievances...</p>
        </div>
      ) : filteredGrievances.length === 0 ? (
        <div className="p-12 text-center text-slate-500 space-y-3 bg-white rounded-3xl border border-slate-200">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">No grievances found matching criteria</p>
          <p className="text-xs text-slate-500">All constituency ward issues are in good standing or filters need clearing.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGrievances.map((grv) => {
            const isCritical = grv.severity === 'Critical';
            const isHigh = grv.severity === 'High';
            const isResolved = grv.status === 'Resolved';
            const isNew = grv.status === 'New';

            return (
              <div
                key={grv.id}
                onClick={() => handleOpenDetail(grv)}
                className={`p-5 bg-white rounded-3xl border transition-all space-y-3 text-xs shadow-2xs flex flex-col justify-between cursor-pointer hover:border-blue-300 hover:shadow-md ${
                  isCritical && !isResolved
                    ? 'border-rose-300 bg-rose-50/15'
                    : isResolved
                    ? 'border-emerald-200'
                    : 'border-slate-200'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <div className="p-1.5 bg-slate-100 rounded-lg">{getCategoryIcon(grv.category)}</div>
                      <span className="font-bold text-slate-700 text-xs">{grv.category}</span>
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                          isCritical
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : isHigh
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {grv.severity}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <span className="font-mono text-[10px] font-black text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        {grv.ticketNo}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-black text-[10px] uppercase ${
                          isResolved
                            ? 'bg-emerald-100 text-emerald-800'
                            : isNew
                            ? 'bg-amber-100 text-amber-800 animate-pulse'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {grv.status}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-black text-sm text-slate-900 line-clamp-1">{grv.title}</h3>

                  <p className="text-slate-600 line-clamp-2 text-xs">{grv.description}</p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 pt-1">
                    <div className="flex items-center space-x-1 font-bold text-slate-700">
                      <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>{grv.ward}</span>
                    </div>
                    {grv.citizenName && (
                      <div className="flex items-center space-x-1">
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{grv.citizenName}</span>
                      </div>
                    )}
                    {grv.citizenPhone && (
                      <div className="flex items-center space-x-1 font-mono text-slate-600">
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{grv.citizenPhone}</span>
                      </div>
                    )}
                  </div>

                  {grv.remediationPlan && (
                    <div className="p-3 bg-blue-50/60 rounded-2xl border border-blue-100 space-y-1 text-[11px] text-slate-700">
                      <div className="font-bold text-blue-900">Remedial Action Plan:</div>
                      <p className="text-slate-800 text-[10px] whitespace-pre-line">{grv.remediationPlan}</p>
                    </div>
                  )}
                </div>

                {/* Candidate Action Footer */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="text-[10px] text-slate-400">
                    Logged: {new Date(grv.createdAt).toLocaleDateString()}
                  </span>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => handleOpenDetail(grv)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-[10px] transition-colors"
                    >
                      View Dossier
                    </button>

                    {!isResolved && isAllowed && (
                      <button
                        type="button"
                        onClick={(e) => handleQuickResolve(grv, e)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[10px] transition-colors cursor-pointer shadow-2xs"
                      >
                        ✓ Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* CANDIDATE GRIEVANCE DOSSIER MODAL                                         */}
      {/* ========================================================================= */}
      {selectedGrievance && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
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
                        : 'bg-amber-400 text-slate-950'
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

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {/* Citizen & Location Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="space-y-1">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Citizen Contact</span>
                  <div className="text-sm font-extrabold text-slate-900">{selectedGrievance.citizenName}</div>
                  {selectedGrievance.citizenPhone && (
                    <div className="flex items-center space-x-1.5 font-mono text-slate-700">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{selectedGrievance.citizenPhone}</span>
                    </div>
                  )}
                  {selectedGrievance.citizenEmail && (
                    <div className="flex items-center space-x-1.5 text-slate-600">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{selectedGrievance.citizenEmail}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Location & Ward</span>
                  <div className="text-sm font-extrabold text-slate-900 flex items-center space-x-1">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" />
                    <span>{selectedGrievance.ward}</span>
                  </div>
                  {selectedGrievance.landmark && (
                    <div className="text-slate-600 text-[11px]">
                      <span className="text-slate-400">Landmark:</span> {selectedGrievance.landmark}
                    </div>
                  )}
                </div>
              </div>

              {/* Citizen's Complaint */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Citizen Grievance Description</span>
                <div className="p-4 bg-blue-50/40 border border-blue-100 rounded-2xl text-slate-800 leading-relaxed text-xs">
                  {selectedGrievance.description}
                </div>
              </div>

              {/* Candidate Action Tools if Allowed */}
              {isAllowed ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Grievance Status</label>
                      <select
                        value={modalStatus}
                        onChange={(e) => setModalStatus(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                      >
                        <option value="New">New / Pending Review</option>
                        <option value="In Progress">In Progress (Field Team Deployed)</option>
                        <option value="Escalated">Escalated (Municipal Authority)</option>
                        <option value="Resolved">Resolved & Remediation Complete</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">AI Field Strategy Assistant</label>
                      <button
                        type="button"
                        onClick={handleGenerateAiRemediation}
                        disabled={isAiGenerating}
                        className="w-full py-2.5 bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer"
                      >
                        <Sparkles className={`w-3.5 h-3.5 ${isAiGenerating ? 'animate-spin' : ''}`} />
                        <span>{isAiGenerating ? 'Drafting...' : 'Generate Redressal Strategy'}</span>
                      </button>
                    </div>
                  </div>

                  {aiSuggestion && (
                    <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-2xl space-y-2 animate-in fade-in">
                      <div className="text-[11px] font-bold text-indigo-950">AI Field Recommendation:</div>
                      <pre className="text-slate-800 font-sans text-xs whitespace-pre-line bg-white p-2.5 rounded-xl border border-indigo-100">
                        {aiSuggestion.plan}
                      </pre>
                    </div>
                  )}

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Candidate Ground Action / Remediation Plan
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Enter field instructions or resolution updates..."
                      value={modalRemediation}
                      onChange={(e) => setModalRemediation(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Resolution Remarks & Citizen Outcome Notes
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Remarks when marking resolved..."
                      value={modalNotes}
                      onChange={(e) => setModalNotes(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>
                </>
              ) : (
                <div className="p-4 bg-slate-100 rounded-2xl text-slate-600 text-center space-y-1">
                  <Lock className="w-5 h-5 text-slate-400 mx-auto" />
                  <p className="font-bold">Read-Only Mode</p>
                  <p className="text-[11px]">Super Admin permission is required to edit or resolve this ticket.</p>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setSelectedGrievance(null)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold rounded-xl text-xs cursor-pointer"
              >
                Close
              </button>

              {isAllowed && (
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleSaveModal}
                    disabled={isSavingModal}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isSavingModal ? 'Saving...' : 'Save Updates'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
