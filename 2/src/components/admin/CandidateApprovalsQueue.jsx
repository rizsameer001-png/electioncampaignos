import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Mail,
  Phone,
  Building,
  ShieldCheck,
  AlertCircle,
  Search,
  Filter,
  Eye,
  Send,
  Sparkles,
  ExternalLink,
  ChevronRight,
  RefreshCw,
  FileText,
  UserX,
  Check,
  X,
  Vote,
  Target,
  DollarSign,
  Users,
  Paperclip,
  CheckSquare,
  MapPin
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { sendEmailNotificationApi } from '../../services/api.js';

export function CandidateApprovalsQueue({ onNavigateUserMgmt }) {
  const {
    allUsers,
    approveCandidate,
    updateUserStatus,
    role: currentRole
  } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedState, setSelectedState] = useState('all');
  const [selectedParty, setSelectedParty] = useState('all');
  const [selectedElectionType, setSelectedElectionType] = useState('all');
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' | 'approved' | 'rejected'
  const [processingId, setProcessingId] = useState(null);
  const [inspectCandidate, setInspectCandidate] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [toastMessage, setToastMessage] = useState(null);
  const [emailPreviewModal, setEmailPreviewModal] = useState(null);
  const [localLeadsList, setLocalLeadsList] = useState([]);

  const isSuperAdmin = currentRole === 'super_admin';

  const showToast = (msg, type = 'success') => {
    setToastMessage({ text: msg, type });
    setTimeout(() => setToastMessage(null), 5000);
  };

  // Load and sync any leads directly from localStorage
  const loadStoredLeads = () => {
    try {
      const leads = JSON.parse(localStorage.getItem('campaign_os_crm_leads') || '[]');
      if (Array.isArray(leads)) {
        setLocalLeadsList(leads);
      }
    } catch (e) {
      console.warn('Could not read leads from storage in queue:', e);
    }
  };

  useEffect(() => {
    loadStoredLeads();
    const handleUpdate = () => {
      loadStoredLeads();
    };
    window.addEventListener('campaign_os_candidate_submitted', handleUpdate);
    window.addEventListener('campaign_os_users_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('campaign_os_candidate_submitted', handleUpdate);
      window.removeEventListener('campaign_os_users_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  // Merge all candidates from allUsers and stored leads
  const mergedCandidatesMap = new Map();

  // First add leads from CRM storage
  localLeadsList.forEach((lead) => {
    const key = (lead.email || lead.id || '').toLowerCase().trim();
    if (!key) return;
    const status = lead.status === 'Approved' ? 'active' : lead.status === 'Rejected' ? 'rejected' : 'pending_approval';
    mergedCandidatesMap.set(key, {
      id: lead.id || `lead-${Date.now()}`,
      leadId: lead.id,
      name: lead.name || 'Candidate',
      email: lead.email,
      phone: lead.phone || lead.whatsapp,
      whatsapp: lead.whatsapp || lead.phone,
      role: 'candidate',
      status: status,
      state: lead.state || 'Uttar Pradesh',
      stateId: lead.stateId,
      constituency: lead.constituency || lead.assemblyConstituency || lead.parliamentaryConstituency || 'Varanasi',
      constituencyName: lead.constituency || lead.assemblyConstituency || lead.parliamentaryConstituency || 'Varanasi',
      electionType: lead.electionType || 'Vidhan Sabha (Assembly)',
      parliamentaryConstituency: lead.parliamentaryConstituency,
      assemblyConstituency: lead.assemblyConstituency,
      district: lead.district,
      municipalBody: lead.municipalBody,
      municipalBodyType: lead.municipalBodyType,
      ward: lead.ward,
      block: lead.block,
      localBody: lead.localBody,
      localBodyTier: lead.localBodyTier,
      party: lead.party || 'Independent',
      affiliationType: lead.affiliationType || (lead.isIndependent ? 'independent' : 'party'),
      isIndependent: lead.isIndependent || lead.affiliationType === 'independent',
      symbol: lead.symbol,
      candidateType: lead.candidateType,
      budgetRange: lead.budgetRange,
      year: lead.year,
      volunteerCount: lead.volunteerCount,
      socialMediaPresence: lead.socialMediaPresence,
      selectedServices: lead.selectedServices || [],
      mainIssue: lead.mainIssue,
      opponent: lead.opponent,
      notes: lead.notes,
      uploadedAsset: lead.uploadedAsset,
      createdAt: lead.createdAt || new Date().toISOString()
    });
  });

  // Then merge / overlay users from AuthContext (allUsers)
  allUsers.forEach((u) => {
    if (u.role === 'candidate') {
      const key = (u.email || u.id || '').toLowerCase().trim();
      const existing = mergedCandidatesMap.get(key) || {};
      mergedCandidatesMap.set(key, {
        ...existing,
        ...u,
        id: u.id || existing.id,
        status: u.status || existing.status || 'pending_approval'
      });
    }
  });

  const candidates = Array.from(mergedCandidatesMap.values());

  const pendingCandidates = candidates.filter((u) => u.status === 'pending_approval');
  const approvedCandidates = candidates.filter((u) => u.status === 'active');
  const rejectedCandidates = candidates.filter((u) => u.status === 'rejected' || u.status === 'suspended');

  // Filter list based on current active tab and search/filter inputs
  const currentList = (activeTab === 'pending'
    ? pendingCandidates
    : activeTab === 'approved'
    ? approvedCandidates
    : rejectedCandidates
  ).filter((cand) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (cand.name && cand.name.toLowerCase().includes(q)) ||
      (cand.email && cand.email.toLowerCase().includes(q)) ||
      (cand.constituency && cand.constituency.toLowerCase().includes(q)) ||
      (cand.constituencyName && cand.constituencyName.toLowerCase().includes(q)) ||
      (cand.electionType && cand.electionType.toLowerCase().includes(q)) ||
      (cand.party && cand.party.toLowerCase().includes(q));

    const matchesState = selectedState === 'all' || cand.state === selectedState;
    const matchesParty = selectedParty === 'all' || cand.party === selectedParty;
    const matchesElection = selectedElectionType === 'all' || cand.electionType === selectedElectionType;

    return matchesSearch && matchesState && matchesParty && matchesElection;
  });

  const uniqueStates = Array.from(new Set(candidates.map((c) => c.state).filter(Boolean)));
  const uniqueParties = Array.from(new Set(candidates.map((c) => c.party).filter(Boolean)));
  const uniqueElectionTypes = Array.from(new Set(candidates.map((c) => c.electionType).filter(Boolean)));

  const handleApprove = async (cand) => {
    setProcessingId(cand.id);
    try {
      await approveCandidate(cand.id);
      showToast(`Candidate "${cand.name}" approved successfully! Official clearance email dispatched to ${cand.email}.`);
      setEmailPreviewModal({
        candidate: cand,
        email: cand.email,
        timestamp: new Date().toISOString(),
        subject: `Official Approval Clearance: Candidate ${cand.name} (${cand.party || 'Independent'}) Approved by SuperAdmin HQ`
      });
      loadStoredLeads();
    } catch (err) {
      showToast(`Error approving candidate: ${err.message}`, 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (cand) => {
    setProcessingId(cand.id);
    try {
      updateUserStatus(cand.id, 'rejected');
      // Send rejection notification email
      try {
        await sendEmailNotificationApi({
          type: 'candidate_rejected',
          email: cand.email,
          candidateName: cand.name,
          party: cand.party,
          constituency: cand.constituency || cand.constituencyName,
          customSubject: `Update on your Candidate Registration - ${cand.constituency || 'Campaign OS'}`,
          customMessage: `Dear ${cand.name},\n\nThank you for your interest in AI Election Campaign OS. Your candidate registration could not be approved at this time.\nReason: ${rejectReason || 'Incomplete constituency credentials or administrative restriction.'}\n\nPlease contact SuperAdmin HQ if you have questions.`
        });
      } catch (e) {
        console.warn('Rejection email warning:', e);
      }
      showToast(`Candidate "${cand.name}" registration rejected.`);
      setShowRejectModal(null);
      setInspectCandidate(null);
      loadStoredLeads();
    } catch (err) {
      showToast(`Error rejecting candidate: ${err.message}`, 'error');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 p-4 rounded-2xl shadow-2xl border text-xs font-bold flex items-center space-x-3 animate-in fade-in slide-in-from-bottom-5 duration-300 max-w-md ${
            toastMessage.type === 'error'
              ? 'bg-rose-900 text-white border-rose-700'
              : toastMessage.type === 'warning'
              ? 'bg-amber-900 text-white border-amber-700'
              : 'bg-slate-900 text-white border-emerald-500'
          }`}
        >
          <div className="p-1 rounded-lg bg-white/10 shrink-0">
            {toastMessage.type === 'error' ? (
              <XCircle className="w-5 h-5 text-rose-400" />
            ) : toastMessage.type === 'warning' ? (
              <AlertCircle className="w-5 h-5 text-amber-400" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            )}
          </div>
          <span className="flex-1 leading-snug">{toastMessage.text}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="p-1 hover:bg-white/20 rounded-lg text-white/60 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-xs">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold text-slate-900">Candidate Approvals & Verification</h1>
                <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-extrabold rounded-full uppercase tracking-wider">
                  SuperAdmin Authorization
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Review candidate onboarding submissions across all 4 election tiers, verify constituency credentials, and grant active portal access.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={loadStoredLeads}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer"
            title="Refresh submissions"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>

          {pendingCandidates.length > 0 && (
            <div className="flex items-center space-x-2 px-3 py-1.5 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-xs font-bold animate-pulse">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>{pendingCandidates.length} Awaiting Approval</span>
            </div>
          )}
          {onNavigateUserMgmt && (
            <button
              onClick={onNavigateUserMgmt}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer"
            >
              <span>User Directory</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Pending Card */}
        <div
          onClick={() => setActiveTab('pending')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === 'pending'
              ? 'bg-amber-50/80 border-amber-300 ring-2 ring-amber-400 shadow-xs'
              : 'bg-white border-slate-200 hover:border-amber-200'
          }`}
        >
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Pending SuperAdmin Approval
              </span>
              <p className="text-3xl font-black text-amber-600">{pendingCandidates.length}</p>
            </div>
            <div className="p-2.5 bg-amber-100 text-amber-700 rounded-xl">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Candidates blocked from login until SuperAdmin explicitly approves.
          </p>
        </div>

        {/* Approved Card */}
        <div
          onClick={() => setActiveTab('approved')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === 'approved'
              ? 'bg-emerald-50/80 border-emerald-300 ring-2 ring-emerald-400 shadow-xs'
              : 'bg-white border-slate-200 hover:border-emerald-200'
          }`}
        >
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Active & Verified Candidates
              </span>
              <p className="text-3xl font-black text-emerald-600">{approvedCandidates.length}</p>
            </div>
            <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-xl">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Full war room access granted. Official approval email dispatched.
          </p>
        </div>

        {/* Rejected / Suspended Card */}
        <div
          onClick={() => setActiveTab('rejected')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === 'rejected'
              ? 'bg-rose-50/80 border-rose-300 ring-2 ring-rose-400 shadow-xs'
              : 'bg-white border-slate-200 hover:border-rose-200'
          }`}
        >
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Rejected / Suspended
              </span>
              <p className="text-3xl font-black text-rose-600">{rejectedCandidates.length}</p>
            </div>
            <div className="p-2.5 bg-rose-100 text-rose-700 rounded-xl">
              <UserX className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Candidate accounts with restricted or rejected credentials.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search candidate name, email, party, constituency, or tier..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto shrink-0">
          <div className="flex items-center space-x-1 text-xs text-slate-500 font-bold">
            <Filter className="w-3.5 h-3.5" />
            <span>Tier:</span>
          </div>
          <select
            value={selectedElectionType}
            onChange={(e) => setSelectedElectionType(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Election Tiers</option>
            {uniqueElectionTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All States</option>
            {uniqueStates.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={selectedParty}
            onChange={(e) => setSelectedParty(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Parties</option>
            {uniqueParties.map((pty) => (
              <option key={pty} value={pty}>
                {pty}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main List Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table / Card Header Tabs */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setActiveTab('pending')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                activeTab === 'pending'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              <span>Pending Review</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${activeTab === 'pending' ? 'bg-amber-700 text-white' : 'bg-slate-200 text-slate-700'}`}>
                {pendingCandidates.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('approved')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                activeTab === 'approved'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              <span>Approved & Active</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${activeTab === 'approved' ? 'bg-emerald-800 text-white' : 'bg-slate-200 text-slate-700'}`}>
                {approvedCandidates.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('rejected')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                activeTab === 'rejected'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              <span>Rejected / Inactive</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${activeTab === 'rejected' ? 'bg-rose-800 text-white' : 'bg-slate-200 text-slate-700'}`}>
                {rejectedCandidates.length}
              </span>
            </button>
          </div>

          <span className="text-xs text-slate-400 font-medium">
            Showing {currentList.length} candidate{currentList.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Content Body */}
        {currentList.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-14 h-14 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-800">
              {activeTab === 'pending'
                ? 'No Pending Candidate Approvals'
                : activeTab === 'approved'
                ? 'No Approved Candidates Found'
                : 'No Rejected Candidates'}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {activeTab === 'pending'
                ? 'All candidate signups have been reviewed and verified by SuperAdmin. New submissions will appear here automatically.'
                : 'Try adjusting your search query or state/party filters.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {currentList.map((cand) => {
              const isPending = cand.status === 'pending_approval';
              const isApproved = cand.status === 'active';
              const isProcessing = processingId === cand.id;

              return (
                <div
                  key={cand.id}
                  className={`p-5 transition-colors flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 ${
                    isPending ? 'bg-amber-50/20 hover:bg-amber-50/40' : 'hover:bg-slate-50/80'
                  }`}
                >
                  {/* Left: Avatar + Details */}
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-black text-lg shadow-sm shrink-0">
                      {cand.name ? cand.name.charAt(0) : 'C'}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                        <h4 className="text-sm font-bold text-slate-900">{cand.name}</h4>
                        {cand.electionType && (
                          <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold rounded-md">
                            {cand.electionType}
                          </span>
                        )}
                        {isPending && (
                          <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-extrabold rounded-full flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-amber-600" />
                            <span>Pending SuperAdmin Approval</span>
                          </span>
                        )}
                        {isApproved && (
                          <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-extrabold rounded-full flex items-center space-x-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Active & Verified</span>
                          </span>
                        )}
                        {cand.status === 'rejected' && (
                          <span className="px-2.5 py-0.5 bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-extrabold rounded-full flex items-center space-x-1">
                            <XCircle className="w-3 h-3 text-rose-600" />
                            <span>Registration Rejected</span>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <div className="flex items-center space-x-1">
                          <Building className="w-3.5 h-3.5 text-blue-600" />
                          <span className="font-semibold">{cand.constituency || cand.constituencyName || 'Varanasi'}</span>
                          <span className="text-slate-400">({cand.state || 'Uttar Pradesh'})</span>
                        </div>

                        <div className="flex items-center space-x-1">
                          <span className="font-bold text-slate-800">Party:</span>
                          <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-medium text-slate-700">
                            {cand.party || 'Independent'}
                          </span>
                          {cand.symbol && (
                            <span className="text-[11px] text-slate-500">({cand.symbol})</span>
                          )}
                        </div>

                        {cand.budgetRange && (
                          <div className="flex items-center space-x-1 text-emerald-700 font-medium">
                            <DollarSign className="w-3.5 h-3.5" />
                            <span>{cand.budgetRange}</span>
                          </div>
                        )}

                        <div className="flex items-center space-x-1">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-slate-700 font-mono text-[11px]">{cand.email}</span>
                        </div>

                        {cand.phone && (
                          <div className="flex items-center space-x-1">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span className="text-slate-700 text-[11px]">{cand.phone}</span>
                          </div>
                        )}
                      </div>

                      {cand.createdAt && (
                        <p className="text-[10px] text-slate-400">
                          Submitted: {new Date(cand.createdAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Action Buttons */}
                  <div className="flex items-center space-x-2 shrink-0 w-full lg:w-auto justify-end pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                    <button
                      onClick={() => setInspectCandidate(cand)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Dossier</span>
                    </button>

                    {isPending && (
                      <>
                        <button
                          onClick={() => {
                            setShowRejectModal(cand);
                            setRejectReason('');
                          }}
                          disabled={isProcessing}
                          className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>

                        <button
                          onClick={() => handleApprove(cand)}
                          disabled={isProcessing}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {isProcessing ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <Check className="w-4 h-4" />
                          )}
                          <span>Approve & Grant War Room</span>
                        </button>
                      </>
                    )}

                    {isApproved && (
                      <button
                        onClick={() => {
                          handleApprove(cand); // Resend clearance email
                        }}
                        disabled={isProcessing}
                        className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1 cursor-pointer"
                        title="Resend SuperAdmin Approval Email"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Resend Email</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Inspect Candidate Dossier Modal */}
      {inspectCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">Candidate Onboarding & Verification Dossier</h3>
              </div>
              <button
                onClick={() => setInspectCandidate(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-700">
              {/* Profile Card */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-black text-base flex items-center justify-center shadow-xs">
                      {inspectCandidate.name ? inspectCandidate.name.charAt(0) : 'C'}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{inspectCandidate.name}</h4>
                      <p className="text-slate-500 font-mono text-[11px]">{inspectCandidate.email} • {inspectCandidate.phone || 'N/A'}</p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full font-extrabold text-[10px] uppercase tracking-wider ${
                      inspectCandidate.status === 'active'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : inspectCandidate.status === 'pending_approval'
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : 'bg-rose-100 text-rose-800 border border-rose-300'
                    }`}
                  >
                    {inspectCandidate.status === 'pending_approval' ? 'Pending Approval' : inspectCandidate.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200/60">
                  <div>
                    <span className="text-slate-400 font-bold uppercase text-[9px]">Election Tier</span>
                    <p className="font-bold text-blue-700">{inspectCandidate.electionType || 'Vidhan Sabha'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold uppercase text-[9px]">State & Territory</span>
                    <p className="font-semibold text-slate-800">{inspectCandidate.state || 'Uttar Pradesh'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold uppercase text-[9px]">Constituency / Area</span>
                    <p className="font-bold text-slate-900">{inspectCandidate.constituency || inspectCandidate.constituencyName || 'Varanasi'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold uppercase text-[9px]">Affiliation</span>
                    <p className="font-semibold text-slate-800">{inspectCandidate.party || 'Independent'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold uppercase text-[9px]">Symbol</span>
                    <p className="font-semibold text-slate-800">{inspectCandidate.symbol || 'Party Allotted'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold uppercase text-[9px]">Campaign Budget</span>
                    <p className="font-bold text-emerald-700">{inspectCandidate.budgetRange || '₹ 25L - 1Cr'}</p>
                  </div>
                </div>

                {/* Sub-tier hierarchy details */}
                {(inspectCandidate.parliamentaryConstituency || inspectCandidate.assemblyConstituency || inspectCandidate.district || inspectCandidate.municipalBody || inspectCandidate.ward || inspectCandidate.block) && (
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200/80 space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Geographical Hierarchy breakdown:</span>
                    <div className="flex flex-wrap gap-2 text-[11px] text-slate-700">
                      {inspectCandidate.parliamentaryConstituency && (
                        <span className="bg-slate-100 px-2 py-0.5 rounded">PC: <strong>{inspectCandidate.parliamentaryConstituency}</strong></span>
                      )}
                      {inspectCandidate.assemblyConstituency && (
                        <span className="bg-slate-100 px-2 py-0.5 rounded">AC: <strong>{inspectCandidate.assemblyConstituency}</strong></span>
                      )}
                      {inspectCandidate.district && (
                        <span className="bg-slate-100 px-2 py-0.5 rounded">District: <strong>{inspectCandidate.district}</strong></span>
                      )}
                      {inspectCandidate.municipalBody && (
                        <span className="bg-slate-100 px-2 py-0.5 rounded">Body: <strong>{inspectCandidate.municipalBody}</strong></span>
                      )}
                      {inspectCandidate.ward && (
                        <span className="bg-slate-100 px-2 py-0.5 rounded">Ward: <strong>{inspectCandidate.ward}</strong></span>
                      )}
                      {inspectCandidate.block && (
                        <span className="bg-slate-100 px-2 py-0.5 rounded">Block: <strong>{inspectCandidate.block}</strong></span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Campaign Services Requested */}
              {inspectCandidate.selectedServices && inspectCandidate.selectedServices.length > 0 && (
                <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-2xl space-y-1.5">
                  <p className="font-bold text-[11px] text-blue-900 flex items-center space-x-1.5">
                    <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                    <span>Requested Campaign Capabilities</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {inspectCandidate.selectedServices.map((srv, idx) => (
                      <span key={idx} className="bg-white border border-blue-200 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-lg shadow-2xs">
                        {srv}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes & Opponent Analysis */}
              {(inspectCandidate.mainIssue || inspectCandidate.opponent || inspectCandidate.notes) && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Candidate Notes & Focus:</span>
                  {inspectCandidate.mainIssue && (
                    <p className="text-[11px] text-slate-700"><strong>Key Focus Issue:</strong> {inspectCandidate.mainIssue}</p>
                  )}
                  {inspectCandidate.opponent && (
                    <p className="text-[11px] text-slate-700"><strong>Primary Opponent:</strong> {inspectCandidate.opponent}</p>
                  )}
                  {inspectCandidate.notes && (
                    <p className="text-[11px] text-slate-600 italic">"{inspectCandidate.notes}"</p>
                  )}
                </div>
              )}

              {/* Uploaded File Assets */}
              {inspectCandidate.uploadedAsset && (
                <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl flex items-center justify-between text-[11px]">
                  <div className="flex items-center space-x-2 text-emerald-900">
                    <Paperclip className="w-4 h-4 text-emerald-600" />
                    <span className="font-bold">{inspectCandidate.uploadedAsset.name}</span>
                    <span className="text-emerald-700 text-[10px]">({inspectCandidate.uploadedAsset.sizeKb} KB)</span>
                  </div>
                  <span className="text-[10px] bg-white text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-200">Verified Attachment</span>
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setInspectCandidate(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                Close
              </button>
              {inspectCandidate.status === 'pending_approval' && (
                <>
                  <button
                    onClick={() => {
                      setShowRejectModal(inspectCandidate);
                      setInspectCandidate(null);
                    }}
                    className="px-4 py-2 bg-rose-50 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl hover:bg-rose-100 cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => {
                      handleApprove(inspectCandidate);
                      setInspectCandidate(null);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center space-x-1 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Approve & Grant War Room</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2 text-rose-600 font-bold">
                <UserX className="w-5 h-5" />
                <span>Reject Candidate Registration</span>
              </div>
              <button onClick={() => setShowRejectModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600">
                You are about to reject the registration for <strong>{showRejectModal.name}</strong> ({showRejectModal.email}).
              </p>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Rejection Reason (included in notification):</label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. Incomplete nomination documents, duplicate constituency claim, or unverified phone number..."
                  rows={3}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-rose-500 focus:outline-hidden font-medium"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setShowRejectModal(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReject(showRejectModal)}
                className="px-4 py-2 bg-rose-600 text-white font-bold text-xs rounded-xl hover:bg-rose-700 shadow-xs"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Email Preview Modal after Approval */}
      {emailPreviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2 text-emerald-600 font-bold">
                <CheckCircle2 className="w-5 h-5" />
                <span>SuperAdmin Approval Email Dispatched</span>
              </div>
              <button onClick={() => setEmailPreviewModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-bold">To:</span>
                  <span className="font-mono text-slate-800">{emailPreviewModal.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-bold">Candidate:</span>
                  <span className="font-bold text-slate-900">{emailPreviewModal.candidate?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-bold">Subject:</span>
                  <span className="font-medium text-slate-700 truncate max-w-[280px]">{emailPreviewModal.subject}</span>
                </div>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 space-y-1">
                <p className="font-bold text-[11px]">Clearance Message Body Preview:</p>
                <p className="text-[11px] leading-relaxed text-emerald-800">
                  "Congratulations {emailPreviewModal.candidate?.name}! Your candidate onboarding credentials for {emailPreviewModal.candidate?.constituency || 'your constituency'} have been verified and approved by SuperAdmin HQ. You may now log in to access your full campaign war room, analytics dashboard, and booth intelligence tools."
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setEmailPreviewModal(null)}
                className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-xs hover:bg-emerald-700 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CandidateApprovalsQueue;

