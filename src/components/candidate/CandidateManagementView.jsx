import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users,
  Search,
  Filter,
  RefreshCw,
  Download,
  Plus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  XCircle,
  Award,
  Vote,
  Building2,
  MapPin,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  Tag,
  Eye,
  Edit3,
  SlidersHorizontal,
  X,
  LayoutGrid,
  Table as TableIcon,
  Check,
  FileText,
  Calendar,
  Layers,
  Sparkles
} from 'lucide-react';
import electoralHubService from '../../services/electoralHubService';
import { useToast } from '../../context/ToastContext.jsx';

// Canonical Lifecycle Stages with styled visual badges
export const LIFECYCLE_STAGES = [
  { id: 'NOMINATION_FILED', label: 'Nomination Filed', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'NOMINATION_SCRUTINIZED', label: 'ECI Scrutinized', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { id: 'SCRUTINY_APPROVED', label: 'Scrutiny Approved', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  { id: 'SYMBOL_ALLOCATED', label: 'Symbol Allocated', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'CONTESTING_CANDIDATE', label: 'Contesting Candidate', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'ACTIVE_CAMPAIGN', label: 'Active Campaign', color: 'bg-green-50 text-green-700 border-green-200' },
  { id: 'POLLING_DAY', label: 'Polling Day', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'RESULT_DECLARED', label: 'Result Declared', color: 'bg-rose-50 text-rose-700 border-rose-200' }
];

export const SCRUTINY_STATUSES = [
  { id: 'Accepted', label: 'Accepted', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2 },
  { id: 'Under Scrutiny', label: 'Under Scrutiny', color: 'bg-amber-100 text-amber-800 border-amber-300', icon: Clock },
  { id: 'Pending', label: 'Pending', color: 'bg-yellow-100 text-yellow-800 border-yellow-300', icon: Clock },
  { id: 'Rejected', label: 'Rejected', color: 'bg-rose-100 text-rose-800 border-rose-300', icon: XCircle }
];

export const COMMON_PARTIES = [
  { abbr: 'BJP', name: 'Bharatiya Janata Party', color: 'bg-orange-500' },
  { abbr: 'INC', name: 'Indian National Congress', color: 'bg-sky-500' },
  { abbr: 'SP', name: 'Samajwadi Party', color: 'bg-red-500' },
  { abbr: 'BSP', name: 'Bahujan Samaj Party', color: 'bg-blue-600' },
  { abbr: 'AAP', name: 'Aam Aadmi Party', color: 'bg-cyan-600' },
  { abbr: 'CPI(M)', name: 'Communist Party of India (Marxist)', color: 'bg-rose-600' },
  { abbr: 'IND', name: 'Independent', color: 'bg-slate-600' }
];

export const CandidateManagementView = ({ onNavigateToModule }) => {
  const { showSuccess, showError, showInfo } = useToast ? useToast() : {
    showSuccess: (m) => console.log(m),
    showError: (m) => console.error(m),
    showInfo: (m) => console.log(m)
  };

  // Data states
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Database Reference Masters
  const [parties, setParties] = useState([]);
  const [states, setStates] = useState([]);
  const [electionSymbols, setElectionSymbols] = useState([]);
  const [partySymbolMappings, setPartySymbolMappings] = useState([]);
  const [acs, setAcs] = useState([]);
  const [pcs, setPcs] = useState([]);
  const [loadingPcs, setLoadingPcs] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [paginationMeta, setPaginationMeta] = useState({
    totalRecords: 0,
    totalPages: 1,
    currentPage: 1,
    limit: 20,
    hasNextPage: false,
    hasPrevPage: false
  });

  // Summary Metrics
  const [stats, setStats] = useState({
    total: 0,
    contesting: 0,
    symbolAllocated: 0,
    filed: 0,
    approved: 0,
    independent: 0
  });

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedStage, setSelectedStage] = useState('ALL');
  const [selectedScrutiny, setSelectedScrutiny] = useState('ALL');
  const [selectedParty, setSelectedParty] = useState('ALL');
  const [selectedElectionType, setSelectedElectionType] = useState('ALL');

  // Sorting
  const [sortBy, setSortBy] = useState('id');
  const [sortOrder, setSortOrder] = useState('DESC');

  // View presentation mode: 'grid' (table) or 'cards'
  const [viewMode, setViewMode] = useState('grid');

  // Modal / Drawer state
  const [inspectCandidate, setInspectCandidate] = useState(null);
  const [editCandidateModal, setEditCandidateModal] = useState(null);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [updatingStage, setUpdatingStage] = useState(false);
  const [submittingEnroll, setSubmittingEnroll] = useState(false);
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // New Candidate Form State
  const [newCandidateForm, setNewCandidateForm] = useState({
    candidateName: '',
    partyId: '',
    partyName: '',
    partyAbbr: '',
    isIndependent: false,
    symbolAllocated: '',
    electionType: 'Vidhan Sabha',
    electionYear: 2027,
    nominationNumber: '',
    stateId: 1,
    acId: '',
    pcId: '',
    wardId: '',
    nominationFilingDate: new Date().toISOString().slice(0, 10),
    affidavitUrl: '',
    lifecycleStage: 'NOMINATION_FILED',
    scrutinyStatus: 'Accepted',
    scrutinyNotes: '',
    resultOutcome: 'Under Contest'
  });

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Load Reference Masters from Database APIs
  useEffect(() => {
    async function loadReferences() {
      setLoadingPcs(true);
      try {
        const [pRes, sRes, symRes, mapRes, acRes, pcRes] = await Promise.all([
          electoralHubService.getParties(),
          electoralHubService.getStates(),
          electoralHubService.getElectionSymbols(),
          electoralHubService.getPartySymbolMappings(),
          electoralHubService.getACs(),
          electoralHubService.getPCs()
        ]);

        if (pRes?.success && Array.isArray(pRes.data)) setParties(pRes.data);
        if (sRes?.success && Array.isArray(sRes.data)) setStates(sRes.data);
        if (symRes?.success && Array.isArray(symRes.data)) setElectionSymbols(symRes.data);
        if (mapRes?.success && Array.isArray(mapRes.data)) setPartySymbolMappings(mapRes.data);
        if (acRes?.success && Array.isArray(acRes.data)) setAcs(acRes.data);
        if (pcRes?.success && Array.isArray(pcRes.data)) setPcs(pcRes.data);
      } catch (err) {
        console.warn('Could not load database references:', err.message);
      } finally {
        setLoadingPcs(false);
      }
    }
    loadReferences();
  }, []);

  // Helper: Retrieve symbol options for selected party or independent status
  const getSymbolsForParty = useCallback((partyId, isIndependent) => {
    if (isIndependent) {
      const freeInDb = electionSymbols.filter(s => (s.classification || '').toLowerCase() === 'free');
      if (freeInDb.length > 0) return freeInDb;
      return [
        { symbol_name: 'Torch', symbol_icon_url: '' },
        { symbol_name: 'Bat', symbol_icon_url: '' },
        { symbol_name: 'Kite', symbol_icon_url: '' },
        { symbol_name: 'Almirah', symbol_icon_url: '' },
        { symbol_name: 'Bucket', symbol_icon_url: '' },
        { symbol_name: 'Whistle', symbol_icon_url: '' },
        { symbol_name: 'Free Symbol Roster', symbol_icon_url: '' }
      ];
    }

    if (!partyId) return [];

    const pIdNum = parseInt(partyId, 10);
    const partyObj = parties.find(p => p.id === pIdNum);
    const mappings = partySymbolMappings.filter(m => parseInt(m.party_id, 10) === pIdNum);

    const symbols = [];
    mappings.forEach(m => {
      const sym = electionSymbols.find(s => s.id === parseInt(m.symbol_id, 10) || s.symbol_name === m.symbol_name);
      if (sym) {
        symbols.push(sym);
      } else if (m.symbol_name) {
        symbols.push({ symbol_name: m.symbol_name, symbol_icon_url: m.symbol_icon_url || '', classification: 'Reserved' });
      }
    });

    if (symbols.length === 0 && partyObj?.symbol_name) {
      symbols.push({ symbol_name: partyObj.symbol_name, symbol_icon_url: partyObj.symbol_url || '', classification: 'Reserved' });
    }

    return symbols;
  }, [parties, electionSymbols, partySymbolMappings]);

  // Fetch Candidates with active filters & pagination
  const fetchCandidates = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const params = {
        page: currentPage,
        limit: pageSize,
        sortBy,
        sortOrder
      };

      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      if (selectedStatus !== 'ALL') {
        if (['Accepted', 'Under Scrutiny', 'Pending', 'Rejected'].includes(selectedStatus)) {
          params.scrutinyStatus = selectedStatus;
        } else {
          params.stage = selectedStatus;
        }
      } else {
        if (selectedStage !== 'ALL') {
          params.stage = selectedStage;
        }
        if (selectedScrutiny !== 'ALL') {
          params.scrutinyStatus = selectedScrutiny;
        }
      }
      if (selectedParty !== 'ALL') {
        params.party = selectedParty;
      }
      if (selectedElectionType !== 'ALL') {
        params.electionType = selectedElectionType;
      }

      const response = await electoralHubService.getNominations(params);

      if (response && response.success) {
        setCandidates(response.data || response.records || []);
        if (response.pagination) {
          setPaginationMeta(response.pagination);
        } else {
          const total = (response.data || []).length;
          setPaginationMeta({
            totalRecords: total,
            totalPages: Math.ceil(total / pageSize) || 1,
            currentPage,
            limit: pageSize,
            hasNextPage: currentPage * pageSize < total,
            hasPrevPage: currentPage > 1
          });
        }

        if (response.stats) {
          setStats(response.stats);
        }
      } else {
        showError('Failed to retrieve candidate roster from database');
      }
    } catch (err) {
      console.error('Error fetching candidates:', err);
      showError('Network error while querying candidates: ' + err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentPage, pageSize, debouncedSearch, selectedStatus, selectedStage, selectedScrutiny, selectedParty, selectedElectionType, sortBy, sortOrder]);

  useEffect(() => {
    fetchCandidates();
  }, [fetchCandidates]);

  // Handle Sort Click
  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(prev => (prev === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      setSortBy(column);
      setSortOrder('ASC');
    }
    setCurrentPage(1);
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setSelectedStatus('ALL');
    setSelectedStage('ALL');
    setSelectedScrutiny('ALL');
    setSelectedParty('ALL');
    setSelectedElectionType('ALL');
    setCurrentPage(1);
    setSortBy('id');
    setSortOrder('DESC');
  };

  const hasActiveFilters = Boolean(
    searchQuery ||
    selectedStatus !== 'ALL' ||
    selectedStage !== 'ALL' ||
    selectedScrutiny !== 'ALL' ||
    selectedParty !== 'ALL' ||
    selectedElectionType !== 'ALL'
  );

  // Quick Stage Update
  const handleUpdateStage = async (candidateId, newStage, newScrutinyStatus) => {
    setUpdatingStage(true);
    try {
      const payload = {};
      if (newStage) payload.lifecycleStage = newStage;
      if (newScrutinyStatus) payload.scrutinyStatus = newScrutinyStatus;

      const res = await electoralHubService.updateNominationStage(candidateId, payload);
      if (res && res.success) {
        showSuccess('Candidate status updated successfully');
        if (inspectCandidate && inspectCandidate.id === candidateId) {
          setInspectCandidate(prev => ({
            ...prev,
            lifecycle_stage: newStage || prev.lifecycle_stage,
            scrutiny_status: newScrutinyStatus || prev.scrutiny_status
          }));
        }
        fetchCandidates(true);
      } else {
        showError(res?.error || 'Failed to update candidate status');
      }
    } catch (err) {
      showError('Error updating candidate: ' + err.message);
    } finally {
      setUpdatingStage(false);
    }
  };

  // Enroll Form Handlers
  const handleEnrollStateChange = (newStateId) => {
    setNewCandidateForm(prev => ({
      ...prev,
      stateId: newStateId,
      pcId: '',
      acId: ''
    }));
  };

  const handleEnrollPcChange = (newPcId) => {
    setNewCandidateForm(prev => {
      let nextAcId = prev.acId;
      if (newPcId && prev.acId) {
        const currentAc = acs.find(a => String(a.id) === String(prev.acId));
        if (currentAc && (currentAc.pc_id || currentAc.pcId) && String(currentAc.pc_id || currentAc.pcId) !== String(newPcId)) {
          nextAcId = '';
        }
      }
      return {
        ...prev,
        pcId: newPcId,
        acId: nextAcId
      };
    });
  };

  const handleEnrollPartyChange = (selectedPartyId) => {
    if (!selectedPartyId) {
      setNewCandidateForm(prev => ({
        ...prev,
        partyId: '',
        partyName: '',
        partyAbbr: '',
        symbolAllocated: ''
      }));
      return;
    }

    const party = parties.find(p => String(p.id) === String(selectedPartyId));
    if (party) {
      const mapping = partySymbolMappings.find(m => String(m.party_id) === String(party.id));
      const symName = mapping?.symbol_name || party.symbol_name || '';

      setNewCandidateForm(prev => ({
        ...prev,
        partyId: party.id,
        partyName: party.name,
        partyAbbr: party.abbr,
        isIndependent: false,
        symbolAllocated: symName
      }));
    }
  };

  const handleEnrollIndependentToggle = (checked) => {
    setNewCandidateForm(prev => {
      if (checked) {
        return {
          ...prev,
          isIndependent: true,
          partyId: '',
          partyName: 'Independent Candidate',
          partyAbbr: 'IND',
          symbolAllocated: 'Free Symbol Roster'
        };
      } else {
        return {
          ...prev,
          isIndependent: false,
          partyId: '',
          partyName: '',
          partyAbbr: '',
          symbolAllocated: ''
        };
      }
    });
  };

  const handleEnrollSubmit = async (e) => {
    e.preventDefault();
    if (!newCandidateForm.candidateName.trim()) {
      showError('Please enter candidate full name');
      return;
    }
    if (!newCandidateForm.isIndependent && !newCandidateForm.partyId) {
      showError('Please select a registered political party or register as an Independent candidate.');
      return;
    }

    setSubmittingEnroll(true);
    try {
      const payload = {
        candidateName: newCandidateForm.candidateName.trim(),
        partyId: newCandidateForm.partyId ? parseInt(newCandidateForm.partyId, 10) : null,
        partyName: newCandidateForm.partyName,
        partyAbbr: newCandidateForm.partyAbbr,
        isIndependent: newCandidateForm.isIndependent,
        symbolAllocated: newCandidateForm.symbolAllocated || (newCandidateForm.isIndependent ? 'Free Symbol Roster' : 'Party Symbol'),
        electionType: newCandidateForm.electionType,
        electionYear: parseInt(newCandidateForm.electionYear, 10) || 2027,
        nominationNumber: newCandidateForm.nominationNumber.trim() || `NOM-${newCandidateForm.electionYear}-${Date.now().toString().slice(-4)}`,
        stateId: newCandidateForm.stateId ? parseInt(newCandidateForm.stateId, 10) : 1,
        acId: newCandidateForm.acId ? parseInt(newCandidateForm.acId, 10) : null,
        pcId: newCandidateForm.pcId ? parseInt(newCandidateForm.pcId, 10) : null,
        wardId: newCandidateForm.wardId ? parseInt(newCandidateForm.wardId, 10) : null,
        nominationFilingDate: newCandidateForm.nominationFilingDate,
        affidavitUrl: newCandidateForm.affidavitUrl,
        lifecycleStage: newCandidateForm.lifecycleStage,
        scrutinyStatus: newCandidateForm.scrutinyStatus,
        scrutinyNotes: newCandidateForm.scrutinyNotes,
        resultOutcome: newCandidateForm.resultOutcome
      };

      const res = await electoralHubService.createNomination(payload);
      if (res && res.success) {
        showSuccess(`Candidate ${payload.candidateName} enrolled successfully`);
        setIsEnrollModalOpen(false);
        setNewCandidateForm({
          candidateName: '',
          partyId: '',
          partyName: '',
          partyAbbr: '',
          isIndependent: false,
          symbolAllocated: '',
          electionType: 'Vidhan Sabha',
          electionYear: 2027,
          nominationNumber: '',
          stateId: 1,
          acId: '',
          pcId: '',
          wardId: '',
          nominationFilingDate: new Date().toISOString().slice(0, 10),
          affidavitUrl: '',
          lifecycleStage: 'NOMINATION_FILED',
          scrutinyStatus: 'Accepted',
          scrutinyNotes: '',
          resultOutcome: 'Under Contest'
        });
        fetchCandidates(true);
      } else {
        showError(res?.error || 'Failed to enroll candidate');
      }
    } catch (err) {
      showError('Error enrolling candidate: ' + err.message);
    } finally {
      setSubmittingEnroll(false);
    }
  };

  // Edit Candidate Modal Handlers
  const handleOpenEditModal = (candidate) => {
    setEditCandidateModal({
      id: candidate.id,
      candidateName: candidate.candidate_name || candidate.candidateName || '',
      partyId: candidate.party_id || candidate.partyId || '',
      partyName: candidate.party_name || candidate.partyName || '',
      partyAbbr: candidate.party_abbr || candidate.partyAbbr || '',
      isIndependent: Boolean(candidate.is_independent || candidate.isIndependent),
      symbolAllocated: candidate.symbol_allocated || candidate.symbolAllocated || '',
      electionType: candidate.election_type || candidate.electionType || 'Vidhan Sabha',
      electionYear: candidate.election_year || candidate.electionYear || 2027,
      nominationNumber: candidate.nomination_number || candidate.nominationNumber || '',
      stateId: candidate.state_id || candidate.stateId || 1,
      acId: candidate.ac_id || candidate.acId || '',
      pcId: candidate.pc_id || candidate.pcId || '',
      wardId: candidate.ward_id || candidate.wardId || '',
      nominationFilingDate: candidate.nomination_filing_date 
        ? String(candidate.nomination_filing_date).slice(0, 10) 
        : new Date().toISOString().slice(0, 10),
      affidavitUrl: candidate.affidavit_url || candidate.affidavitUrl || '',
      lifecycleStage: candidate.lifecycle_stage || candidate.lifecycleStage || 'NOMINATION_FILED',
      scrutinyStatus: candidate.scrutiny_status || candidate.scrutinyStatus || 'Accepted',
      scrutinyNotes: candidate.scrutiny_notes || candidate.scrutinyNotes || '',
      resultOutcome: candidate.result_outcome || candidate.resultOutcome || 'Under Contest'
    });
  };

  const handleEditStateChange = (newStateId) => {
    setEditCandidateModal(prev => ({
      ...prev,
      stateId: newStateId,
      pcId: '',
      acId: ''
    }));
  };

  const handleEditPcChange = (newPcId) => {
    setEditCandidateModal(prev => {
      let nextAcId = prev.acId;
      if (newPcId && prev.acId) {
        const currentAc = acs.find(a => String(a.id) === String(prev.acId));
        if (currentAc && (currentAc.pc_id || currentAc.pcId) && String(currentAc.pc_id || currentAc.pcId) !== String(newPcId)) {
          nextAcId = '';
        }
      }
      return {
        ...prev,
        pcId: newPcId,
        acId: nextAcId
      };
    });
  };

  const handleEditPartyChange = (selectedPartyId) => {
    if (!selectedPartyId) {
      setEditCandidateModal(prev => ({
        ...prev,
        partyId: '',
        partyName: '',
        partyAbbr: '',
        symbolAllocated: ''
      }));
      return;
    }

    const party = parties.find(p => String(p.id) === String(selectedPartyId));
    if (party) {
      const mapping = partySymbolMappings.find(m => String(m.party_id) === String(party.id));
      const symName = mapping?.symbol_name || party.symbol_name || '';

      setEditCandidateModal(prev => ({
        ...prev,
        partyId: party.id,
        partyName: party.name,
        partyAbbr: party.abbr,
        isIndependent: false,
        symbolAllocated: symName || prev.symbolAllocated
      }));
    }
  };

  const handleEditIndependentToggle = (checked) => {
    setEditCandidateModal(prev => {
      if (checked) {
        return {
          ...prev,
          isIndependent: true,
          partyId: '',
          partyName: 'Independent Candidate',
          partyAbbr: 'IND',
          symbolAllocated: 'Free Symbol Roster'
        };
      } else {
        return {
          ...prev,
          isIndependent: false,
          partyId: '',
          partyName: '',
          partyAbbr: '',
          symbolAllocated: ''
        };
      }
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editCandidateModal.candidateName.trim()) {
      showError('Please enter candidate full name');
      return;
    }
    if (!editCandidateModal.isIndependent && !editCandidateModal.partyId) {
      showError('Please select a registered political party or register as an Independent candidate.');
      return;
    }

    setSubmittingEdit(true);
    try {
      const payload = {
        candidateName: editCandidateModal.candidateName.trim(),
        partyId: editCandidateModal.partyId ? parseInt(editCandidateModal.partyId, 10) : null,
        partyName: editCandidateModal.partyName,
        partyAbbr: editCandidateModal.partyAbbr,
        isIndependent: editCandidateModal.isIndependent,
        symbolAllocated: editCandidateModal.symbolAllocated,
        electionType: editCandidateModal.electionType,
        electionYear: parseInt(editCandidateModal.electionYear, 10) || 2027,
        nominationNumber: editCandidateModal.nominationNumber.trim(),
        stateId: editCandidateModal.stateId ? parseInt(editCandidateModal.stateId, 10) : 1,
        acId: editCandidateModal.acId ? parseInt(editCandidateModal.acId, 10) : null,
        pcId: editCandidateModal.pcId ? parseInt(editCandidateModal.pcId, 10) : null,
        wardId: editCandidateModal.wardId ? parseInt(editCandidateModal.wardId, 10) : null,
        nominationFilingDate: editCandidateModal.nominationFilingDate,
        affidavitUrl: editCandidateModal.affidavitUrl,
        lifecycleStage: editCandidateModal.lifecycleStage,
        scrutinyStatus: editCandidateModal.scrutinyStatus,
        scrutinyNotes: editCandidateModal.scrutinyNotes,
        resultOutcome: editCandidateModal.resultOutcome
      };

      const res = await electoralHubService.updateCandidate(editCandidateModal.id, payload);
      if (res && res.success) {
        showSuccess(`Candidate ${payload.candidateName} updated successfully`);
        setEditCandidateModal(null);
        if (inspectCandidate && inspectCandidate.id === editCandidateModal.id) {
          setInspectCandidate(null);
        }
        fetchCandidates(true);
      } else {
        showError(res?.error || 'Failed to update candidate');
      }
    } catch (err) {
      showError('Error updating candidate: ' + err.message);
    } finally {
      setSubmittingEdit(false);
    }
  };

  // Export CSV
  const handleExportCSV = async () => {
    try {
      showInfo('Preparing candidate export data...');
      const fullRes = await electoralHubService.getNominations({
        limit: 1000,
        search: debouncedSearch,
        stage: selectedStatus !== 'ALL' && !['Accepted', 'Under Scrutiny', 'Pending', 'Rejected'].includes(selectedStatus)
          ? selectedStatus
          : (selectedStage !== 'ALL' ? selectedStage : undefined),
        scrutinyStatus: selectedStatus !== 'ALL' && ['Accepted', 'Under Scrutiny', 'Pending', 'Rejected'].includes(selectedStatus)
          ? selectedStatus
          : (selectedScrutiny !== 'ALL' ? selectedScrutiny : undefined),
        party: selectedParty !== 'ALL' ? selectedParty : undefined,
        electionType: selectedElectionType !== 'ALL' ? selectedElectionType : undefined
      });

      const records = fullRes?.data || candidates;
      if (!records || records.length === 0) {
        showError('No candidates available to export');
        return;
      }

      const headers = [
        'ID',
        'Nomination Number',
        'Candidate Name',
        'Party',
        'Party Abbr',
        'Is Independent',
        'Symbol Allocated',
        'Assembly Constituency (AC)',
        'AC Code',
        'Parliamentary Constituency (PC)',
        'State',
        'Election Type',
        'Election Year',
        'Lifecycle Stage',
        'Scrutiny Status',
        'Result Outcome',
        'Filing Date'
      ];

      const rows = records.map(c => [
        c.id,
        c.nomination_number || '',
        c.candidate_name || '',
        c.party_name || '',
        c.party_abbr || '',
        c.is_independent ? 'Yes' : 'No',
        c.symbol_allocated || '',
        c.ac_name || '',
        c.ac_code || '',
        c.pc_name || '',
        c.state_name || '',
        c.election_type || '',
        c.election_year || '',
        c.lifecycle_stage || '',
        c.scrutiny_status || '',
        c.result_outcome || '',
        c.nomination_filing_date || c.created_at || ''
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'type: text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `candidates_registry_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showSuccess(`Exported ${records.length} candidate records to CSV`);
    } catch (err) {
      showError('Failed to export CSV: ' + err.message);
    }
  };

  // Helper badge renderers
  const renderStageBadge = (stage) => {
    const cfg = LIFECYCLE_STAGES.find(s => s.id === stage);
    const label = cfg ? cfg.label : (stage ? stage.replace(/_/g, ' ') : 'Filed');
    const color = cfg ? cfg.color : 'bg-slate-100 text-slate-700 border-slate-200';

    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${color}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
        {label}
      </span>
    );
  };

  const renderScrutinyBadge = (status) => {
    const cfg = SCRUTINY_STATUSES.find(s => s.id === status);
    const IconComp = cfg ? cfg.icon : CheckCircle2;
    const color = cfg ? cfg.color : 'bg-emerald-100 text-emerald-800 border-emerald-300';
    const label = status || 'Accepted';

    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${color}`}>
        <IconComp className="w-3 h-3" />
        {label}
      </span>
    );
  };

  const enrollSymbols = getSymbolsForParty(newCandidateForm.partyId, newCandidateForm.isIndependent);
  const editSymbols = editCandidateModal ? getSymbolsForParty(editCandidateModal.partyId, editCandidateModal.isIndependent) : [];

  const enrollStatePcs = useMemo(() => {
    if (!newCandidateForm.stateId) return pcs;
    return pcs.filter(p => String(p.stateId || p.state_id) === String(newCandidateForm.stateId));
  }, [pcs, newCandidateForm.stateId]);

  const enrollPcAcs = useMemo(() => {
    return acs.filter(a => {
      const matchesState = !newCandidateForm.stateId || String(a.stateId || a.state_id) === String(newCandidateForm.stateId);
      const matchesPc = !newCandidateForm.pcId || String(a.pcId || a.pc_id) === String(newCandidateForm.pcId);
      return matchesState && matchesPc;
    });
  }, [acs, newCandidateForm.stateId, newCandidateForm.pcId]);

  const editStatePcs = useMemo(() => {
    if (!editCandidateModal?.stateId) return pcs;
    return pcs.filter(p => String(p.stateId || p.state_id) === String(editCandidateModal.stateId));
  }, [pcs, editCandidateModal?.stateId]);

  const editPcAcs = useMemo(() => {
    if (!editCandidateModal) return [];
    return acs.filter(a => {
      const matchesState = !editCandidateModal.stateId || String(a.stateId || a.state_id) === String(editCandidateModal.stateId);
      const matchesPc = !editCandidateModal.pcId || String(a.pcId || a.pc_id) === String(editCandidateModal.pcId);
      return matchesState && matchesPc;
    });
  }, [acs, editCandidateModal?.stateId, editCandidateModal?.pcId]);

  return (
    <div id="candidate-management-view" className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* 1. TOP HEADER & METRIC SUMMARY */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-6 rounded-3xl border border-slate-700 shadow-xl text-white">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <CheckCircle2 className="w-3.5 h-3.5" />
                NEON POSTGRESQL AUTHORITATIVE STORE
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-indigo-500/30 text-indigo-200 border border-indigo-500/30">
                Table: <span className="font-bold text-white">candidate_nominations</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-purple-500/30 text-purple-200 border border-purple-500/30">
                Total Contenders: {stats.total || paginationMeta.totalRecords}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <Users className="w-7 h-7 text-indigo-400 shrink-0" />
              <span>Candidate Management</span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Full-lifecycle electoral candidate registry, ECI nomination filings, ballot symbol allocations, and legal scrutiny status tracking across Assembly and Parliamentary constituencies.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              id="refresh-candidates-btn"
              onClick={() => fetchCandidates(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 text-xs sm:text-sm font-semibold rounded-xl border border-slate-600 transition shadow-sm"
              title="Refresh database records"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-indigo-400' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            <button
              id="export-candidates-csv-btn"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 text-xs sm:text-sm font-semibold rounded-xl border border-slate-600 transition shadow-sm"
              title="Export filtered records to CSV"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Export CSV</span>
            </button>

            <button
              id="enroll-candidate-btn"
              onClick={() => setIsEnrollModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs sm:text-sm font-bold rounded-xl shadow-md transition"
            >
              <Plus className="w-4 h-4" />
              <span>+ Enroll Candidate</span>
            </button>
          </div>
        </div>

        {/* Status Breakdown KPI Cards - Interactive Filter Triggers */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-slate-800">
          <button
            type="button"
            onClick={() => handleResetFilters()}
            className={`text-left p-3 rounded-2xl border transition text-white ${
              selectedStatus === 'ALL' && selectedStage === 'ALL' && selectedScrutiny === 'ALL' && selectedParty === 'ALL'
                ? 'bg-indigo-600/30 border-indigo-400 ring-2 ring-indigo-400/40'
                : 'bg-slate-800/60 border-slate-700/80 hover:bg-slate-800 hover:border-slate-600'
            }`}
          >
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Candidates</div>
            <div className="text-xl sm:text-2xl font-black text-white mt-1">{stats.total || paginationMeta.totalRecords}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Click to show all</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedStatus('CONTESTING_CANDIDATE');
              setSelectedStage('ALL');
              setSelectedScrutiny('ALL');
              setCurrentPage(1);
            }}
            className={`text-left p-3 rounded-2xl border transition ${
              selectedStatus === 'CONTESTING_CANDIDATE' || selectedStage === 'CONTESTING_CANDIDATE'
                ? 'bg-emerald-500/20 border-emerald-400 ring-2 ring-emerald-400/40'
                : 'bg-slate-800/60 border-slate-700/80 hover:bg-slate-800 hover:border-slate-600'
            }`}
          >
            <div className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">Contesting</div>
            <div className="text-xl sm:text-2xl font-black text-emerald-300 mt-1">{stats.contesting}</div>
            <div className="text-[10px] text-emerald-400/80 mt-0.5">Final ballot list</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedStatus('SYMBOL_ALLOCATED');
              setSelectedStage('ALL');
              setSelectedScrutiny('ALL');
              setCurrentPage(1);
            }}
            className={`text-left p-3 rounded-2xl border transition ${
              selectedStatus === 'SYMBOL_ALLOCATED' || selectedStage === 'SYMBOL_ALLOCATED'
                ? 'bg-purple-500/20 border-purple-400 ring-2 ring-purple-400/40'
                : 'bg-slate-800/60 border-slate-700/80 hover:bg-slate-800 hover:border-slate-600'
            }`}
          >
            <div className="text-[11px] font-semibold text-purple-400 uppercase tracking-wider">Symbols Given</div>
            <div className="text-xl sm:text-2xl font-black text-purple-300 mt-1">{stats.symbolAllocated}</div>
            <div className="text-[10px] text-purple-400/80 mt-0.5">Allocated by ECI</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedStatus('SCRUTINY_APPROVED');
              setSelectedStage('ALL');
              setSelectedScrutiny('ALL');
              setCurrentPage(1);
            }}
            className={`text-left p-3 rounded-2xl border transition ${
              selectedStatus === 'SCRUTINY_APPROVED' || selectedStage === 'SCRUTINY_APPROVED'
                ? 'bg-teal-500/20 border-teal-400 ring-2 ring-teal-400/40'
                : 'bg-slate-800/60 border-slate-700/80 hover:bg-slate-800 hover:border-slate-600'
            }`}
          >
            <div className="text-[11px] font-semibold text-teal-400 uppercase tracking-wider">Scrutiny Approved</div>
            <div className="text-xl sm:text-2xl font-black text-teal-300 mt-1">{stats.approved}</div>
            <div className="text-[10px] text-teal-400/80 mt-0.5">Legal cleared</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedStatus('NOMINATION_FILED');
              setSelectedStage('ALL');
              setSelectedScrutiny('ALL');
              setCurrentPage(1);
            }}
            className={`text-left p-3 rounded-2xl border transition ${
              selectedStatus === 'NOMINATION_FILED' || selectedStage === 'NOMINATION_FILED'
                ? 'bg-blue-500/20 border-blue-400 ring-2 ring-blue-400/40'
                : 'bg-slate-800/60 border-slate-700/80 hover:bg-slate-800 hover:border-slate-600'
            }`}
          >
            <div className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider">Nominations Filed</div>
            <div className="text-xl sm:text-2xl font-black text-blue-300 mt-1">{stats.filed}</div>
            <div className="text-[10px] text-blue-400/80 mt-0.5">Under processing</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedParty(prev => (prev === 'IND' ? 'ALL' : 'IND'));
              setCurrentPage(1);
            }}
            className={`text-left p-3 rounded-2xl border transition ${
              selectedParty === 'IND'
                ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/40'
                : 'bg-slate-800/60 border-slate-700/80 hover:bg-slate-800 hover:border-slate-600'
            }`}
          >
            <div className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">Independents</div>
            <div className="text-xl sm:text-2xl font-black text-amber-300 mt-1">{stats.independent}</div>
            <div className="text-[10px] text-amber-400/80 mt-0.5">Non-party contenders</div>
          </button>
        </div>
      </div>

      {/* 2. SEARCH & FILTER TOOLBAR */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        {/* Status Quick-Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin text-xs">
          <span className="text-slate-400 font-semibold uppercase text-[10px] shrink-0 mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Status:
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedStatus('ALL');
              setSelectedStage('ALL');
              setSelectedScrutiny('ALL');
              setCurrentPage(1);
            }}
            className={`px-3 py-1 rounded-full font-bold whitespace-nowrap transition ${
              selectedStatus === 'ALL' && selectedStage === 'ALL' && selectedScrutiny === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Candidates
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedStatus('CONTESTING_CANDIDATE');
              setSelectedStage('ALL');
              setSelectedScrutiny('ALL');
              setCurrentPage(1);
            }}
            className={`px-3 py-1 rounded-full font-bold whitespace-nowrap transition ${
              selectedStatus === 'CONTESTING_CANDIDATE' || selectedStage === 'CONTESTING_CANDIDATE'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
            }`}
          >
            Contesting ({stats.contesting || 0})
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedStatus('SCRUTINY_APPROVED');
              setSelectedStage('ALL');
              setSelectedScrutiny('ALL');
              setCurrentPage(1);
            }}
            className={`px-3 py-1 rounded-full font-bold whitespace-nowrap transition ${
              selectedStatus === 'SCRUTINY_APPROVED' || selectedStage === 'SCRUTINY_APPROVED'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200'
            }`}
          >
            Scrutiny Approved ({stats.approved || 0})
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedStatus('SYMBOL_ALLOCATED');
              setSelectedStage('ALL');
              setSelectedScrutiny('ALL');
              setCurrentPage(1);
            }}
            className={`px-3 py-1 rounded-full font-bold whitespace-nowrap transition ${
              selectedStatus === 'SYMBOL_ALLOCATED' || selectedStage === 'SYMBOL_ALLOCATED'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200'
            }`}
          >
            Symbol Allocated ({stats.symbolAllocated || 0})
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedStatus('NOMINATION_FILED');
              setSelectedStage('ALL');
              setSelectedScrutiny('ALL');
              setCurrentPage(1);
            }}
            className={`px-3 py-1 rounded-full font-bold whitespace-nowrap transition ${
              selectedStatus === 'NOMINATION_FILED' || selectedStage === 'NOMINATION_FILED'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'
            }`}
          >
            Nomination Filed ({stats.filed || 0})
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedStatus('Accepted');
              setSelectedStage('ALL');
              setSelectedScrutiny('Accepted');
              setCurrentPage(1);
            }}
            className={`px-3 py-1 rounded-full font-bold whitespace-nowrap transition ${
              selectedStatus === 'Accepted' || selectedScrutiny === 'Accepted'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Accepted
          </button>
        </div>

        {/* Search Input & Select Controls */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate name, nomination #, party, symbol, AC..."
              className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Primary Status Filter */}
            <div className="flex items-center gap-1.5">
              <label htmlFor="candidate-status-filter" className="text-xs font-semibold text-slate-600 hidden sm:inline">Status:</label>
              <select
                id="candidate-status-filter"
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  setSelectedStage('ALL');
                  setSelectedScrutiny('ALL');
                  setCurrentPage(1);
                }}
                className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Statuses</option>
                <optgroup label="Lifecycle Status">
                  <option value="NOMINATION_FILED">Nomination Filed</option>
                  <option value="NOMINATION_SCRUTINIZED">ECI Scrutinized</option>
                  <option value="SCRUTINY_APPROVED">Scrutiny Approved</option>
                  <option value="SYMBOL_ALLOCATED">Symbol Allocated</option>
                  <option value="CONTESTING_CANDIDATE">Contesting Candidate</option>
                  <option value="ACTIVE_CAMPAIGN">Active Campaign</option>
                  <option value="POLLING_DAY">Polling Day</option>
                  <option value="RESULT_DECLARED">Result Declared</option>
                </optgroup>
                <optgroup label="Legal Scrutiny">
                  <option value="Accepted">Scrutiny: Accepted</option>
                  <option value="Under Scrutiny">Scrutiny: Under Scrutiny</option>
                  <option value="Pending">Scrutiny: Pending</option>
                  <option value="Rejected">Scrutiny: Rejected</option>
                </optgroup>
              </select>
            </div>

            {/* Stage / Lifecycle Filter */}
            <div className="flex items-center gap-1.5">
              <label htmlFor="stage-filter-select" className="text-xs font-semibold text-slate-600 hidden sm:inline">Stage:</label>
              <select
                id="stage-filter-select"
                value={selectedStage}
                onChange={(e) => {
                  setSelectedStage(e.target.value);
                  setSelectedStatus('ALL');
                  setCurrentPage(1);
                }}
                className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Lifecycle Stages</option>
                {LIFECYCLE_STAGES.map(s => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>

            {/* Scrutiny Status Filter */}
            <div className="flex items-center gap-1.5">
              <label htmlFor="scrutiny-filter-select" className="text-xs font-semibold text-slate-600 hidden sm:inline">Scrutiny:</label>
              <select
                id="scrutiny-filter-select"
                value={selectedScrutiny}
                onChange={(e) => {
                  setSelectedScrutiny(e.target.value);
                  setSelectedStatus('ALL');
                  setCurrentPage(1);
                }}
                className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Scrutiny Statuses</option>
                <option value="Accepted">Accepted</option>
                <option value="Under Scrutiny">Under Scrutiny</option>
                <option value="Pending">Pending</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            {/* Party Filter */}
            <div className="flex items-center gap-1.5">
              <label htmlFor="party-filter-select" className="text-xs font-semibold text-slate-600 hidden sm:inline">Party:</label>
              <select
                id="party-filter-select"
                value={selectedParty}
                onChange={(e) => {
                  setSelectedParty(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Parties</option>
                {parties.length > 0 ? parties.map(p => (
                  <option key={p.id} value={p.abbr}>{p.abbr} ({p.name})</option>
                )) : COMMON_PARTIES.map(p => (
                  <option key={p.abbr} value={p.abbr}>{p.abbr} ({p.name})</option>
                ))}
              </select>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center border border-slate-300 rounded-xl p-0.5 bg-slate-50">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${viewMode === 'grid' ? 'bg-white shadow-sm text-indigo-700 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
                title="Data Grid / Table View"
              >
                <TableIcon className="w-4 h-4" />
                <span className="hidden md:inline">Table</span>
              </button>
              <button
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${viewMode === 'cards' ? 'bg-white shadow-sm text-indigo-700 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
                title="Card Tiles View"
              >
                <LayoutGrid className="w-4 h-4" />
                <span className="hidden md:inline">Cards</span>
              </button>
            </div>
          </div>
        </div>

        {/* Active Filters Bar */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500 font-medium flex items-center gap-1">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Active Filters:
            </span>

            {searchQuery && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                Search: "{searchQuery}"
                <button onClick={() => setSearchQuery('')} className="hover:text-rose-600"><X className="w-3 h-3" /></button>
              </span>
            )}

            {selectedStatus !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                Status: {LIFECYCLE_STAGES.find(s => s.id === selectedStatus)?.label || selectedStatus}
                <button onClick={() => setSelectedStatus('ALL')} className="hover:text-rose-600"><X className="w-3 h-3" /></button>
              </span>
            )}

            {selectedStage !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Stage: {LIFECYCLE_STAGES.find(s => s.id === selectedStage)?.label || selectedStage}
                <button onClick={() => setSelectedStage('ALL')} className="hover:text-rose-600"><X className="w-3 h-3" /></button>
              </span>
            )}

            {selectedScrutiny !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                Scrutiny: {selectedScrutiny}
                <button onClick={() => setSelectedScrutiny('ALL')} className="hover:text-rose-600"><X className="w-3 h-3" /></button>
              </span>
            )}

            {selectedParty !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                Party: {selectedParty}
                <button onClick={() => setSelectedParty('ALL')} className="hover:text-rose-600"><X className="w-3 h-3" /></button>
              </span>
            )}

            <button
              id="clear-all-filters-btn"
              onClick={handleResetFilters}
              className="text-xs text-rose-600 hover:text-rose-700 font-bold underline ml-2"
            >
              Reset all filters
            </button>
          </div>
        )}
      </div>

      {/* 3. MAIN CANDIDATES DISPLAY (TABLE / CARDS) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
            <p className="text-sm font-semibold text-slate-600">Querying candidates from PostgreSQL database...</p>
          </div>
        ) : candidates.length === 0 ? (
          <div className="py-16 text-center px-4 space-y-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800">No candidates match your filters</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              No nominations found for the selected criteria. Try loosening your search terms or clearing the status filters.
            </p>
            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          /* DATA GRID / TABLE VIEW */
          <div className="overflow-x-auto">
            <table id="candidates-data-grid" className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-4">
                    <button
                      onClick={() => handleSort('id')}
                      className="flex items-center gap-1 hover:text-indigo-600 font-bold"
                    >
                      <span>ID</span>
                      {sortBy === 'id' ? (sortOrder === 'ASC' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-40" />}
                    </button>
                  </th>
                  <th className="py-3.5 px-4">
                    <button
                      onClick={() => handleSort('candidate_name')}
                      className="flex items-center gap-1 hover:text-indigo-600 font-bold"
                    >
                      <span>Candidate & Nomination</span>
                      {sortBy === 'candidate_name' ? (sortOrder === 'ASC' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-40" />}
                    </button>
                  </th>
                  <th className="py-3.5 px-4">
                    <button
                      onClick={() => handleSort('party_name')}
                      className="flex items-center gap-1 hover:text-indigo-600 font-bold"
                    >
                      <span>Party & Symbol</span>
                      {sortBy === 'party_name' ? (sortOrder === 'ASC' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-40" />}
                    </button>
                  </th>
                  <th className="py-3.5 px-4">
                    <button
                      onClick={() => handleSort('constituency')}
                      className="flex items-center gap-1 hover:text-indigo-600 font-bold"
                    >
                      <span>Constituency</span>
                      {sortBy === 'constituency' ? (sortOrder === 'ASC' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-40" />}
                    </button>
                  </th>
                  <th className="py-3.5 px-4">
                    <button
                      onClick={() => handleSort('lifecycle_stage')}
                      className="flex items-center gap-1 hover:text-indigo-600 font-bold"
                    >
                      <span>Lifecycle Stage</span>
                      {sortBy === 'lifecycle_stage' ? (sortOrder === 'ASC' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-40" />}
                    </button>
                  </th>
                  <th className="py-3.5 px-4">
                    <button
                      onClick={() => handleSort('scrutiny_status')}
                      className="flex items-center gap-1 hover:text-indigo-600 font-bold"
                    >
                      <span>Scrutiny Status</span>
                      {sortBy === 'scrutiny_status' ? (sortOrder === 'ASC' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-40" />}
                    </button>
                  </th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {candidates.map((cand) => {
                  const initials = (cand.candidate_name || 'Candidate')
                    .split(' ')
                    .map(n => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase();

                  const partyAbbr = cand.party_abbr || (cand.is_independent ? 'IND' : 'IND');

                  return (
                    <tr
                      key={cand.id}
                      className="hover:bg-slate-50/90 transition-colors group cursor-pointer"
                      onClick={() => setInspectCandidate(cand)}
                    >
                      {/* ID */}
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 font-semibold">
                        #{cand.id}
                      </td>

                      {/* Candidate Name & Nomination Number */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-black text-xs flex items-center justify-center shadow-sm shrink-0">
                            {initials}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 group-hover:text-indigo-600 transition flex items-center gap-1.5">
                              {cand.candidate_name}
                              {cand.is_independent && (
                                <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-100 text-slate-600 font-mono font-bold">
                                  IND
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500">
                              {cand.nomination_number || 'NOM-PENDING'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Party & Symbol */}
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-800 text-xs">
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-slate-100 border border-slate-200">
                              {partyAbbr}
                            </span>
                            <span className="truncate max-w-[160px] text-slate-600">{cand.party_name || 'Independent'}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1">
                            <Award className="w-3 h-3 text-amber-500" />
                            <span>Symbol: <strong className="text-slate-700">{cand.symbol_allocated || 'Unallocated'}</strong></span>
                          </div>
                        </div>
                      </td>

                      {/* Constituency */}
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <div className="font-medium text-slate-800 text-xs flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            <span>{cand.ac_name || 'General AC'}</span>
                            {cand.ac_code && (
                              <span className="text-[10px] font-mono text-slate-500 font-bold">
                                ({cand.ac_code})
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {cand.election_type || 'Vidhan Sabha'} • {cand.election_year || 2027}
                          </div>
                        </div>
                      </td>

                      {/* Lifecycle Stage */}
                      <td className="py-3 px-4">
                        {renderStageBadge(cand.lifecycle_stage)}
                      </td>

                      {/* Scrutiny Status */}
                      <td className="py-3 px-4">
                        {renderScrutinyBadge(cand.scrutiny_status)}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setInspectCandidate(cand)}
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-indigo-600 transition"
                            title="Inspect Candidate Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEditModal(cand)}
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-emerald-600 transition flex items-center gap-1"
                            title="Edit Candidate Details"
                          >
                            <Edit3 className="w-4 h-4 text-emerald-600" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* CARDS VIEW */
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {candidates.map((cand) => {
              const initials = (cand.candidate_name || 'Candidate')
                .split(' ')
                .map(n => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();

              return (
                <div
                  key={cand.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-300 hover:shadow-md transition space-y-4 cursor-pointer"
                  onClick={() => setInspectCandidate(cand)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-black text-sm flex items-center justify-center shadow shrink-0">
                        {initials}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-base">{cand.candidate_name}</h4>
                        <span className="text-xs font-mono text-slate-500">{cand.nomination_number}</span>
                      </div>
                    </div>
                    {renderScrutinyBadge(cand.scrutiny_status)}
                  </div>

                  <div className="space-y-2 text-xs border-t border-slate-100 pt-3">
                    <div className="flex justify-between items-center text-slate-600">
                      <span>Political Party:</span>
                      <span className="font-bold text-slate-800 flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 font-mono font-bold">
                          {cand.party_abbr || 'IND'}
                        </span>
                        {cand.party_name || 'Independent'}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-600">
                      <span>Symbol Allocated:</span>
                      <span className="font-bold text-amber-700 flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" />
                        {cand.symbol_allocated || 'Under Allocation'}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-600">
                      <span>Constituency:</span>
                      <span className="font-semibold text-slate-800">
                        {cand.ac_name || 'General AC'} {cand.ac_code ? `(${cand.ac_code})` : ''}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-600">
                      <span>Election:</span>
                      <span className="text-slate-700 font-medium">
                        {cand.election_type || 'Vidhan Sabha'} ({cand.election_year || 2027})
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                    <div>{renderStageBadge(cand.lifecycle_stage)}</div>

                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleOpenEditModal(cand)}
                        className="px-3 py-1.5 text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg transition"
                      >
                        Edit Details
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 4. PAGINATION FOOTER */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span>
              Showing <strong className="text-slate-900">{paginationMeta.totalRecords > 0 ? ((currentPage - 1) * pageSize) + 1 : 0}</strong> to{' '}
              <strong className="text-slate-900">{Math.min(currentPage * pageSize, paginationMeta.totalRecords)}</strong> of{' '}
              <strong className="text-slate-900">{paginationMeta.totalRecords}</strong> candidates
            </span>

            <div className="flex items-center gap-1.5 ml-2">
              <label htmlFor="limit-select" className="text-slate-500 hidden sm:inline">Per page:</label>
              <select
                id="limit-select"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(parseInt(e.target.value, 10));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          {/* Navigation controls */}
          <div className="flex items-center gap-1.5">
            <button
              id="first-page-btn"
              onClick={() => setCurrentPage(1)}
              disabled={currentPage <= 1 || loading}
              className="p-2 bg-white border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="First Page"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button
              id="prev-page-btn"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage <= 1 || loading}
              className="p-2 bg-white border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Page indicator pill */}
            <div className="px-3 py-1.5 text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-lg shadow-xs">
              Page {currentPage} of {Math.max(1, paginationMeta.totalPages)}
            </div>

            <button
              id="next-page-btn"
              onClick={() => setCurrentPage(prev => Math.min(paginationMeta.totalPages, prev + 1))}
              disabled={currentPage >= paginationMeta.totalPages || loading}
              className="p-2 bg-white border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              id="last-page-btn"
              onClick={() => setCurrentPage(paginationMeta.totalPages)}
              disabled={currentPage >= paginationMeta.totalPages || loading}
              className="p-2 bg-white border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Last Page"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 5. CANDIDATE INSPECTION DRAWER / MODAL */}
      {inspectCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex justify-end transition-opacity">
          <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-6 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex justify-between items-start">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-500 text-white font-black text-xl flex items-center justify-center shadow-md">
                  {(inspectCandidate.candidate_name || 'C')
                    .split(' ')
                    .map(n => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">{inspectCandidate.candidate_name}</h3>
                  <div className="flex items-center gap-2 text-xs text-indigo-200 mt-1 font-mono">
                    <span>{inspectCandidate.nomination_number}</span>
                    <span>•</span>
                    <span>ID #{inspectCandidate.id}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setInspectCandidate(null)}
                className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Status Chips */}
              <div className="flex flex-wrap gap-2.5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Lifecycle Stage</div>
                  {renderStageBadge(inspectCandidate.lifecycle_stage)}
                </div>
                <div className="ml-auto">
                  <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Scrutiny Status</div>
                  {renderScrutinyBadge(inspectCandidate.scrutiny_status)}
                </div>
              </div>

              {/* Political Party & Symbol */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Party & Allocation</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                    <div className="text-[11px] text-slate-500">Affiliation</div>
                    <div className="font-bold text-slate-800 text-sm mt-0.5 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-xs font-bold">
                        {inspectCandidate.party_abbr || 'IND'}
                      </span>
                      {inspectCandidate.party_name || 'Independent'}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                    <div className="text-[11px] text-slate-500">Allocated Symbol</div>
                    <div className="font-bold text-amber-700 text-sm mt-0.5 flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-amber-500" />
                      {inspectCandidate.symbol_allocated || 'Awaiting Allocation'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Electoral Geography */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Constituency Details</h4>
                <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Assembly Constituency (AC):</span>
                    <span className="font-bold text-slate-800">
                      {inspectCandidate.ac_name || 'Not assigned'} {inspectCandidate.ac_code ? `(${inspectCandidate.ac_code})` : ''}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Parliamentary Constituency (PC):</span>
                    <span className="font-bold text-slate-800">
                      {inspectCandidate.pc_name || 'Not assigned'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">State / UT:</span>
                    <span className="font-bold text-slate-800">{inspectCandidate.state_name || 'Uttar Pradesh'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Election Type:</span>
                    <span className="font-bold text-slate-800">{inspectCandidate.election_type || 'Vidhan Sabha'} ({inspectCandidate.election_year || 2027})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Contest Outcome:</span>
                    <span className="font-semibold text-indigo-700">{inspectCandidate.result_outcome || 'Under Contest'}</span>
                  </div>
                </div>
              </div>

              {/* Interactive Stage Transition Bar */}
              <div className="space-y-3 p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    Quick Stage Progression
                  </h4>
                  <span className="text-[10px] font-semibold text-indigo-700">Persists to Database</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    disabled={updatingStage}
                    onClick={() => handleUpdateStage(inspectCandidate.id, 'SYMBOL_ALLOCATED', 'Accepted')}
                    className="p-2.5 bg-white hover:bg-purple-50 border border-purple-200 rounded-xl text-xs font-bold text-purple-800 text-left transition flex items-center justify-between"
                  >
                    <span>Symbol Allocated</span>
                    <Check className="w-3.5 h-3.5 text-purple-600" />
                  </button>
                  <button
                    disabled={updatingStage}
                    onClick={() => handleUpdateStage(inspectCandidate.id, 'CONTESTING_CANDIDATE', 'Accepted')}
                    className="p-2.5 bg-white hover:bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 text-left transition flex items-center justify-between"
                  >
                    <span>Contesting Ballot</span>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  </button>
                  <button
                    disabled={updatingStage}
                    onClick={() => handleUpdateStage(inspectCandidate.id, 'ACTIVE_CAMPAIGN', 'Accepted')}
                    className="p-2.5 bg-white hover:bg-blue-50 border border-blue-200 rounded-xl text-xs font-bold text-blue-800 text-left transition flex items-center justify-between"
                  >
                    <span>Active Campaign</span>
                    <Check className="w-3.5 h-3.5 text-blue-600" />
                  </button>
                  <button
                    disabled={updatingStage}
                    onClick={() => handleUpdateStage(inspectCandidate.id, 'NOMINATION_SCRUTINIZED', 'Rejected')}
                    className="p-2.5 bg-white hover:bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-800 text-left transition flex items-center justify-between"
                  >
                    <span>Reject Nomination</span>
                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                  </button>
                </div>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center">
              <button
                onClick={() => {
                  handleOpenEditModal(inspectCandidate);
                  setInspectCandidate(null);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow transition"
              >
                Edit Full Details
              </button>
              <button
                onClick={() => setInspectCandidate(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-xl transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. COMPLETE EDIT CANDIDATE MODAL */}
      {editCandidateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-150 my-8">
            <div className="flex justify-between items-start border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Edit Candidate Nomination</h3>
                  <p className="text-xs text-slate-500">
                    Modifying #{editCandidateModal.id}: {editCandidateModal.candidateName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditCandidateModal(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs max-h-[75vh] overflow-y-auto pr-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Candidate Name */}
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Full Candidate Name *</label>
                  <input
                    type="text"
                    required
                    value={editCandidateModal.candidateName}
                    onChange={(e) => setEditCandidateModal(prev => ({ ...prev, candidateName: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Independent Toggle */}
                <div className="sm:col-span-2 flex items-center gap-2 py-1">
                  <input
                    id="edit-independent-checkbox"
                    type="checkbox"
                    checked={editCandidateModal.isIndependent}
                    onChange={(e) => handleEditIndependentToggle(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                  />
                  <label htmlFor="edit-independent-checkbox" className="font-semibold text-slate-800">
                    Register as an Independent (Non-Party) Candidate
                  </label>
                </div>

                {/* Database-Backed Party Dropdown */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Political Party *</label>
                  <select
                    disabled={editCandidateModal.isIndependent}
                    value={editCandidateModal.partyId || ''}
                    onChange={(e) => handleEditPartyChange(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                  >
                    <option value="">{editCandidateModal.isIndependent ? '-- Independent Candidate --' : '-- Select Party --'}</option>
                    {parties.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.abbr})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Party Abbreviation */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Party Abbreviation</label>
                  <input
                    type="text"
                    readOnly
                    value={editCandidateModal.partyAbbr}
                    className="w-full p-2.5 bg-slate-100 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-700 uppercase"
                  />
                </div>

                {/* Dependent Symbol Dropdown */}
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Allocated Ballot Symbol *</label>
                  {!editCandidateModal.isIndependent && editCandidateModal.partyId && editSymbols.length === 0 ? (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
                      No registered reserved symbol is available for this party.
                    </div>
                  ) : (
                    <select
                      value={editCandidateModal.symbolAllocated}
                      onChange={(e) => setEditCandidateModal(prev => ({ ...prev, symbolAllocated: e.target.value }))}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">-- Select Allocated Symbol --</option>
                      {editSymbols.map((s, idx) => (
                        <option key={idx} value={s.symbol_name}>
                          {s.symbol_name} {s.classification ? `(${s.classification})` : ''}
                        </option>
                      ))}
                      {editCandidateModal.symbolAllocated && !editSymbols.some(s => s.symbol_name === editCandidateModal.symbolAllocated) && (
                        <option value={editCandidateModal.symbolAllocated}>{editCandidateModal.symbolAllocated}</option>
                      )}
                    </select>
                  )}
                </div>

                {/* Nomination Number */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomination Number</label>
                  <input
                    type="text"
                    value={editCandidateModal.nominationNumber}
                    onChange={(e) => setEditCandidateModal(prev => ({ ...prev, nominationNumber: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Election Type */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Election Type</label>
                  <select
                    value={editCandidateModal.electionType}
                    onChange={(e) => setEditCandidateModal(prev => ({ ...prev, electionType: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Vidhan Sabha">Vidhan Sabha (Assembly)</option>
                    <option value="Lok Sabha">Lok Sabha (Parliamentary)</option>
                  </select>
                </div>

                {/* Election Year */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Election Year</label>
                  <input
                    type="number"
                    value={editCandidateModal.electionYear}
                    onChange={(e) => setEditCandidateModal(prev => ({ ...prev, electionYear: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* State */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">State / UT *</label>
                  <select
                    value={editCandidateModal.stateId}
                    onChange={(e) => handleEditStateChange(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    {states.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                {/* Parliamentary Constituency (PC) */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Parliamentary Constituency (PC)</label>
                  <select
                    value={editCandidateModal.pcId || ''}
                    onChange={(e) => handleEditPcChange(e.target.value)}
                    disabled={loadingPcs}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                  >
                    <option value="">{loadingPcs ? 'Loading PCs...' : '-- Select PC (Optional) --'}</option>
                    {editStatePcs.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.pcCode || p.pc_code || `PC #${p.id}`})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Assembly Constituency (AC) */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assembly Constituency (AC)</label>
                  <select
                    value={editCandidateModal.acId || ''}
                    onChange={(e) => setEditCandidateModal(prev => ({ ...prev, acId: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">-- Select AC --</option>
                    {editPcAcs.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.acCode || a.ac_code || `AC #${a.acNumber || a.ac_number || a.id}`})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Nomination Filing Date */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Filing Date</label>
                  <input
                    type="date"
                    value={editCandidateModal.nominationFilingDate}
                    onChange={(e) => setEditCandidateModal(prev => ({ ...prev, nominationFilingDate: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Affidavit URL */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Affidavit URL</label>
                  <input
                    type="text"
                    value={editCandidateModal.affidavitUrl}
                    onChange={(e) => setEditCandidateModal(prev => ({ ...prev, affidavitUrl: e.target.value }))}
                    placeholder="https://..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Lifecycle Stage */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Lifecycle Stage</label>
                  <select
                    value={editCandidateModal.lifecycleStage}
                    onChange={(e) => setEditCandidateModal(prev => ({ ...prev, lifecycleStage: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    {LIFECYCLE_STAGES.map(s => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                </div>

                {/* Scrutiny Status */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Scrutiny Status</label>
                  <select
                    value={editCandidateModal.scrutinyStatus}
                    onChange={(e) => setEditCandidateModal(prev => ({ ...prev, scrutinyStatus: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Accepted">Accepted</option>
                    <option value="Under Scrutiny">Under Scrutiny</option>
                    <option value="Pending">Pending</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>

                {/* Result Outcome */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Result Outcome</label>
                  <select
                    value={editCandidateModal.resultOutcome}
                    onChange={(e) => setEditCandidateModal(prev => ({ ...prev, resultOutcome: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Under Contest">Under Contest</option>
                    <option value="Elected">Elected</option>
                    <option value="Defeated">Defeated</option>
                    <option value="Withdrawn">Withdrawn</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>

                {/* Scrutiny Notes */}
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Scrutiny Notes</label>
                  <textarea
                    rows={2}
                    value={editCandidateModal.scrutinyNotes}
                    onChange={(e) => setEditCandidateModal(prev => ({ ...prev, scrutinyNotes: e.target.value }))}
                    placeholder="Enter official legal scrutiny remarks..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditCandidateModal(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow transition flex items-center gap-2"
                >
                  {submittingEdit && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{submittingEdit ? 'Saving Changes...' : 'Save All Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. ENROLL NEW CANDIDATE MODAL */}
      {isEnrollModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-150 my-8">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Enroll New Candidate</h3>
                  <p className="text-xs text-slate-500">Insert official candidate nomination into PostgreSQL</p>
                </div>
              </div>
              <button
                onClick={() => setIsEnrollModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEnrollSubmit} className="space-y-4 text-xs max-h-[75vh] overflow-y-auto pr-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Full Candidate Name */}
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Full Candidate Name *</label>
                  <input
                    type="text"
                    required
                    value={newCandidateForm.candidateName}
                    onChange={(e) => setNewCandidateForm(prev => ({ ...prev, candidateName: e.target.value }))}
                    placeholder="e.g. Ramesh Kumar Verma"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Independent Candidate Checkbox */}
                <div className="sm:col-span-2 flex items-center gap-2 py-1">
                  <input
                    id="enroll-independent-checkbox"
                    type="checkbox"
                    checked={newCandidateForm.isIndependent}
                    onChange={(e) => handleEnrollIndependentToggle(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                  />
                  <label htmlFor="enroll-independent-checkbox" className="font-semibold text-slate-800">
                    Register as an Independent (Non-Party) Candidate
                  </label>
                </div>

                {/* Database-Backed Party Dropdown */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Political Party *</label>
                  <select
                    disabled={newCandidateForm.isIndependent}
                    value={newCandidateForm.partyId || ''}
                    onChange={(e) => handleEnrollPartyChange(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                  >
                    <option value="">{newCandidateForm.isIndependent ? '-- Independent Candidate --' : '-- Select Registered Party --'}</option>
                    {parties.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.abbr})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Party Abbreviation */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Party Abbreviation</label>
                  <input
                    type="text"
                    readOnly
                    value={newCandidateForm.partyAbbr}
                    placeholder="Auto-synchronized"
                    className="w-full p-2.5 bg-slate-100 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-700 uppercase"
                  />
                </div>

                {/* Dependent Ballot Symbol Dropdown */}
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Allocated Ballot Symbol *</label>
                  {!newCandidateForm.isIndependent && newCandidateForm.partyId && enrollSymbols.length === 0 ? (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
                      No registered reserved symbol is available for this party.
                    </div>
                  ) : (
                    <select
                      value={newCandidateForm.symbolAllocated}
                      onChange={(e) => setNewCandidateForm(prev => ({ ...prev, symbolAllocated: e.target.value }))}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">-- Select Allocated Symbol --</option>
                      {enrollSymbols.map((s, idx) => (
                        <option key={idx} value={s.symbol_name}>
                          {s.symbol_name} {s.classification ? `(${s.classification})` : ''}
                        </option>
                      ))}
                      {newCandidateForm.symbolAllocated && !enrollSymbols.some(s => s.symbol_name === newCandidateForm.symbolAllocated) && (
                        <option value={newCandidateForm.symbolAllocated}>{newCandidateForm.symbolAllocated}</option>
                      )}
                    </select>
                  )}
                </div>

                {/* Nomination Number */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomination Number</label>
                  <input
                    type="text"
                    value={newCandidateForm.nominationNumber}
                    onChange={(e) => setNewCandidateForm(prev => ({ ...prev, nominationNumber: e.target.value }))}
                    placeholder="e.g. NOM-2027-0105"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Election Type */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Election Type</label>
                  <select
                    value={newCandidateForm.electionType}
                    onChange={(e) => setNewCandidateForm(prev => ({ ...prev, electionType: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Vidhan Sabha">Vidhan Sabha (Assembly)</option>
                    <option value="Lok Sabha">Lok Sabha (Parliamentary)</option>
                  </select>
                </div>

                {/* Initial Lifecycle Stage */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Initial Lifecycle Stage</label>
                  <select
                    value={newCandidateForm.lifecycleStage}
                    onChange={(e) => setNewCandidateForm(prev => ({ ...prev, lifecycleStage: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    {LIFECYCLE_STAGES.map(s => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                </div>

                {/* State */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">State / UT *</label>
                  <select
                    value={newCandidateForm.stateId}
                    onChange={(e) => handleEnrollStateChange(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    {states.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                {/* Parliamentary Constituency (PC) */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Parliamentary Constituency (PC)</label>
                  <select
                    value={newCandidateForm.pcId || ''}
                    onChange={(e) => handleEnrollPcChange(e.target.value)}
                    disabled={loadingPcs}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                  >
                    <option value="">{loadingPcs ? 'Loading PCs...' : '-- Select PC (Optional) --'}</option>
                    {enrollStatePcs.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.pcCode || p.pc_code || `PC #${p.id}`})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Assembly Constituency (AC) */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assembly Constituency (AC)</label>
                  <select
                    value={newCandidateForm.acId || ''}
                    onChange={(e) => setNewCandidateForm(prev => ({ ...prev, acId: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">-- Select AC --</option>
                    {enrollPcAcs.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.acCode || a.ac_code || `AC #${a.acNumber || a.ac_number || a.id}`})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEnrollModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEnroll}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow transition flex items-center gap-2"
                >
                  {submittingEnroll && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{submittingEnroll ? 'Enrolling Candidate...' : 'Commit to Database'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CandidateManagementView;
