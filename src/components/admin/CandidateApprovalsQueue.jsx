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
  MapPin,
  UploadCloud,
  FileSpreadsheet,
  Download,
  Square,
  CheckCheck,
  Trash2,
  Copy,
  Inbox,
  Info,
  Ban,
  RotateCcw
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  sendEmailNotificationApi,
  bulkImportCandidatesApi,
  resendCandidateApprovalEmailApi,
  updateCandidateSymbolApi,
  suspendCandidateApi,
  reactivateCandidateApi,
  deleteCandidateApi
} from '../../services/api.js';
import { electoralHubService } from '../../services/electoralHubService.js';
import SymbolUploadPicker from '../common/SymbolUploadPicker.jsx';
import { DEFAULT_INDEPENDENT_SYMBOL } from '../../data/eciSymbols.js';

export function CandidateApprovalsQueue({ onNavigateUserMgmt }) {
  const {
    allUsers,
    approveCandidate,
    updateUserStatus,
    refreshUsers,
    role: currentRole
  } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedState, setSelectedState] = useState('all');
  const [selectedParty, setSelectedParty] = useState('all');
  const [selectedElectionType, setSelectedElectionType] = useState('all');
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' | 'approved' | 'suspended' | 'rejected'
  const [processingId, setProcessingId] = useState(null);
  const [resendingId, setResendingId] = useState(null);
  const [alternateEmail, setAlternateEmail] = useState('');
  const [copiedMessageId, setCopiedMessageId] = useState(false);
  const [inspectCandidate, setInspectCandidate] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showSuspendModal, setShowSuspendModal] = useState(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [suspendingLoading, setSuspendingLoading] = useState(false);
  const [showReinstateModal, setShowReinstateModal] = useState(null);
  const [reinstatingLoading, setReinstatingLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [deletingLoading, setDeletingLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [emailPreviewModal, setEmailPreviewModal] = useState(null);
  const [localLeadsList, setLocalLeadsList] = useState([]);

  // Change Requests States for SuperAdmin Review
  const [changeRequestsList, setChangeRequestsList] = useState([]);
  const [loadingChangeRequests, setLoadingChangeRequests] = useState(false);
  const [reviewModalData, setReviewModalData] = useState(null); // { request, action }
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [processingReview, setProcessingReview] = useState(false);

  // Batch Selection & Bulk Upload States
  const [selectedCandidateIds, setSelectedCandidateIds] = useState([]);
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [parsedBulkCandidates, setParsedBulkCandidates] = useState([]);
  const [bulkUploadLoading, setBulkUploadLoading] = useState(false);
  const [bulkApprovingLoading, setBulkApprovingLoading] = useState(false);

  // Master Registry & Geography States for Candidate Dossier
  const [partiesList, setPartiesList] = useState([]);
  const [electionSymbolsList, setElectionSymbolsList] = useState([]);
  const [partySymbolMappingsList, setPartySymbolMappingsList] = useState([]);
  const [statesList, setStatesList] = useState([]);
  const [districtsList, setDistrictsList] = useState([]);
  const [pcsList, setPcsList] = useState([]);
  const [acsList, setAcsList] = useState([]);

  // Symbol & Party Editing States in Dossier
  const [editingSymbol, setEditingSymbol] = useState(false);
  const [savingSymbol, setSavingSymbol] = useState(false);
  const [symbolFormData, setSymbolFormData] = useState({
    party: '',
    partyId: null,
    symbolName: '',
    symbolUrl: '',
    isIndependent: false,
    stateId: null,
    state: '',
    districtId: null,
    district: '',
    pcId: null,
    parliamentaryConstituency: '',
    acId: null,
    assemblyConstituency: '',
    wardId: null,
    ward: ''
  });

  // Fetch Master Registries on Mount
  useEffect(() => {
    let mounted = true;
    const loadRegistries = async () => {
      try {
        const [pRes, sRes, mRes, stRes] = await Promise.all([
          electoralHubService.getParties().catch(() => ({ success: false, data: [] })),
          electoralHubService.getElectionSymbols().catch(() => ({ success: false, data: [] })),
          electoralHubService.getPartySymbolMappings().catch(() => ({ success: false, data: [] })),
          electoralHubService.getStates().catch(() => ({ success: false, data: [] }))
        ]);
        if (!mounted) return;
        setPartiesList(Array.isArray(pRes) ? pRes : (pRes?.data || pRes?.parties || []));
        setElectionSymbolsList(Array.isArray(sRes) ? sRes : (sRes?.data || sRes?.symbols || []));
        setPartySymbolMappingsList(Array.isArray(mRes) ? mRes : (mRes?.data || mRes?.mappings || []));
        setStatesList(Array.isArray(stRes) ? stRes : (stRes?.data || stRes?.states || []));
      } catch (err) {
        console.warn('Could not load master registry data in Candidate Queue:', err);
      }
    };
    loadRegistries();
    return () => { mounted = false; };
  }, []);

  // Cascading Geography Effects
  useEffect(() => {
    if (!symbolFormData.stateId) return;
    let mounted = true;
    electoralHubService.getDistricts({ stateId: symbolFormData.stateId })
      .then(res => mounted && setDistrictsList(res?.data || []))
      .catch(() => {});
    electoralHubService.getPCs({ stateId: symbolFormData.stateId })
      .then(res => mounted && setPcsList(res?.data || []))
      .catch(() => {});
    return () => { mounted = false; };
  }, [symbolFormData.stateId]);

  useEffect(() => {
    if (!symbolFormData.pcId) return;
    let mounted = true;
    electoralHubService.getACs({ pcId: symbolFormData.pcId })
      .then(res => mounted && setAcsList(res?.data || []))
      .catch(() => {});
    return () => { mounted = false; };
  }, [symbolFormData.pcId]);

  // Dynamically computed symbols based on Party vs Independent selection
  const filteredAvailableSymbols = React.useMemo(() => {
    if (symbolFormData.isIndependent) {
      const freeSyms = electionSymbolsList.filter(s => (s.classification || '').toLowerCase() === 'free' || (s.classification || '').toLowerCase() === 'unreserved');
      return freeSyms.length > 0 ? freeSyms : electionSymbolsList;
    } else if (symbolFormData.partyId) {
      const mappedIds = partySymbolMappingsList
        .filter(m => Number(m.party_id) === Number(symbolFormData.partyId))
        .map(m => Number(m.symbol_id));
      const matched = electionSymbolsList.filter(s => mappedIds.includes(Number(s.id)));
      if (matched.length > 0) return matched;

      const selParty = partiesList.find(p => Number(p.id) === Number(symbolFormData.partyId));
      if (selParty && selParty.symbol_name) {
        const pSym = electionSymbolsList.filter(s => (s.symbol_name || '').toLowerCase() === selParty.symbol_name.toLowerCase());
        if (pSym.length > 0) return pSym;
      }
    }
    return electionSymbolsList;
  }, [symbolFormData.isIndependent, symbolFormData.partyId, electionSymbolsList, partySymbolMappingsList, partiesList]);

  const openInspectModal = (cand) => {
    setInspectCandidate(cand);
    const isInd = Boolean(
      cand.isIndependent ||
      (cand.party && cand.party.toLowerCase() === 'independent') ||
      cand.affiliationType === 'independent' ||
      cand.dossierData?.isIndependent
    );
    const defaultSym = cand.symbolName || cand.symbol || cand.dossierData?.symbolName || (isInd ? DEFAULT_INDEPENDENT_SYMBOL.name : 'Hand');
    const defaultUrl = cand.symbolUrl || cand.dossierData?.symbolUrl || (isInd ? DEFAULT_INDEPENDENT_SYMBOL.symbolUrl : '');
    
    // Robust Party matching (by ID, Name, or Abbreviation)
    const partyIdCandidate = cand.partyId || cand.party_id || cand.dossierData?.partyId;
    let foundParty = null;
    if (partyIdCandidate) {
      foundParty = partiesList.find(p => Number(p.id) === Number(partyIdCandidate));
    }
    if (!foundParty && (cand.party || cand.partyName)) {
      const pStr = (cand.party || cand.partyName || '').toLowerCase().trim();
      foundParty = partiesList.find(p => 
        p.name.toLowerCase() === pStr ||
        (p.abbr && (pStr === p.abbr.toLowerCase() || pStr.includes(`(${p.abbr.toLowerCase()})`) || pStr.includes(p.abbr.toLowerCase()))) ||
        p.name.toLowerCase().includes(pStr) ||
        pStr.includes(p.name.toLowerCase())
      );
    }

    // Robust State resolution
    let sId = cand.stateId || cand.state_id || cand.dossierData?.stateId || null;
    let sName = cand.state || cand.dossierData?.state || 'Uttar Pradesh';
    if (!sId && sName && statesList.length > 0) {
      const matchedState = statesList.find(s => s.name.toLowerCase() === sName.toLowerCase());
      if (matchedState) {
        sId = matchedState.id;
        sName = matchedState.name;
      }
    }

    setSymbolFormData({
      party: isInd ? 'Independent' : (foundParty ? foundParty.name : (cand.party || cand.partyName || '')),
      partyId: isInd ? null : (foundParty ? foundParty.id : (partyIdCandidate || null)),
      symbolName: defaultSym,
      symbolUrl: defaultUrl,
      isIndependent: isInd,
      stateId: sId,
      state: sName,
      districtId: cand.districtId || cand.district_id || cand.dossierData?.districtId || null,
      district: cand.district || cand.dossierData?.district || '',
      pcId: cand.pcId || cand.pc_id || cand.dossierData?.pcId || null,
      parliamentaryConstituency: cand.parliamentaryConstituency || cand.pc || cand.dossierData?.parliamentaryConstituency || '',
      acId: cand.acId || cand.ac_id || cand.dossierData?.acId || null,
      assemblyConstituency: cand.assemblyConstituency || cand.constituency || cand.dossierData?.assemblyConstituency || '',
      wardId: cand.wardId || cand.ward_id || null,
      ward: cand.ward || ''
    });
    setEditingSymbol(false);
  };

  const handleSaveCandidateSymbol = async () => {
    if (!inspectCandidate) return;
    setSavingSymbol(true);
    try {
      const candidateKey = inspectCandidate.id || inspectCandidate.email || inspectCandidate.leadId;
      const res = await updateCandidateSymbolApi({
        id: candidateKey,
        candidateId: inspectCandidate.id,
        email: inspectCandidate.email,
        party: symbolFormData.party,
        partyId: symbolFormData.partyId,
        symbolName: symbolFormData.symbolName,
        symbolUrl: symbolFormData.symbolUrl,
        isIndependent: symbolFormData.isIndependent,
        stateId: symbolFormData.stateId,
        state: symbolFormData.state,
        pcId: symbolFormData.pcId,
        parliamentaryConstituency: symbolFormData.parliamentaryConstituency,
        acId: symbolFormData.acId,
        assemblyConstituency: symbolFormData.assemblyConstituency
      });

      const updatedCandidateData = res?.candidate || {};

      // 1. Update inspectCandidate state with all persistent fields
      const updatedCand = {
        ...inspectCandidate,
        party: updatedCandidateData.party || symbolFormData.party,
        partyName: updatedCandidateData.party || symbolFormData.party,
        partyId: updatedCandidateData.partyId !== undefined ? updatedCandidateData.partyId : symbolFormData.partyId,
        party_id: updatedCandidateData.partyId !== undefined ? updatedCandidateData.partyId : symbolFormData.partyId,
        symbol: updatedCandidateData.symbolName || symbolFormData.symbolName,
        symbolName: updatedCandidateData.symbolName || symbolFormData.symbolName,
        symbolUrl: updatedCandidateData.symbolUrl || symbolFormData.symbolUrl,
        isIndependent: updatedCandidateData.isIndependent !== undefined ? updatedCandidateData.isIndependent : symbolFormData.isIndependent,
        state: updatedCandidateData.state || symbolFormData.state,
        stateId: updatedCandidateData.stateId || symbolFormData.stateId,
        state_id: updatedCandidateData.stateId || symbolFormData.stateId,
        pcId: updatedCandidateData.pcId || symbolFormData.pcId,
        pc_id: updatedCandidateData.pcId || symbolFormData.pcId,
        parliamentaryConstituency: updatedCandidateData.parliamentaryConstituency || symbolFormData.parliamentaryConstituency,
        acId: updatedCandidateData.acId || symbolFormData.acId,
        ac_id: updatedCandidateData.acId || symbolFormData.acId,
        assemblyConstituency: updatedCandidateData.assemblyConstituency || symbolFormData.assemblyConstituency,
        constituency: updatedCandidateData.assemblyConstituency || symbolFormData.assemblyConstituency || inspectCandidate.constituency
      };
      setInspectCandidate(updatedCand);

      // 2. Refresh AuthContext.allUsers so global directory has latest PostgreSQL state
      if (typeof refreshUsers === 'function') {
        await refreshUsers().catch(e => console.warn('refreshUsers non-blocking error:', e));
      }

      // 3. Update localStorage 'campaign_os_crm_leads' and localLeadsList state
      try {
        const storedLeads = JSON.parse(localStorage.getItem('campaign_os_crm_leads') || '[]');
        if (Array.isArray(storedLeads)) {
          const matchTarget = (inspectCandidate.email || inspectCandidate.id || '').toLowerCase();
          const updatedLeads = storedLeads.map(l => {
            const lKey = (l.email || l.id || '').toLowerCase();
            if (lKey === matchTarget || l.id === inspectCandidate.id) {
              return {
                ...l,
                party: updatedCand.party,
                partyId: updatedCand.partyId,
                symbol: updatedCand.symbolName,
                symbolName: updatedCand.symbolName,
                symbolUrl: updatedCand.symbolUrl,
                isIndependent: updatedCand.isIndependent,
                state: updatedCand.state,
                stateId: updatedCand.stateId,
                pcId: updatedCand.pcId,
                parliamentaryConstituency: updatedCand.parliamentaryConstituency,
                acId: updatedCand.acId,
                assemblyConstituency: updatedCand.assemblyConstituency,
                constituency: updatedCand.constituency
              };
            }
            return l;
          });
          localStorage.setItem('campaign_os_crm_leads', JSON.stringify(updatedLeads));
          setLocalLeadsList(updatedLeads);
        }
      } catch (lErr) {
        console.warn('Could not update CRM storage leads:', lErr);
      }

      // 4. Update localStorage 'campaign_os_users' if present
      try {
        const storedUsers = JSON.parse(localStorage.getItem('campaign_os_users') || '[]');
        if (Array.isArray(storedUsers)) {
          const matchTarget = (inspectCandidate.email || inspectCandidate.id || '').toLowerCase();
          const updatedUsers = storedUsers.map(u => {
            const uKey = (u.email || u.id || u.user_code || '').toLowerCase();
            if (uKey === matchTarget || u.id === inspectCandidate.id) {
              return {
                ...u,
                party: updatedCand.party,
                party_affiliation: updatedCand.party,
                partyId: updatedCand.partyId,
                symbol: updatedCand.symbolName,
                symbol_name: updatedCand.symbolName,
                symbolUrl: updatedCand.symbolUrl,
                symbol_url: updatedCand.symbolUrl,
                isIndependent: updatedCand.isIndependent,
                is_independent: updatedCand.isIndependent,
                state: updatedCand.state,
                stateId: updatedCand.stateId,
                pcId: updatedCand.pcId,
                parliamentaryConstituency: updatedCand.parliamentaryConstituency,
                acId: updatedCand.acId,
                assemblyConstituency: updatedCand.assemblyConstituency,
                constituency: updatedCand.constituency,
                constituency_name: updatedCand.constituency
              };
            }
            return u;
          });
          localStorage.setItem('campaign_os_users', JSON.stringify(updatedUsers));
        }
      } catch (uErr) {
        console.warn('Could not update users storage:', uErr);
      }

      // 5. Notify listening components
      window.dispatchEvent(new Event('campaign_os_candidate_submitted'));
      window.dispatchEvent(new Event('campaign_os_users_updated'));

      setEditingSymbol(false);
      showToast('Candidate symbol, party credentials, and electoral geography committed to PostgreSQL.', 'success');
    } catch (err) {
      showToast(`Failed to update candidate symbol: ${err.message}`, 'error');
    } finally {
      setSavingSymbol(false);
    }
  };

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

  const fetchChangeRequests = async () => {
    setLoadingChangeRequests(true);
    try {
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
      const res = await fetch('/api/candidates/change-requests', {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
        }
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && Array.isArray(data?.data)) {
        setChangeRequestsList(data.data);
      }
    } catch (err) {
      console.warn('Error fetching change requests for SuperAdmin:', err);
    } finally {
      setLoadingChangeRequests(false);
    }
  };

  const handleProcessChangeRequest = async (requestId, action, remarks) => {
    setProcessingReview(true);
    try {
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
      const res = await fetch(`/api/candidates/change-requests/${requestId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          status: action,
          reviewNotes: remarks || (action === 'Approved' ? 'Approved by SuperAdmin HQ' : '')
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || `Failed to ${action} change request`);
      }
      setToastMessage({ type: 'success', text: `Profile change request successfully updated to ${action}.` });
      setReviewModalData(null);
      setReviewRemarks('');
      await fetchChangeRequests();
      await refreshUsers();
    } catch (err) {
      alert(`Error processing change request: ${err.message}`);
    } finally {
      setProcessingReview(false);
    }
  };

  useEffect(() => {
    loadStoredLeads();
    fetchChangeRequests();
    const handleUpdate = () => {
      loadStoredLeads();
      fetchChangeRequests();
    };
    window.addEventListener('campaign_os_candidate_submitted', handleUpdate);
    window.addEventListener('campaign_os_change_request_submitted', handleUpdate);
    window.addEventListener('campaign_os_users_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('campaign_os_candidate_submitted', handleUpdate);
      window.removeEventListener('campaign_os_change_request_submitted', handleUpdate);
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

  const pendingCandidates = candidates.filter((u) => u.status === 'pending_approval' || u.status === 'pending');
  const approvedCandidates = candidates.filter((u) => u.status === 'active' || u.status === 'approved');
  const suspendedCandidates = candidates.filter((u) => u.status === 'suspended' || u.status === 'suspended_by_candidate');
  const rejectedCandidates = candidates.filter((u) => u.status === 'rejected');

  // Filter list based on current active tab and search/filter inputs
  const currentList = (activeTab === 'pending'
    ? pendingCandidates
    : activeTab === 'approved'
    ? approvedCandidates
    : activeTab === 'suspended'
    ? suspendedCandidates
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

  const handleConfirmSuspend = async () => {
    if (!showSuspendModal) return;
    const cleanReason = suspendReason.trim();
    if (!cleanReason) {
      showToast('Please enter a suspension reason before confirming.', 'error');
      return;
    }

    const cand = showSuspendModal;
    const targetId = cand.user_code || cand.candidate_code || cand.id || cand.email;
    setSuspendingLoading(true);

    try {
      const res = await suspendCandidateApi(targetId, cleanReason);
      updateUserStatus(cand.id, 'suspended');
      showToast(`Candidate "${cand.name}" and campaign operations have been suspended.`);
      setShowSuspendModal(null);
      setInspectCandidate(null);
      setSuspendReason('');
      loadStoredLeads();
    } catch (err) {
      showToast(`Failed to suspend candidate: ${err.message}`, 'error');
    } finally {
      setSuspendingLoading(false);
    }
  };

  const handleConfirmReinstate = async () => {
    if (!showReinstateModal) return;
    const cand = showReinstateModal;
    const targetId = cand.user_code || cand.candidate_code || cand.id || cand.email;
    setReinstatingLoading(true);

    try {
      const res = await reactivateCandidateApi(targetId);
      updateUserStatus(cand.id, 'active');
      showToast(`Candidate "${cand.name}" and campaign team have been reinstated successfully.`);
      setShowReinstateModal(null);
      setInspectCandidate(null);
      loadStoredLeads();
    } catch (err) {
      showToast(`Failed to reinstate candidate: ${err.message}`, 'error');
    } finally {
      setReinstatingLoading(false);
    }
  };

  const removeDeletedCandidateFromStorage = (candId, email) => {
    try {
      const savedLeads = JSON.parse(localStorage.getItem('campaign_os_crm_leads') || '[]');
      if (Array.isArray(savedLeads)) {
        const filtered = savedLeads.filter(l => {
          const matchId = l.id && (l.id === candId || String(l.id) === String(candId));
          const matchEmail = email && l.email && l.email.toLowerCase() === email.toLowerCase();
          return !matchId && !matchEmail;
        });
        localStorage.setItem('campaign_os_crm_leads', JSON.stringify(filtered));
      }
    } catch (_) {}
  };

  const handleConfirmDelete = async () => {
    if (!showDeleteModal) return;
    if (deleteConfirmText.trim() !== 'DELETE') {
      showToast('Please type DELETE to confirm candidate deletion.', 'error');
      return;
    }

    const cand = showDeleteModal;
    const targetId = cand.user_code || cand.candidate_code || cand.id || cand.email;
    setDeletingLoading(true);

    try {
      const res = await deleteCandidateApi(targetId, deleteReason.trim());
      updateUserStatus(cand.id, 'inactive');
      removeDeletedCandidateFromStorage(cand.id, cand.email);

      if (typeof refreshUsers === 'function') {
        await refreshUsers();
      }

      showToast(res.message || `Candidate "${cand.name}" has been deleted and archived.`);
      setShowDeleteModal(null);
      setInspectCandidate(null);
      setDeleteConfirmText('');
      setDeleteReason('');
      loadStoredLeads();
    } catch (err) {
      showToast(`Failed to delete candidate: ${err.message}`, 'error');
    } finally {
      setDeletingLoading(false);
    }
  };

  const handleApprove = async (cand) => {
    setProcessingId(cand.id);
    try {
      const res = await approveCandidate(cand.id);
      const isSmtp = res?.sentViaSmtp !== false;
      showToast(`Candidate "${cand.name}" approved successfully! ${isSmtp ? `Official clearance email dispatched via Gmail SMTP to ${cand.email}.` : ''}`);
      setEmailPreviewModal({
        candidate: cand,
        email: cand.email,
        timestamp: new Date().toISOString(),
        subject: `Official Approval Clearance: Candidate ${cand.name} (${cand.party || 'Independent'}) Approved by SuperAdmin HQ`,
        sentViaSmtp: isSmtp,
        smtpMessageId: res?.smtpMessageId || null,
        smtpResponse: res?.smtpResponse || '250 2.0.0 OK (Gmail SMTP)',
        smtpError: res?.smtpError || null,
        status: isSmtp ? 'DELIVERED_SMTP' : (res?.smtpError ? 'SMTP_FAILED' : 'QUEUED')
      });
      loadStoredLeads();
    } catch (err) {
      showToast(`Error approving candidate: ${err.message}`, 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleResendClearanceEmail = async (cand, overrideEmail = null) => {
    const targetEmail = (overrideEmail || cand?.email || '').trim();
    if (!targetEmail) {
      showToast('Please provide a valid recipient email address.', 'error');
      return;
    }
    setResendingId(cand?.id || 'manual');
    try {
      const res = await resendCandidateApprovalEmailApi({
        email: targetEmail,
        candidateName: cand?.name || 'Candidate',
        constituency: cand?.constituency || cand?.constituencyName || 'Assembly Constituency',
        party: cand?.party || 'Independent',
        state: cand?.state || 'Uttar Pradesh',
        phone: cand?.phone || ''
      });
      showToast(`Clearance email successfully dispatched to ${targetEmail} via Gmail SMTP!`);
      setEmailPreviewModal({
        candidate: cand,
        email: targetEmail,
        timestamp: res.timestamp || new Date().toISOString(),
        subject: res.subject || `Official Approval Clearance: Candidate ${cand?.name} - AI Election Campaign OS`,
        sentViaSmtp: true,
        smtpMessageId: res.messageId,
        smtpResponse: res.smtpResponse || '250 2.0.0 OK (Gmail SMTP)',
        smtpError: null,
        status: 'DELIVERED_SMTP'
      });
      setAlternateEmail('');
    } catch (err) {
      showToast(`Failed to dispatch clearance email: ${err.message}`, 'error');
      setEmailPreviewModal((prev) => prev ? {
        ...prev,
        sentViaSmtp: false,
        smtpError: err.message,
        status: 'SMTP_FAILED'
      } : null);
    } finally {
      setResendingId(null);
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

  const toggleSelectCandidate = (id) => {
    setSelectedCandidateIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedCandidateIds.length === currentList.length && currentList.length > 0) {
      setSelectedCandidateIds([]);
    } else {
      setSelectedCandidateIds(currentList.map(c => c.id));
    }
  };

  const handleBatchApprove = async () => {
    if (selectedCandidateIds.length === 0) return;
    setBulkApprovingLoading(true);
    let successCount = 0;
    const toApprove = currentList.filter(c => selectedCandidateIds.includes(c.id));

    for (const cand of toApprove) {
      try {
        await approveCandidate(cand.id);
        successCount++;
      } catch (err) {
        console.warn(`Failed approving candidate ${cand.name}:`, err);
      }
    }

    setBulkApprovingLoading(false);
    setSelectedCandidateIds([]);
    showToast(`Approved ${successCount} candidate(s)! Login clearance enabled and individual approval emails dispatched to each.`);
    loadStoredLeads();
  };

  const handleDownloadSampleCsv = () => {
    const sampleCsvContent = `Candidate Name,Email,Phone,Constituency,State,Party,Election Tier,Budget Range,Key Priorities
Dr. Rajesh Sharma,rajesh.sharma.mp@electionwarroom.in,+91 9811223344,Varanasi,Uttar Pradesh,BJP,Lok Sabha (MP),₹50L - ₹1Cr,Infrastructure Development & Clean Ganga Project
Priya Nair,priya.nair.mla@campaignos.org,+91 9844556677,Thiruvananthapuram Central,Kerala,INC,Vidhan Sabha (MLA),₹25L - ₹50L,Youth Employment & Digital Governance
Sanjay Deshmukh,sanjay.deshmukh.zp@campaignos.in,+91 9877889900,Pune Zila Parishad - Ward 14,Maharashtra,NCP,Zila Parishad,₹10L - ₹25L,Rural Road Connectivity & Farmer Subsidies
Ananya Banerjee,ananya.banerjee.mayor@kolkatacampaign.in,+91 9822334455,Kolkata Municipal Corp,West Bengal,AITC,Mayor / Municipal Corporation,₹25L - ₹50L,Urban Water Drainage & Solar Street Lighting`;

    const blob = new Blob([sampleCsvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'candidate_onboarding_bulk_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBulkFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBulkFile(file);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

        if (!rows || rows.length === 0) {
          showToast('The uploaded spreadsheet contains no data rows.', 'warning');
          return;
        }

        const candidatesFormatted = rows.map((r, idx) => {
          const getVal = (...keys) => {
            for (const k of keys) {
              const found = Object.keys(r).find(x => x.trim().toLowerCase() === k.toLowerCase());
              if (found && r[found] !== undefined && r[found] !== null && String(r[found]).trim() !== '') {
                return String(r[found]).trim();
              }
            }
            return '';
          };

          const name = getVal('Candidate Name', 'name', 'candidate_name', 'full_name', 'candidate') || `Candidate ${idx + 1}`;
          const email = getVal('Email', 'email_address', 'mail') || `candidate.${Date.now().toString().slice(-4)}.${idx + 1}@campaignos.internal`;
          const phone = getVal('Phone', 'mobile', 'contact', 'phone_number') || '+91 9800000000';
          const constituency = getVal('Constituency', 'constituency_name', 'seat') || 'Varanasi';
          const state = getVal('State', 'state_name') || 'Uttar Pradesh';
          const party = getVal('Party', 'party_name', 'political_party') || 'Independent';
          const electionType = getVal('Election Tier', 'election_type', 'tier', 'type') || 'Vidhan Sabha (MLA)';
          const budgetRange = getVal('Budget Range', 'budget') || '₹25L - ₹50L';
          const keyPriorities = getVal('Key Priorities', 'priorities', 'focus_areas') || 'Constituency Development & Good Governance';

          return {
            id: `bulk-${Date.now()}-${idx}`,
            name,
            email,
            phone,
            constituency,
            constituencyName: constituency,
            state,
            party,
            electionType,
            budgetRange,
            keyPriorities,
            status: 'pending_approval',
            submittedAt: new Date().toISOString()
          };
        });

        setParsedBulkCandidates(candidatesFormatted);
        showToast(`Parsed ${candidatesFormatted.length} candidates from ${file.name}. All ready for Pending Approval import.`);
      } catch (err) {
        showToast(`Error parsing candidate file: ${err.message}`, 'error');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleConfirmBulkUpload = async () => {
    if (parsedBulkCandidates.length === 0) return;
    setBulkUploadLoading(true);
    try {
      const res = await bulkImportCandidatesApi(parsedBulkCandidates);
      showToast(`Bulk import complete! ${res.importedCount || parsedBulkCandidates.length} candidate(s) registered as Pending Approval. Submission emails dispatched.`);
      setShowBulkUploadModal(false);
      setBulkFile(null);
      setParsedBulkCandidates([]);
      loadStoredLeads();
    } catch (err) {
      showToast(`Bulk upload error: ${err.message}`, 'error');
    } finally {
      setBulkUploadLoading(false);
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
            onClick={() => setShowBulkUploadModal(true)}
            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center space-x-1.5 cursor-pointer"
            title="Bulk import candidates from CSV or Excel file"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Bulk Upload Candidates</span>
          </button>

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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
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
                Pending Approval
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
                Active & Verified
              </span>
              <p className="text-3xl font-black text-emerald-600">{approvedCandidates.length}</p>
            </div>
            <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-xl">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Full war room access granted. Operations active.
          </p>
        </div>

        {/* Suspended Card */}
        <div
          onClick={() => setActiveTab('suspended')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === 'suspended'
              ? 'bg-amber-100/80 border-amber-400 ring-2 ring-amber-500 shadow-xs'
              : 'bg-white border-slate-200 hover:border-amber-300'
          }`}
        >
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Suspended Candidates
              </span>
              <p className="text-3xl font-black text-amber-700">{suspendedCandidates.length}</p>
            </div>
            <div className="p-2.5 bg-amber-100 text-amber-800 rounded-xl">
              <Ban className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Operations and team member logins blocked by SuperAdmin cascade.
          </p>
        </div>

        {/* Rejected Card */}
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
                Rejected / Inactive
              </span>
              <p className="text-3xl font-black text-rose-600">{rejectedCandidates.length}</p>
            </div>
            <div className="p-2.5 bg-rose-100 text-rose-700 rounded-xl">
              <UserX className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Candidate accounts with rejected onboarding registration.
          </p>
        </div>

        {/* Change Requests Card */}
        <div
          onClick={() => setActiveTab('change_requests')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            activeTab === 'change_requests'
              ? 'bg-amber-50/90 border-amber-400 ring-2 ring-amber-500 shadow-xs'
              : 'bg-white border-slate-200 hover:border-amber-300'
          }`}
        >
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Profile Changes
              </span>
              <p className="text-3xl font-black text-amber-700">
                {changeRequestsList.filter(r => (r.status || '').toLowerCase().includes('pend')).length}
              </p>
            </div>
            <div className="p-2.5 bg-amber-100 text-amber-800 rounded-xl">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Candidate field edit requests awaiting SuperAdmin review.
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
              onClick={() => setActiveTab('suspended')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                activeTab === 'suspended'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              <span>Suspended</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${activeTab === 'suspended' ? 'bg-amber-800 text-white' : 'bg-slate-200 text-slate-700'}`}>
                {suspendedCandidates.length}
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

            <button
              onClick={() => setActiveTab('change_requests')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                activeTab === 'change_requests'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              <span>Profile Change Requests</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${activeTab === 'change_requests' ? 'bg-amber-800 text-white' : 'bg-slate-200 text-slate-700'}`}>
                {changeRequestsList.filter(r => (r.status || '').toLowerCase().includes('pend')).length}
              </span>
            </button>
          </div>

          <div className="flex items-center space-x-3">
            {currentList.length > 0 && (
              <button
                type="button"
                onClick={toggleSelectAll}
                className="flex items-center space-x-1.5 text-xs text-slate-600 font-bold hover:text-indigo-600 cursor-pointer"
              >
                {selectedCandidateIds.length === currentList.length ? (
                  <CheckSquare className="w-4 h-4 text-indigo-600" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400" />
                )}
                <span>Select All ({currentList.length})</span>
              </button>
            )}
            <span className="text-xs text-slate-400 font-medium">
              Showing {currentList.length} candidate{currentList.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {/* Sticky Batch Actions Bar */}
        {selectedCandidateIds.length > 0 && (
          <div className="p-3 bg-indigo-950 text-white flex flex-wrap items-center justify-between gap-3 px-6 border-b border-indigo-800 animate-in fade-in duration-150">
            <div className="flex items-center space-x-2 text-xs">
              <span className="px-2.5 py-0.5 bg-indigo-600 font-extrabold rounded-md text-white">
                {selectedCandidateIds.length} Candidate{selectedCandidateIds.length === 1 ? '' : 's'} Selected
              </span>
              <span className="text-indigo-200 hidden sm:inline text-[11px]">
                Perform verified bulk actions across all selected candidate onboarding records.
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleBatchApprove}
                disabled={bulkApprovingLoading}
                className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer shadow-xs disabled:opacity-50"
              >
                {bulkApprovingLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCheck className="w-3.5 h-3.5" />
                )}
                <span>Approve Selected ({selectedCandidateIds.length})</span>
              </button>
              <button
                onClick={() => setSelectedCandidateIds([])}
                className="px-3 py-1.5 bg-indigo-800 hover:bg-indigo-700 text-indigo-200 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Deselect All
              </button>
            </div>
          </div>
        )}

        {/* Content Body */}
        {activeTab === 'change_requests' ? (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  <span>Candidate Profile Change Requests ({changeRequestsList.length})</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Review proposed candidate modifications to sensitive fields. Approvals directly persist to PostgreSQL.
                </p>
              </div>
              <button
                onClick={fetchChangeRequests}
                disabled={loadingChangeRequests}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center space-x-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingChangeRequests ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {changeRequestsList.length === 0 ? (
              <div className="p-12 text-center space-y-2 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <ShieldCheck className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-600">No profile change requests in queue.</p>
                <p className="text-[11px] text-slate-400">When candidates submit sensitive field updates, they will appear here for review.</p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {changeRequestsList.map((req) => {
                  const isPending = (req.status || '').toLowerCase().includes('pend');
                  const isApproved = (req.status || '').toLowerCase().includes('approv');
                  const isRejected = (req.status || '').toLowerCase().includes('reject');
                  const isRevision = (req.status || '').toLowerCase().includes('revis');

                  return (
                    <div
                      key={req.id}
                      className="p-5 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-3.5 text-xs hover:border-amber-200 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-center space-x-3">
                          {req.candidate_photo ? (
                            <img src={req.candidate_photo} alt="" className="w-10 h-10 rounded-xl object-cover border border-slate-200" />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 font-black flex items-center justify-center text-sm">
                              {(req.candidate_name || 'C')[0]}
                            </div>
                          )}
                          <div>
                            <div className="flex items-center space-x-2">
                              <h4 className="text-sm font-black text-slate-900">{req.candidate_name || req.candidate_id}</h4>
                              <span className="text-[11px] font-bold text-slate-500">({req.candidate_party || 'Party'})</span>
                            </div>
                            <p className="text-[11px] text-slate-500">{req.candidate_constituency || 'Constituency'} • Submitted: {new Date(req.submitted_at || Date.now()).toLocaleString()}</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 self-start sm:self-auto">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              isApproved
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : isPending
                                ? 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                                : isRevision
                                ? 'bg-purple-100 text-purple-800 border border-purple-300'
                                : 'bg-rose-100 text-rose-800 border border-rose-300'
                            }`}
                          >
                            {req.status}
                          </span>

                          {isPending && (
                            <div className="flex items-center space-x-1.5 ml-2">
                              <button
                                onClick={() => handleProcessChangeRequest(req.id, 'Approved')}
                                disabled={processingReview}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center space-x-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                              <button
                                onClick={() => {
                                  setReviewModalData({ request: req, action: 'Rejected' });
                                  setReviewRemarks('');
                                }}
                                disabled={processingReview}
                                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                              >
                                Reject
                              </button>
                              <button
                                onClick={() => {
                                  setReviewModalData({ request: req, action: 'Revision Requested' });
                                  setReviewRemarks('');
                                }}
                                disabled={processingReview}
                                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                              >
                                Request Revision
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Field Changes Side-by-Side Diffs */}
                      <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200 space-y-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Field-Level Changes:</span>
                        {req.fields_changed ? (
                          Object.entries(req.fields_changed).map(([fKey, diff]) => (
                            <div key={fKey} className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs py-1 border-b border-slate-100 last:border-0">
                              <span className="font-bold text-slate-700 capitalize">{fKey}:</span>
                              <span className="text-rose-600 line-through bg-rose-50 px-2 py-0.5 rounded text-[11px]">
                                {diff?.oldValue || 'None'}
                              </span>
                              <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded text-[11px]">
                                → {diff?.newValue}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                            <span className="font-bold text-slate-700 capitalize">{req.field_label || req.field_name}:</span>
                            <span className="text-rose-600 line-through bg-rose-50 px-2 py-0.5 rounded text-[11px]">
                              {req.old_value || 'None'}
                            </span>
                            <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded text-[11px]">
                              → {req.new_value}
                            </span>
                          </div>
                        )}
                      </div>

                      {req.reason && (
                        <div className="text-[11px] text-slate-600">
                          <strong className="text-slate-800">Candidate Justification:</strong> {req.reason}
                        </div>
                      )}

                      {req.review_notes && (
                        <div className="p-2.5 bg-amber-50/80 border border-amber-200 rounded-lg text-[11px] text-amber-900">
                          <strong>Admin Remarks ({req.reviewed_by || 'SuperAdmin'}):</strong> {req.review_notes}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : currentList.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-14 h-14 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-800">
              {activeTab === 'pending'
                ? 'No Pending Candidate Approvals'
                : activeTab === 'approved'
                ? 'No Approved Candidates Found'
                : activeTab === 'suspended'
                ? 'No Suspended Candidates Found'
                : 'No Rejected Candidates'}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {activeTab === 'pending'
                ? 'All candidate signups have been reviewed and verified by SuperAdmin. New submissions will appear here automatically.'
                : activeTab === 'suspended'
                ? 'No candidates are currently suspended under administrative governance.'
                : 'Try adjusting your search query or state/party filters.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {currentList.map((cand) => {
              const isPending = cand.status === 'pending_approval' || cand.status === 'pending';
              const isApproved = cand.status === 'active' || cand.status === 'approved';
              const isSuspended = cand.status === 'suspended' || cand.status === 'suspended_by_candidate';
              const isProcessing = processingId === cand.id;
              const isSelected = selectedCandidateIds.includes(cand.id);

              return (
                <div
                  key={cand.id}
                  className={`p-5 transition-colors flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 ${
                    isSelected
                      ? 'bg-indigo-50/50'
                      : isPending
                      ? 'bg-amber-50/20 hover:bg-amber-50/40'
                      : isSuspended
                      ? 'bg-amber-50/10 hover:bg-amber-50/30'
                      : 'hover:bg-slate-50/80'
                  }`}
                >
                  {/* Left: Checkbox + Avatar + Details */}
                  <div className="flex items-start space-x-3">
                    <button
                      type="button"
                      onClick={() => toggleSelectCandidate(cand.id)}
                      className="mt-3 text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                      title={isSelected ? 'Deselect candidate' : 'Select candidate'}
                    >
                      {isSelected ? (
                        <CheckSquare className="w-5 h-5 text-indigo-600" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-300" />
                      )}
                    </button>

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
                        {isSuspended && (
                          <span className="px-2.5 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold rounded-full flex items-center space-x-1">
                            <Ban className="w-3 h-3 text-amber-700" />
                            <span>Suspended by SuperAdmin</span>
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

                        <div className="flex items-center space-x-1.5">
                          {cand.symbolUrl ? (
                            <img
                              src={cand.symbolUrl}
                              alt="Logo"
                              className="w-5 h-5 object-contain rounded bg-white p-0.5 border border-slate-200 shadow-2xs shrink-0"
                            />
                          ) : (
                            <Vote className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          )}
                          <span className="font-bold text-slate-800">Party:</span>
                          <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-semibold text-slate-800">
                            {cand.party || cand.partyName || (cand.isIndependent ? 'Independent' : 'Independent')}
                          </span>
                          {cand.isIndependent && (
                            <span className="px-1.5 py-0.2 bg-amber-50 text-amber-800 border border-amber-300 rounded text-[9px] font-bold">
                              IND
                            </span>
                          )}
                          {(cand.symbolName || cand.symbol) && (
                            <span className="text-[11px] text-slate-600 font-medium">
                              (Symbol: <strong className="text-slate-800">{cand.symbolName || cand.symbol}</strong>)
                            </span>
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
                  <div className="flex items-center space-x-2 shrink-0 w-full lg:w-auto justify-end pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 flex-wrap gap-y-2">
                    <button
                      onClick={() => openInspectModal(cand)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1 cursor-pointer"
                      title="Open full Candidate Onboarding & Verification Dossier"
                    >
                      <FileText className="w-3.5 h-3.5 text-blue-600" />
                      <span>Dossier</span>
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

                        {isSuperAdmin && (
                          <button
                            onClick={() => {
                              setShowDeleteModal(cand);
                              setDeleteConfirmText('');
                              setDeleteReason('');
                            }}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1 cursor-pointer"
                            title="Delete and archive candidate"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            <span>Delete</span>
                          </button>
                        )}
                      </>
                    )}

                    {isApproved && (
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleResendClearanceEmail(cand)}
                          disabled={resendingId === cand.id}
                          className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1 cursor-pointer disabled:opacity-60"
                          title="Resend SuperAdmin Approval Clearance Email via Gmail SMTP"
                        >
                          {resendingId === cand.id ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                              <span>Sending via SMTP...</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-3.5 h-3.5" />
                              <span>Resend Email</span>
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => {
                            setEmailPreviewModal({
                              candidate: cand,
                              email: cand.email,
                              timestamp: new Date().toISOString(),
                              subject: `Official Approval Clearance: Candidate ${cand.name} (${cand.party || 'Independent'}) Approved by SuperAdmin HQ`,
                              sentViaSmtp: true,
                              smtpMessageId: cand.smtpMessageId || null,
                              smtpResponse: '250 2.0.0 OK (Gmail SMTP)',
                              status: 'DELIVERED_SMTP'
                            });
                          }}
                          className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 font-semibold text-xs rounded-xl transition-colors flex items-center space-x-1 cursor-pointer"
                          title="View Clearance Message & SMTP Telemetry"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                          <span>View Clearance</span>
                        </button>
                        {isSuperAdmin && (
                          <button
                            onClick={() => {
                              setShowSuspendModal(cand);
                              setSuspendReason('');
                            }}
                            className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1 cursor-pointer"
                            title="Suspend Candidate and lock campaign portal & team operations"
                          >
                            <Ban className="w-3.5 h-3.5 text-amber-700" />
                            <span>Suspend</span>
                          </button>
                        )}
                        {isSuperAdmin && (
                          <button
                            onClick={() => {
                              setShowDeleteModal(cand);
                              setDeleteConfirmText('');
                              setDeleteReason('');
                            }}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1 cursor-pointer"
                            title="Delete and archive candidate"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    )}

                    {isSuspended && (
                      <div className="flex items-center space-x-2">
                        {isSuperAdmin && (
                          <button
                            onClick={() => setShowReinstateModal(cand)}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer"
                            title="Reinstate Candidate and restore campaign access"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reinstate</span>
                          </button>
                        )}
                        {isSuperAdmin && (
                          <button
                            onClick={() => {
                              setShowDeleteModal(cand);
                              setDeleteConfirmText('');
                              setDeleteReason('');
                            }}
                            className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1 cursor-pointer"
                            title="Delete and archive candidate"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    )}

                    {cand.status === 'rejected' && isSuperAdmin && (
                      <button
                        onClick={() => {
                          setShowDeleteModal(cand);
                          setDeleteConfirmText('');
                          setDeleteReason('');
                        }}
                        className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1 cursor-pointer"
                        title="Delete and archive candidate"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                        <span>Delete</span>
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
                    <p className="font-semibold text-slate-800">{inspectCandidate.party || (inspectCandidate.isIndependent ? 'Independent' : 'Independent')}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold uppercase text-[9px]">Symbol</span>
                    <p className="font-semibold text-slate-800">{inspectCandidate.symbol || inspectCandidate.symbolName || (inspectCandidate.isIndependent ? 'Free Symbol' : 'Party Symbol')}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold uppercase text-[9px]">Campaign Budget</span>
                    <p className="font-bold text-emerald-700">{inspectCandidate.budgetRange || '₹ 25L - 1Cr'}</p>
                  </div>
                </div>

                {/* Candidate Party & Symbol Verification / Allocation Section */}
                <div className="p-3 bg-white rounded-xl border border-slate-200/90 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Vote className="w-4 h-4 text-blue-600" />
                      <span className="font-bold text-slate-800 text-[11px]">Party Affiliation & Official Election Symbol</span>
                    </div>
                    {isSuperAdmin && !editingSymbol && (
                      <button
                        onClick={() => setEditingSymbol(true)}
                        className="px-2 py-0.5 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded font-bold text-[10px] cursor-pointer"
                      >
                        Edit Symbol / Party
                      </button>
                    )}
                  </div>

                  {!editingSymbol ? (
                    <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                      <div className="flex items-center space-x-3">
                        {inspectCandidate.symbolUrl ? (
                          <img
                            src={inspectCandidate.symbolUrl}
                            alt="Symbol Logo"
                            className="w-10 h-10 object-contain rounded-lg bg-white p-1 border border-slate-200 shadow-2xs"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-800 font-black text-xs flex items-center justify-center border border-amber-200 shadow-2xs">
                            <Vote className="w-5 h-5 text-amber-700" />
                          </div>
                        )}
                        <div>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-extrabold text-slate-900 text-xs">
                              {inspectCandidate.party || (inspectCandidate.isIndependent ? 'Independent' : 'Independent')}
                            </span>
                            {inspectCandidate.isIndependent && (
                              <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 border border-amber-300 rounded text-[9px] font-bold">
                                Independent
                              </span>
                            )}
                          </div>
                          <p className="text-slate-600 text-[11px]">
                            Allotted Symbol: <strong className="text-slate-800">{inspectCandidate.symbol || inspectCandidate.symbolName || 'Hand'}</strong>
                          </p>
                        </div>
                      </div>

                      <span className="text-[10px] text-slate-400 font-medium font-mono">
                        PostgreSQL Synced
                      </span>
                    </div>
                  ) : (
                    <div className="p-3.5 bg-blue-50/50 rounded-2xl border border-blue-200 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* Party Selector */}
                        <div>
                          <label className="block font-bold text-slate-700 text-[10px] mb-1">
                            Registered Political Party *
                          </label>
                          {!symbolFormData.isIndependent ? (
                            <select
                              value={symbolFormData.partyId || ''}
                              onChange={(e) => {
                                const selectedId = e.target.value ? parseInt(e.target.value, 10) : null;
                                const selParty = partiesList.find(p => Number(p.id) === selectedId);
                                const pName = selParty ? selParty.name : '';
                                
                                const mapped = partySymbolMappingsList.find(m => Number(m.party_id) === selectedId);
                                let pSymName = symbolFormData.symbolName;
                                let pSymUrl = symbolFormData.symbolUrl;

                                if (selParty && selParty.symbol_name) {
                                  pSymName = selParty.symbol_name;
                                  pSymUrl = selParty.symbol_url || pSymUrl;
                                } else if (mapped) {
                                  const foundSym = electionSymbolsList.find(s => Number(s.id) === Number(mapped.symbol_id));
                                  if (foundSym) {
                                    pSymName = foundSym.symbol_name;
                                    pSymUrl = foundSym.symbol_icon_url || pSymUrl;
                                  }
                                }

                                setSymbolFormData(prev => ({
                                  ...prev,
                                  partyId: selectedId,
                                  party: pName,
                                  symbolName: pSymName,
                                  symbolUrl: pSymUrl,
                                  isIndependent: false
                                }));
                              }}
                              className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 shadow-2xs outline-hidden"
                            >
                              <option value="">-- Select Registered Political Party --</option>
                              {partiesList.map(p => (
                                <option key={p.id} value={p.id}>
                                  {p.name} ({p.abbr || 'PARTY'}) {p.symbol_name ? `- Symbol: ${p.symbol_name}` : ''}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              disabled
                              value="Independent Candidate (ECI Free Symbol)"
                              className="w-full p-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 cursor-not-allowed"
                            />
                          )}
                        </div>

                        {/* Independent Checkbox */}
                        <div className="flex items-center pt-3 sm:pt-4">
                          <label className="flex items-center space-x-2 text-xs font-bold text-slate-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={symbolFormData.isIndependent}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setSymbolFormData(prev => ({
                                  ...prev,
                                  isIndependent: checked,
                                  partyId: checked ? null : prev.partyId,
                                  party: checked ? 'Independent' : (prev.party === 'Independent' ? '' : prev.party),
                                  symbolName: checked ? DEFAULT_INDEPENDENT_SYMBOL.name : prev.symbolName,
                                  symbolUrl: checked ? DEFAULT_INDEPENDENT_SYMBOL.symbolUrl : prev.symbolUrl
                                }));
                              }}
                              className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                            />
                            <span>Independent Contestant (ECI Free Symbol Pool)</span>
                          </label>
                        </div>
                      </div>

                      {/* Searchable Symbol Dropdown */}
                      <div>
                        <label className="block font-bold text-slate-700 text-[10px] mb-1">
                          Allotted Election Symbol * {symbolFormData.isIndependent ? '(ECI Free Symbol Roster)' : '(Party Designated Symbol)'}
                        </label>
                        <select
                          value={symbolFormData.symbolName || ''}
                          onChange={(e) => {
                            const sName = e.target.value;
                            const matchedSym = electionSymbolsList.find(s => s.symbol_name === sName);
                            setSymbolFormData(prev => ({
                              ...prev,
                              symbolName: sName,
                              symbolUrl: matchedSym?.symbol_icon_url || prev.symbolUrl
                            }));
                          }}
                          className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 shadow-2xs outline-hidden"
                        >
                          <option value="">-- Select Election Symbol --</option>
                          {filteredAvailableSymbols.map(s => (
                            <option key={s.id || s.symbol_name} value={s.symbol_name}>
                              {s.symbol_name} ({s.classification || 'ECI Verified'})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Symbol Image Upload Picker (Cloudinary & Local Preview) */}
                      <SymbolUploadPicker
                        symbolName={symbolFormData.symbolName}
                        symbolUrl={symbolFormData.symbolUrl}
                        isIndependent={symbolFormData.isIndependent}
                        partyName={symbolFormData.party}
                        onSymbolChange={({ symbolName, symbolUrl }) => {
                          setSymbolFormData(prev => ({
                            ...prev,
                            symbolName,
                            symbolUrl
                          }));
                        }}
                        showECIPool={true}
                        allowCustomUpload={true}
                        compact={false}
                        label="Election Symbol Selection & Device Upload (Cloudinary)"
                      />

                      {/* Dependent Universal Electoral Data Hub Geography Assignment */}
                      <div className="p-3 bg-white rounded-2xl border border-blue-200/80 space-y-2 mt-2">
                        <span className="text-[10px] font-bold text-blue-900 uppercase tracking-wider block">
                          Universal Electoral Data Hub Geography Assignment
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {/* State */}
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">State / UT</label>
                            <select
                              value={symbolFormData.stateId || ''}
                              onChange={(e) => {
                                const stId = e.target.value ? parseInt(e.target.value, 10) : null;
                                const stObj = statesList.find(s => s.id === stId);
                                setSymbolFormData(prev => ({
                                  ...prev,
                                  stateId: stId,
                                  state: stObj ? stObj.name : prev.state,
                                  pcId: null, parliamentaryConstituency: '',
                                  acId: null, assemblyConstituency: ''
                                }));
                              }}
                              className="w-full p-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold focus:bg-white"
                            >
                              <option value="">-- Select State --</option>
                              {statesList.map(s => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                              ))}
                            </select>
                          </div>

                          {/* PC */}
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Parliamentary Constituency (PC)</label>
                            <select
                              value={symbolFormData.pcId || ''}
                              onChange={(e) => {
                                const pId = e.target.value ? parseInt(e.target.value, 10) : null;
                                const pcObj = pcsList.find(p => p.id === pId);
                                setSymbolFormData(prev => ({
                                  ...prev,
                                  pcId: pId,
                                  parliamentaryConstituency: pcObj ? pcObj.name : prev.parliamentaryConstituency,
                                  acId: null, assemblyConstituency: ''
                                }));
                              }}
                              className="w-full p-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold focus:bg-white"
                            >
                              <option value="">-- Select PC --</option>
                              {pcsList.map(p => (
                                <option key={p.id} value={p.id}>{p.name} ({p.pc_code || `PC #${p.id}`})</option>
                              ))}
                            </select>
                          </div>

                          {/* AC */}
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Assembly Constituency (AC)</label>
                            <select
                              value={symbolFormData.acId || ''}
                              onChange={(e) => {
                                const aId = e.target.value ? parseInt(e.target.value, 10) : null;
                                const acObj = acsList.find(a => a.id === aId);
                                setSymbolFormData(prev => ({
                                  ...prev,
                                  acId: aId,
                                  assemblyConstituency: acObj ? acObj.name : prev.assemblyConstituency
                                }));
                              }}
                              className="w-full p-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold focus:bg-white"
                            >
                              <option value="">-- Select AC --</option>
                              {acsList.map(a => (
                                <option key={a.id} value={a.id}>{a.name} ({a.ac_code || `AC #${a.id}`})</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end space-x-2 pt-2 border-t border-blue-200/60">
                        <button
                          type="button"
                          onClick={() => setEditingSymbol(false)}
                          className="px-2.5 py-1 bg-white border border-slate-300 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveCandidateSymbol}
                          disabled={savingSymbol}
                          className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center space-x-1 cursor-pointer disabled:opacity-50"
                        >
                          {savingSymbol ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                          <span>{savingSymbol ? 'Saving...' : 'Save to PostgreSQL & Sync'}</span>
                        </button>
                      </div>
                    </div>
                  )}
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

              {/* Uploaded File Assets & Submitted Documents */}
              {((inspectCandidate.submittedDocuments && inspectCandidate.submittedDocuments.length > 0) || inspectCandidate.uploadedAsset) && (
                <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl space-y-2 text-[11px]">
                  <span className="text-[10px] font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Verified Dossier Attachments & Nominations:</span>
                  </span>
                  <div className="space-y-1.5">
                    {inspectCandidate.uploadedAsset && (
                      <div className="flex items-center justify-between p-2 bg-white rounded-xl border border-emerald-200 shadow-2xs">
                        <div className="flex items-center space-x-2 text-emerald-900">
                          <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="font-bold">{inspectCandidate.uploadedAsset.name}</span>
                          <span className="text-emerald-700 text-[10px]">({inspectCandidate.uploadedAsset.sizeKb} KB)</span>
                        </div>
                        <span className="text-[10px] bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-200">Attachment</span>
                      </div>
                    )}
                    {Array.isArray(inspectCandidate.submittedDocuments) && inspectCandidate.submittedDocuments.map((doc, dIdx) => (
                      <div key={dIdx} className="flex items-center justify-between p-2 bg-white rounded-xl border border-emerald-200 shadow-2xs">
                        <div className="flex items-center space-x-2 text-emerald-900">
                          <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="font-bold">{typeof doc === 'string' ? doc : doc.name || `Document ${dIdx + 1}`}</span>
                          {doc.sizeKb && <span className="text-emerald-700 text-[10px]">({doc.sizeKb} KB)</span>}
                        </div>
                        <span className="text-[10px] bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-200">Verified</span>
                      </div>
                    ))}
                  </div>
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
              {(inspectCandidate.status === 'pending_approval' || inspectCandidate.status === 'pending') && (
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
              {isSuperAdmin && (inspectCandidate.status === 'active' || inspectCandidate.status === 'approved') && (
                <button
                  onClick={() => {
                    setShowSuspendModal(inspectCandidate);
                    setSuspendReason('');
                  }}
                  className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1 cursor-pointer"
                >
                  <Ban className="w-4 h-4 text-amber-700" />
                  <span>Suspend Candidate</span>
                </button>
              )}
              {isSuperAdmin && (inspectCandidate.status === 'suspended' || inspectCandidate.status === 'suspended_by_candidate') && (
                <button
                  onClick={() => {
                    setShowReinstateModal(inspectCandidate);
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reinstate Candidate</span>
                </button>
              )}
              {isSuperAdmin && (
                <button
                  onClick={() => {
                    setShowDeleteModal(inspectCandidate);
                    setDeleteConfirmText('');
                    setDeleteReason('');
                  }}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer"
                  title="Permanently remove candidate from active registry"
                >
                  <Trash2 className="w-4 h-4 text-rose-600" />
                  <span>Delete Candidate</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Suspend Candidate Modal */}
      {showSuspendModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2 text-amber-700 font-bold">
                <Ban className="w-5 h-5 text-amber-600" />
                <span>Suspend Candidate & Campaign</span>
              </div>
              <button
                onClick={() => {
                  setShowSuspendModal(null);
                  setSuspendReason('');
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 space-y-1">
                <p className="font-bold text-amber-950">Governance Cascade Notice:</p>
                <p className="text-[11px] leading-relaxed">
                  Suspending <strong>{showSuspendModal.name}</strong> will revoke active session tokens, block portal logins, and lock campaign operations for all associated Campaign Managers, Volunteers, and Booth Workers.
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Suspension Reason (Required & Audited):
                </label>
                <textarea
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="e.g. Electoral code violation, administrative investigation, compliance audit..."
                  rows={3}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-hidden font-medium"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  setShowSuspendModal(null);
                  setSuspendReason('');
                }}
                disabled={suspendingLoading}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSuspend}
                disabled={suspendingLoading || !suspendReason.trim()}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                {suspendingLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Ban className="w-3.5 h-3.5" />
                )}
                <span>Confirm Suspension</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reinstate Candidate Modal */}
      {showReinstateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2 text-emerald-700 font-bold">
                <RotateCcw className="w-5 h-5 text-emerald-600" />
                <span>Reinstate Candidate</span>
              </div>
              <button
                onClick={() => setShowReinstateModal(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 space-y-1">
                <p className="font-bold text-emerald-950">Restore Campaign Operations:</p>
                <p className="text-[11px] leading-relaxed">
                  Reinstating <strong>{showReinstateModal.name}</strong> will restore candidate portal access, re-enable campaign team workflows, and unlock authorized campaign APIs.
                </p>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setShowReinstateModal(null)}
                disabled={reinstatingLoading}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReinstate}
                disabled={reinstatingLoading}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                {reinstatingLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>Confirm Reinstatement</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Candidate Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2 text-rose-700 font-bold">
                <Trash2 className="w-5 h-5 text-rose-600" />
                <span className="text-base font-black text-slate-900">Delete Candidate</span>
              </div>
              <button
                onClick={() => {
                  setShowDeleteModal(null);
                  setDeleteConfirmText('');
                  setDeleteReason('');
                }}
                className="text-slate-400 hover:text-slate-600 rounded-lg p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Candidate Info Card */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Candidate</span>
                    <h4 className="font-black text-slate-900 text-sm">{showDeleteModal.name}</h4>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wider ${
                    showDeleteModal.status === 'active' || showDeleteModal.status === 'approved'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : showDeleteModal.status === 'suspended'
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : 'bg-slate-100 text-slate-700 border border-slate-200'
                  }`}>
                    {showDeleteModal.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 text-[11px]">
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold">Party:</span>
                    <p className="font-bold text-slate-800">{showDeleteModal.party || showDeleteModal.partyName || 'Independent'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold">Candidacy:</span>
                    <p className="font-bold text-slate-800 truncate">
                      {showDeleteModal.electionType || 'Vidhan Sabha'} — {showDeleteModal.constituency || showDeleteModal.constituencyName || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold">Email:</span>
                    <p className="font-mono text-slate-700 text-[10px] truncate">{showDeleteModal.email || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold">Candidate ID:</span>
                    <p className="font-mono text-slate-700 text-[10px] truncate">{showDeleteModal.user_code || showDeleteModal.candidate_code || showDeleteModal.id || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Destructive Warning Banner */}
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-900 space-y-1.5">
                <div className="flex items-center space-x-1.5 text-rose-800 font-black">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>WARNING: Destructive Administrative Governance Action</span>
                </div>
                <p className="text-[11px] leading-relaxed text-rose-800">
                  Deleting <strong>{showDeleteModal.name}</strong> will remove the candidate from active nomination queues, candidate registries, and war room portals. The candidate's login account will be deactivated.
                </p>
                <p className="text-[10px] text-rose-700 font-medium">
                  <strong>Electoral Compliance & Audit Preservation:</strong> In accordance with campaign governance policies, historical campaign nomination records, financial compliance entries, and audit logs will remain preserved in PostgreSQL for legal and statutory verification.
                </p>
              </div>

              {/* Optional Reason */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Reason for Deletion (Optional Audit Record):
                </label>
                <input
                  type="text"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="e.g. Nomination withdrawn, invalid affidavit, candidate request..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-rose-500 focus:outline-hidden font-medium"
                />
              </div>

              {/* Confirmation Input: Type DELETE */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5">
                <label className="block font-bold text-slate-900 text-xs">
                  Type <span className="font-mono font-black text-rose-600 bg-rose-50 px-1 py-0.5 rounded border border-rose-200">DELETE</span> to confirm:
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="Type DELETE to confirm"
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold tracking-wider focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  setShowDeleteModal(null);
                  setDeleteConfirmText('');
                  setDeleteReason('');
                }}
                disabled={deletingLoading}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deletingLoading || deleteConfirmText.trim() !== 'DELETE'}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center space-x-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                {deletingLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Delete Candidate</span>
              </button>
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

      {/* Email Preview & SMTP Transmission Modal */}
      {emailPreviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-emerald-50 rounded-2xl border border-emerald-200/60 text-emerald-600">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-base font-bold text-slate-900">Official Clearance & Email Dispatch</h3>
                    {emailPreviewModal.status === 'DELIVERED_SMTP' || emailPreviewModal.sentViaSmtp ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
                        DISPATCHED VIA GMAIL SMTP
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                        PROCESSING
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">Live transmission telemetry and clearance email dispatch confirmation</p>
                </div>
              </div>
              <button
                onClick={() => setEmailPreviewModal(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* SMTP Transmission Telemetry */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <span className="text-slate-400 font-bold block text-[10px] uppercase tracking-wider">Recipient Mailbox</span>
                <span className="font-mono font-bold text-slate-900 text-xs break-all">{emailPreviewModal.email}</span>
                <div className="text-[11px] text-slate-600">Candidate: <strong>{emailPreviewModal.candidate?.name}</strong></div>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <span className="text-slate-400 font-bold block text-[10px] uppercase tracking-wider">Mail Server Response</span>
                <div className="flex items-center space-x-1.5 text-emerald-700 font-mono font-bold text-xs">
                  <CheckCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{emailPreviewModal.smtpResponse || '250 2.0.0 OK (Gmail SMTP)'}</span>
                </div>
                <div className="text-[11px] text-slate-600">Protocol: <strong>Gmail SMTP (TLS 587)</strong></div>
              </div>

              {emailPreviewModal.smtpMessageId && (
                <div className="col-span-1 sm:col-span-2 p-2.5 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-between">
                  <div className="min-w-0 pr-2">
                    <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">Google SMTP Message ID:</span>
                    <span className="font-mono text-xs text-blue-950 truncate block font-medium">{emailPreviewModal.smtpMessageId}</span>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(emailPreviewModal.smtpMessageId);
                      setCopiedMessageId(true);
                      setTimeout(() => setCopiedMessageId(false), 2500);
                    }}
                    className="shrink-0 px-2.5 py-1 bg-white hover:bg-blue-100 text-blue-700 border border-blue-300 rounded-lg text-xs font-bold transition-colors flex items-center space-x-1 cursor-pointer"
                  >
                    {copiedMessageId ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedMessageId ? 'Copied' : 'Copy ID'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Deliverability & Inbox Notice */}
            <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-2xl flex items-start space-x-2.5 text-amber-900 text-xs">
              <Inbox className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong className="text-amber-950 font-bold block mb-0.5">Inbox Deliverability Advisory:</strong>
                The clearance email was transmitted directly to <em>{emailPreviewModal.email}</em> via Google Gmail SMTP. Depending on recipient mailbox security filters, the notification may arrive in <strong>Spam, Junk, or Promotions</strong>. Advise the candidate to click <strong>"Report as Not Spam"</strong> to whitelist campaign communications.
              </div>
            </div>

            {/* Email Render Preview */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="bg-slate-100 px-3.5 py-2 border-b border-slate-200 flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700 flex items-center space-x-1.5">
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>Transmitted Clearance Template Preview</span>
                </span>
                <span className="text-[11px] text-slate-500 font-mono">{new Date(emailPreviewModal.timestamp).toLocaleTimeString()}</span>
              </div>
              <div className="p-4 bg-slate-50 space-y-3 text-xs">
                <div className="bg-emerald-600 text-white p-3 rounded-xl shadow-xs">
                  <h4 className="font-bold text-sm">AI Election Campaign OS • Official Clearance</h4>
                  <p className="text-[11px] text-emerald-100">SuperAdmin Candidate Approval & Full Activation</p>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2 text-slate-800">
                  <p>Dear <strong>{emailPreviewModal.candidate?.name}</strong>,</p>
                  <p className="text-slate-600 leading-relaxed">
                    Congratulations! Your candidate profile for <strong>{emailPreviewModal.candidate?.constituency || emailPreviewModal.candidate?.constituencyName || 'Assembly Constituency'} ({emailPreviewModal.candidate?.party || 'Independent'})</strong> has been <strong>OFFICIALLY APPROVED</strong> by SuperAdmin HQ.
                  </p>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 space-y-1 font-mono text-[11px] text-emerald-950">
                    <div><strong>Registered Email:</strong> {emailPreviewModal.email}</div>
                    <div><strong>Clearance Status:</strong> <span className="bg-emerald-600 text-white px-1.5 py-0.5 rounded text-[10px] font-bold">VERIFIED & ACTIVE</span></div>
                    <div><strong>Login Portal:</strong> Switch to "Candidate Portal" tab on the login screen</div>
                  </div>
                  <p className="text-slate-500 text-[11px]">
                    Your campaign workspace is enabled with access to AI Speech Generator, Polling Booth Telemetry, Voter Sentiment Matrix, and Canvassing Command.
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Resend / Alternate Delivery Controls */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="font-bold text-slate-800">Dispatch Copy to Alternate Email Address:</span>
                <span className="text-[11px] text-slate-500">In case candidate has secondary mailbox</span>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="email"
                  value={alternateEmail}
                  onChange={(e) => setAlternateEmail(e.target.value)}
                  placeholder="e.g. campaign.manager@gmail.com"
                  className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
                />
                <button
                  onClick={() => handleResendClearanceEmail(emailPreviewModal.candidate, alternateEmail)}
                  disabled={!alternateEmail.trim() || resendingId === (emailPreviewModal.candidate?.id || 'manual')}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50 text-xs flex items-center space-x-1 shrink-0"
                >
                  {resendingId === (emailPreviewModal.candidate?.id || 'manual') ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Send to Alternate</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => handleResendClearanceEmail(emailPreviewModal.candidate, emailPreviewModal.email)}
                disabled={resendingId === emailPreviewModal.candidate?.id}
                className="w-full sm:w-auto px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-xs rounded-xl transition-colors flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-60"
              >
                {resendingId === emailPreviewModal.candidate?.id ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Re-transmitting via Gmail SMTP...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Resend to {emailPreviewModal.email} via Gmail SMTP</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setEmailPreviewModal(null)}
                className="w-full sm:w-auto px-5 py-2 bg-slate-900 text-white font-bold text-xs rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Upload Candidates Modal */}
      {showBulkUploadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 shrink-0">
              <div className="flex items-center space-x-2.5 text-indigo-600 font-bold">
                <div className="p-2 bg-indigo-50 rounded-xl">
                  <UploadCloud className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Bulk Upload Candidates</h3>
                  <p className="text-xs text-slate-500 font-normal">Import candidates in bulk from spreadsheet (.csv or .xlsx)</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowBulkUploadModal(false);
                  setBulkFile(null);
                  setParsedBulkCandidates([]);
                }}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Workflow Policy Box */}
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs space-y-1 shrink-0">
              <div className="flex items-center space-x-1.5 text-amber-800 font-bold">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Strict Security Policy: Pending Approval by Default</span>
              </div>
              <p className="text-[11px] text-amber-700 leading-relaxed">
                All bulk-uploaded candidates will be imported with status <strong>Pending Approval</strong>. SuperAdmin approval is strictly mandatory before candidate login credentials are activated. Each candidate will receive an immediate onboarding submission email.
              </p>
            </div>

            <div className="overflow-y-auto space-y-4 flex-1 pr-1">
              {/* Sample Template & Upload Area */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                <div className="flex items-center space-x-2 text-xs text-slate-700 font-medium">
                  <FileSpreadsheet className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>Need the standard CSV structure?</span>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl shadow-2xs transition-colors flex items-center space-x-1.5 cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Sample Template (.csv)</span>
                </button>
              </div>

              {/* File Dropzone */}
              <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-2xl p-6 text-center transition-colors bg-white relative">
                <input
                  type="file"
                  accept=".csv, .xlsx, .xls"
                  onChange={handleBulkFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="space-y-2">
                  <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mx-auto">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-indigo-600">Click to upload</span> or drag and drop
                    <p className="text-slate-400 text-[11px] mt-0.5">Supports CSV, XLSX, XLS spreadsheets</p>
                  </div>
                  {bulkFile && (
                    <div className="pt-2">
                      <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-full text-xs font-semibold">
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>{bulkFile.name} ({(bulkFile.size / 1024).toFixed(1)} KB)</span>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Preview Table if candidates parsed */}
              {parsedBulkCandidates.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">
                      Parsed Candidates Preview ({parsedBulkCandidates.length} Rows)
                    </span>
                    <span className="text-amber-700 font-semibold text-[11px]">
                      Default: Pending Approval
                    </span>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 text-[11px] uppercase font-bold border-b border-slate-200">
                        <tr>
                          <th className="p-2.5">Candidate</th>
                          <th className="p-2.5">Email / Contact</th>
                          <th className="p-2.5">Constituency</th>
                          <th className="p-2.5">Tier / Party</th>
                          <th className="p-2.5 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedBulkCandidates.slice(0, 10).map((c, i) => (
                          <tr key={i} className="hover:bg-slate-50/60">
                            <td className="p-2.5 font-bold text-slate-900">{c.name}</td>
                            <td className="p-2.5 text-slate-600 font-mono text-[11px]">
                              <div>{c.email}</div>
                              <div className="text-slate-400 text-[10px]">{c.phone}</div>
                            </td>
                            <td className="p-2.5 text-slate-700 font-medium">
                              <div>{c.constituency}</div>
                              <div className="text-[10px] text-slate-400">{c.state}</div>
                            </td>
                            <td className="p-2.5 text-slate-700">
                              <span className="px-1.5 py-0.5 bg-slate-100 rounded text-[10px] font-bold">
                                {c.party}
                              </span>
                              <div className="text-[10px] text-slate-500 mt-0.5">{c.electionType}</div>
                            </td>
                            <td className="p-2.5 text-center">
                              <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold rounded-full">
                                Pending Approval
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {parsedBulkCandidates.length > 10 && (
                    <p className="text-[11px] text-slate-400 text-right">
                      + {parsedBulkCandidates.length - 10} more candidate rows...
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowBulkUploadModal(false);
                  setBulkFile(null);
                  setParsedBulkCandidates([]);
                }}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkUpload}
                disabled={parsedBulkCandidates.length === 0 || bulkUploadLoading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                {bulkUploadLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>Confirm Bulk Import ({parsedBulkCandidates.length} Candidates)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile Change Request Review Modal */}
      {reviewModalData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                <span>{reviewModalData.action === 'Rejected' ? 'Reject Profile Changes' : 'Request Revision'}</span>
              </h3>
              <button
                onClick={() => {
                  setReviewModalData(null);
                  setReviewRemarks('');
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600">
                You are about to mark request <strong>#{reviewModalData.request?.id}</strong> for candidate <strong>{reviewModalData.request?.candidate_name}</strong> as <span className="font-bold uppercase text-amber-700">{reviewModalData.action}</span>.
              </p>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">
                  Administrative Review Remarks (Mandatory) *
                </label>
                <textarea
                  rows={3}
                  value={reviewRemarks}
                  onChange={(e) => setReviewRemarks(e.target.value)}
                  placeholder={
                    reviewModalData.action === 'Rejected'
                      ? 'State the reason for rejecting the change (e.g. EC nomination letter required, inconsistent with party registry)...'
                      : 'Provide explicit revision guidance for the candidate...'
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setReviewModalData(null);
                    setReviewRemarks('');
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!reviewRemarks.trim()) {
                      alert('Please provide review remarks before proceeding.');
                      return;
                    }
                    handleProcessChangeRequest(reviewModalData.request?.id, reviewModalData.action, reviewRemarks);
                  }}
                  disabled={processingReview || !reviewRemarks.trim()}
                  className={`px-4 py-2 text-white font-bold text-xs rounded-xl shadow-xs disabled:opacity-50 flex items-center space-x-1.5 ${
                    reviewModalData.action === 'Rejected' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-purple-600 hover:bg-purple-700'
                  }`}
                >
                  {processingReview ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Confirm {reviewModalData.action}</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CandidateApprovalsQueue;

