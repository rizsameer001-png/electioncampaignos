import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users,
  Search,
  Plus,
  Trash2,
  Edit2,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  MapPin,
  Vote,
  X,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  ShieldCheck,
  UserCheck,
  Eye,
  ArrowUpDown,
  Tag,
  CheckSquare,
  Square,
  Sparkles,
  Heart,
  HelpCircle,
  ShieldAlert,
  Flame,
  Briefcase,
  Layers,
  Phone,
  Mail,
  Home,
  Compass,
  Award,
  Archive,
  Database,
  Calendar,
  Filter,
  GitCompare
} from 'lucide-react';
import {
  fetchVotersPaginated,
  fetchAllVotersForExport,
  saveVoterRecord,
  deleteVoterRecord,
  bulkDeleteVoterRecords,
  bulkUpdateVoterStatus,
  bulkAssignGeography,
  bulkAddInterests,
  exportVotersToExcel,
  exportVotersToCsv,
  getVoterImportTemplateCsv,
  getVoterImportTemplateExcel,
  fetchVoterHierarchySummary,
  fetchVoterFilterOptions,
  fetchVoterBackups,
  KEY_INTERESTS_LIST,
  STATUS_TAG_OPTIONS
} from '../../services/voterService';
import AiVoterSentimentAnalyzer from './AiVoterSentimentAnalyzer';
import VoterBulkUploadModal from './VoterBulkUploadModal';
import VoterBackupManagerModal from './VoterBackupManagerModal';
import ConstituencyHierarchyModal from './ConstituencyHierarchyModal';
import VoterHierarchySyncModal from './VoterHierarchySyncModal';
import AdvancedBulkPipelineModal from './AdvancedBulkPipelineModal';
import VoterDistributionDashboard from './VoterDistributionDashboard';
import UniversalDataImporter from '../common/UniversalDataImporter';
import CommittedDataVerificationHub from '../electoral/CommittedDataVerificationHub.jsx';
import BulkExportGranularityModal from './BulkExportGranularityModal';
import VoterGeographicMapExplorer from './VoterGeographicMapExplorer';
import SyncDebuggerDashboardModal from './SyncDebuggerDashboardModal';
import { getPendingSyncQueue } from '../../services/voterService';
import { electoralHubService } from '../../services/electoralHubService';
import { useGeographyHierarchy } from '../../hooks/useGeographyHierarchy';
import { PermissionGuard } from '../auth/PermissionGuard.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function VotersManagementModule({ selectedConstituencyName }) {
  const {
    showSuccess,
    showError,
    showInfo,
    showWarning,
    startProgressToast,
    updateProgressToast,
    completeProgressToast
  } = useToast();

  const { role, currentUser, authorizedConstituency, authorizedState, isCandidateRestricted } = useAuth();
  const isCandidate = role === 'candidate' || isCandidateRestricted;
  const isRestrictedRole = role === 'candidate' || role === 'campaign_manager' || role === 'volunteer' || isCandidateRestricted || (role !== 'super_admin' && role !== 'admin');
  const candidateScopeConstituency = authorizedConstituency || currentUser?.constituencyName || '';

  const [moduleTab, setModuleTab] = useState('directory'); // 'directory' | 'geomap' | 'sentiment' | 'analytics' | 'importer'
  const [sentimentTargetVoter, setSentimentTargetVoter] = useState(null);

  // Paginated Voter State
  const [voters, setVoters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Bulk Granular Export State
  const [showGranularExportModal, setShowGranularExportModal] = useState(false);
  const [granularExportConfig, setGranularExportConfig] = useState({
    granularity: 'PC',
    pc: '',
    ac: '',
    booth: '',
    format: 'xlsx'
  });
  const [activeBackgroundTask, setActiveBackgroundTask] = useState(null);

  // Pagination State (Default 10, option for 25 / 50 / 100)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalVotersCount, setTotalVotersCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [serverStats, setServerStats] = useState({
    total: 0,
    supporters: 0,
    undecided: 0,
    opposition: 0,
    influencers: 0,
    firstTime: 0
  });

  // Search & Targeted Field Search
  const [searchQuery, setSearchQuery] = useState('');
  const [epicSearch, setEpicSearch] = useState('');
  const [nameSearch, setNameSearch] = useState('');
  const [phoneSearch, setPhoneSearch] = useState('');
  const [emailSearch, setEmailSearch] = useState('');
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);

  // 6-Tier Geographic Hierarchy State managed via useGeographyHierarchy hook
  const {
    selectedStateId,
    selectedDistrictId,
    selectedPcId,
    selectedAcId,
    selectedWardId,
    selectedBoothId,
    setSelectedState,
    setSelectedDistrict,
    setSelectedPc,
    setSelectedAc,
    setSelectedWard,
    setSelectedBooth,
    states,
    districts,
    pcs,
    acs,
    wards,
    booths,
    loadingStates,
    loadingDistricts,
    loadingPcs,
    loadingAcs,
    loadingWards,
    loadingBooths,
    fetchedStates,
    fetchedDistricts,
    fetchedPcs,
    fetchedAcs,
    fetchedWards,
    fetchedBooths,
    isStatesEmpty,
    isDistrictsEmpty,
    isPcsEmpty,
    isAcsEmpty,
    isWardsEmpty,
    isBoothsEmpty,
    currentState,
    currentDistrict,
    currentPc,
    currentAc,
    currentWard,
    currentBooth,
    resetTo,
    clearAll: clearGeographyHierarchy,
    breadcrumbTrail: geoBreadcrumbTrail
  } = useGeographyHierarchy({
    autoFetch: true,
    initialState: isCandidate ? (authorizedState || '') : '',
    initialPc: isCandidate ? (candidateScopeConstituency || '') : (selectedConstituencyName || ''),
    onSelectionChange: () => setCurrentPage(1)
  });

  const stateFilter = currentState?.name || selectedStateId || '';
  const districtFilter = currentDistrict?.name || selectedDistrictId || '';
  const constituencyFilter = currentPc?.name || selectedPcId || '';
  const assemblyFilter = currentAc?.name || selectedAcId || '';
  const wardFilter = currentWard?.name || selectedWardId || '';
  const boothFilter = currentBooth?.booth_number ? String(currentBooth.booth_number) : (currentBooth?.name || selectedBoothId || '');

  // Status & Key Interests Filter
  const [statusTagFilter, setStatusTagFilter] = useState('All');
  const [selectedInterestFilter, setSelectedInterestFilter] = useState('All');
  const [genderFilter, setGenderFilter] = useState('All');

  // UI Views & Selection
  const [showDashboard, setShowDashboard] = useState(true);
  const [selectedVoterIds, setSelectedVoterIds] = useState([]);

  // Modals
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showHierarchyModal, setShowHierarchyModal] = useState(false);
  const [showHierarchySyncModal, setShowHierarchySyncModal] = useState(false);
  const [showAdvancedPipelineModal, setShowAdvancedPipelineModal] = useState(false);
  const [showSyncDebuggerModal, setShowSyncDebuggerModal] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verificationBatchId, setVerificationBatchId] = useState(null);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [pendingSyncErrors, setPendingSyncErrors] = useState(0);
  const [backupCount, setBackupCount] = useState(0);
  const [hierarchySummary, setHierarchySummary] = useState(null);
  const [dbFilterOptions, setDbFilterOptions] = useState(null);

  // Monitor cloud sync queue and track failures for real-time alerting
  useEffect(() => {
    const updateSyncQueueState = () => {
      try {
        const queue = getPendingSyncQueue();
        setPendingSyncCount(queue.length);
        const errs = queue.filter(item => item.status === 'FAILED').length;
        setPendingSyncErrors(errs);
      } catch (e) {
        console.warn('Sync queue monitor error:', e);
      }
    };
    updateSyncQueueState();
    window.addEventListener('electorate_sync_queue_updated', updateSyncQueueState);
    window.addEventListener('storage', updateSyncQueueState);
    const interval = setInterval(updateSyncQueueState, 4000);
    return () => {
      window.removeEventListener('electorate_sync_queue_updated', updateSyncQueueState);
      window.removeEventListener('storage', updateSyncQueueState);
      clearInterval(interval);
    };
  }, []);

  // Single Voter Create / Edit Modal
  const [showVoterModal, setShowVoterModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [voterForm, setVoterForm] = useState({
    id: '',
    name: '',
    epic_No: '',
    epic_card_no: '',
    house_no: '',
    relative_name: '',
    relation_type: 'Father',
    relationship_type: 'Father',
    age: '',
    gender: 'Male',
    phone: '',
    email: '',
    state: '',
    constituency_name: selectedConstituencyName || '',
    assembly_name: '',
    ward: '',
    booth_id: '',
    booth_number: '',
    locality: '',
    pincode: '',
    caste_community_tag: '',
    status_tag: 'Undecided',
    support_likelihood: 'Undecided',
    key_interests: [],
    voter_status: 'Active',
    last_contacted_date: '',
    key_demands: ''
  });

  // Bulk Actions State
  const [showBulkGeoModal, setShowBulkGeoModal] = useState(false);
  const [bulkGeoForm, setBulkGeoForm] = useState({
    ward: '',
    booth_id: '',
    locality: '',
    pincode: ''
  });

  const [showBulkInterestModal, setShowBulkInterestModal] = useState(false);
  const [bulkInterestTag, setBulkInterestTag] = useState(KEY_INTERESTS_LIST[0]);

  // Sync selectedConstituencyName if passed from parent
  useEffect(() => {
    if (selectedConstituencyName && selectedConstituencyName !== 'All') {
      setSelectedPc(selectedConstituencyName);
    }
  }, [selectedConstituencyName, setSelectedPc]);

  // Load backups count and hierarchy meta on mount
  useEffect(() => {
    loadMetaInfo();
  }, [constituencyFilter]);

  const loadMetaInfo = async () => {
    try {
      const [backups, hier, filterOpts] = await Promise.all([
        fetchVoterBackups().catch(() => []),
        fetchVoterHierarchySummary(constituencyFilter === 'All' ? '' : constituencyFilter).catch(() => null),
        fetchVoterFilterOptions().catch(() => null)
      ]);
      if (Array.isArray(backups)) {
        setBackupCount(backups.length);
      }
      if (hier) {
        setHierarchySummary(hier);
      }
      if (filterOpts) {
        setDbFilterOptions(filterOpts);
      }
    } catch (e) {
      console.warn('Meta info loading notice:', e);
    }
  };

  // Main Data Query Function (Paginated Server-Side with 100% PostgreSQL fidelity)
  const loadPaginatedVoters = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = {
        page: currentPage,
        limit: pageSize,
        search: searchQuery.trim(),
        epicNo: epicSearch.trim(),
        name: nameSearch.trim(),
        phone: phoneSearch.trim(),
        email: emailSearch.trim(),
        state: stateFilter,
        district: districtFilter,
        constituency: constituencyFilter,
        pc: constituencyFilter,
        ac: assemblyFilter,
        ward: wardFilter,
        booth: boothFilter,
        statusTag: statusTagFilter !== 'All' ? statusTagFilter : '',
        gender: genderFilter !== 'All' ? genderFilter : ''
      };

      const result = await fetchVotersPaginated(queryParams);
      if (result && Array.isArray(result.voters)) {
        setVoters(result.voters);
        const total = Number(result.total ?? result.voters.length) || 0;
        setTotalVotersCount(total);
        const computedPages = Number(result.totalPages) || (total > 0 ? Math.ceil(total / pageSize) : 1);
        setTotalPages(Math.max(1, isNaN(computedPages) ? 1 : computedPages));
        if (result.stats) {
          setServerStats(result.stats);
        }
      }
    } catch (err) {
      console.error('Failed to load paginated voters:', err);
      notifyError('Failed to fetch voter records from server.');
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    pageSize,
    searchQuery,
    epicSearch,
    nameSearch,
    phoneSearch,
    emailSearch,
    stateFilter,
    districtFilter,
    constituencyFilter,
    assemblyFilter,
    wardFilter,
    boothFilter,
    statusTagFilter,
    genderFilter
  ]);

  // Debounced auto-load when filters or search query change
  useEffect(() => {
    const timer = setTimeout(() => {
      loadPaginatedVoters();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadPaginatedVoters]);

  // Listen for voters_updated custom event (from bulk upload or single save)
  useEffect(() => {
    const handleVotersUpdated = () => {
      loadPaginatedVoters();
      loadMetaInfo();
    };
    window.addEventListener('voters_updated', handleVotersUpdated);
    return () => window.removeEventListener('voters_updated', handleVotersUpdated);
  }, [loadPaginatedVoters]);

  // Reset page to 1 when filters or search change
  const handleFilterChange = (setter, value) => {
    setter(value);
    setCurrentPage(1);
  };

  const notifySuccess = (msg) => {
    setSuccessMsg(msg);
    showSuccess('Operation Succeeded', msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const notifyError = (msg) => {
    setErrorMsg(msg);
    showError('Operation Alert', msg);
    setTimeout(() => setErrorMsg(''), 4000);
  };

  // Open Create Form
  const handleOpenCreateModal = () => {
    if (isRestrictedRole) {
      showError('Action Prohibited', 'Adding voters is strictly prohibited for Candidate, Campaign Manager, and Volunteer roles.');
      return;
    }
    setIsEditing(false);
    setVoterForm({
      id: '',
      name: '',
      epic_No: '',
      epic_card_no: '',
      house_no: '',
      relative_name: '',
      relation_type: 'Father',
      relationship_type: 'Father',
      age: '',
      gender: 'Male',
      phone: '',
      email: '',
      state: stateFilter !== 'All' ? stateFilter : '',
      constituency_name: constituencyFilter !== 'All' ? constituencyFilter : (selectedConstituencyName || ''),
      assembly_name: assemblyFilter !== 'All' ? assemblyFilter : '',
      ward: wardFilter !== 'All' ? wardFilter : '',
      booth_id: boothFilter !== 'All' ? boothFilter : '',
      booth_number: '',
      locality: '',
      pincode: '',
      caste_community_tag: '',
      status_tag: 'Undecided',
      support_likelihood: 'Undecided',
      key_interests: [],
      voter_status: 'Active',
      last_contacted_date: new Date().toISOString().slice(0, 10),
      key_demands: ''
    });
    setShowVoterModal(true);
  };

  // Open Edit Form
  const handleOpenEditModal = (voter) => {
    if (isRestrictedRole) {
      showError('Action Prohibited', 'Modifying voter records is strictly prohibited for Candidate, Campaign Manager, and Volunteer roles.');
      return;
    }
    setIsEditing(true);
    setVoterForm({
      id: voter.id,
      name: voter.name || '',
      epic_No: voter.epic_No || voter.epic_no || '',
      epic_card_no: voter.epic_card_no || '',
      house_no: voter.house_no || '',
      relative_name: voter.relative_name || voter.father_name || voter.guardian_name || '',
      relation_type: voter.relation_type || voter.relationship_type || voter.relationship || 'Father',
      relationship_type: voter.relation_type || voter.relationship_type || voter.relationship || 'Father',
      age: voter.age || '',
      gender: voter.gender || 'Male',
      phone: voter.phone || '',
      email: voter.email || '',
      state: voter.state || '',
      constituency_name: voter.constituency_name || '',
      assembly_name: voter.assembly_name || '',
      ward: voter.ward || '',
      booth_id: voter.booth_id || '',
      booth_number: voter.booth_number || '',
      locality: voter.locality || '',
      pincode: voter.pincode || '',
      caste_community_tag: voter.caste_community_tag || '',
      status_tag: voter.status_tag || 'Undecided',
      support_likelihood: voter.support_likelihood || 'Undecided',
      key_interests: Array.isArray(voter.key_interests) ? voter.key_interests : [],
      voter_status: voter.voter_status || 'Active',
      last_contacted_date: voter.last_contacted_date || new Date().toISOString().slice(0, 10),
      key_demands: voter.key_demands || ''
    });
    setShowVoterModal(true);
  };

  // Save single record
  const handleSaveVoter = async (e) => {
    e.preventDefault();
    if (isRestrictedRole) {
      showError('Action Prohibited', 'Adding or modifying voter records is strictly prohibited for Candidate, Campaign Manager, and Volunteer roles.');
      return;
    }
    if (!voterForm.name.trim()) {
      notifyError('Please enter a constituent name.');
      return;
    }
    if (!voterForm.epic_No.trim()) {
      notifyError('Please enter an EPIC / Voter ID number.');
      return;
    }
    if (!voterForm.house_no?.trim()) {
      notifyError('Please enter a House / Door / Flat number.');
      return;
    }
    if (!voterForm.relative_name?.trim()) {
      notifyError('Please enter Father / Husband / Guardian name.');
      return;
    }
    if (!voterForm.relation_type?.trim()) {
      notifyError('Please specify relationship type.');
      return;
    }

    const res = await saveVoterRecord(voterForm);
    if (res && res.success) {
      setShowVoterModal(false);
      notifySuccess(isEditing ? `Updated record for ${voterForm.name}` : `Added ${voterForm.name} to voter database.`);
      await loadPaginatedVoters();
      loadMetaInfo();
    } else if (res && res.error) {
      notifyError(res.error);
    }
  };

  // Delete single record
  const handleDeleteVoter = async (id, name) => {
    if (isRestrictedRole) {
      showError('Action Prohibited', 'Deleting voter records is strictly prohibited for Candidate, Campaign Manager, and Volunteer roles.');
      return;
    }
    if (window.confirm(`Are you sure you want to delete constituent "${name}"?`)) {
      await deleteVoterRecord(id);
      setSelectedVoterIds(prev => prev.filter(vId => vId !== id));
      notifySuccess(`Deleted record for ${name}`);
      await loadPaginatedVoters();
      loadMetaInfo();
    }
  };

  // 1-Click Inline Status Switcher (Supporter <-> Undecided <-> Opposition)
  const handleInlineStatusToggle = async (voter, e) => {
    e.stopPropagation();
    const current = voter.status_tag || 'Undecided';
    let nextStatus = 'Supporter';
    if (current === 'Supporter') nextStatus = 'Undecided';
    else if (current === 'Undecided') nextStatus = 'Opposition';
    else if (current === 'Opposition') nextStatus = 'Supporter';

    await bulkUpdateVoterStatus([voter.id], nextStatus);
    notifySuccess(`Updated ${voter.name} status to "${nextStatus}"`);
    await loadPaginatedVoters();
  };

  // Toggle Interest Tag in Create/Edit Form
  const toggleInterestInForm = (interestTag) => {
    const current = voterForm.key_interests || [];
    if (current.includes(interestTag)) {
      setVoterForm({ ...voterForm, key_interests: current.filter(t => t !== interestTag) });
    } else {
      setVoterForm({ ...voterForm, key_interests: [...current, interestTag] });
    }
  };

  // Selection Checkbox Handlers (Current Page Only)
  const handleSelectAllOnPage = () => {
    const pageIds = voters.map(v => v.id);
    const allSelected = pageIds.every(id => selectedVoterIds.includes(id));
    if (allSelected) {
      setSelectedVoterIds(prev => prev.filter(id => !pageIds.includes(id)));
    } else {
      setSelectedVoterIds(prev => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleToggleSelectOne = (id, e) => {
    e.stopPropagation();
    if (selectedVoterIds.includes(id)) {
      setSelectedVoterIds(prev => prev.filter(vId => vId !== id));
    } else {
      setSelectedVoterIds(prev => [...prev, id]);
    }
  };

  // Bulk Actions
  const handleBulkStatusChange = async (newStatus) => {
    if (selectedVoterIds.length === 0) return;
    bulkUpdateVoterStatus(selectedVoterIds, newStatus);
    notifySuccess(`Marked ${selectedVoterIds.length} constituents as "${newStatus}"!`);
    setSelectedVoterIds([]);
    await loadPaginatedVoters();
  };

  const handleBulkGeoSave = async (e) => {
    e.preventDefault();
    if (selectedVoterIds.length === 0) return;
    bulkAssignGeography(selectedVoterIds, bulkGeoForm);
    setShowBulkGeoModal(false);
    notifySuccess(`Assigned Geography (Ward: ${bulkGeoForm.ward}) to ${selectedVoterIds.length} constituents.`);
    setSelectedVoterIds([]);
    await loadPaginatedVoters();
  };

  const handleBulkAddInterest = async () => {
    if (selectedVoterIds.length === 0) return;
    bulkAddInterests(selectedVoterIds, [bulkInterestTag]);
    setShowBulkInterestModal(false);
    notifySuccess(`Tagged "${bulkInterestTag}" to ${selectedVoterIds.length} constituents.`);
    setSelectedVoterIds([]);
    await loadPaginatedVoters();
  };

  const handleBulkDelete = async () => {
    if (isRestrictedRole) {
      showError('Action Prohibited', 'Bulk deleting voter records is strictly prohibited for Candidate, Campaign Manager, and Volunteer roles.');
      return;
    }
    if (selectedVoterIds.length === 0) return;
    if (window.confirm(`Delete ${selectedVoterIds.length} selected voters?`)) {
      const res = await bulkDeleteVoterRecords(selectedVoterIds, 'selected', null);
      if (res && res.success) {
        setSelectedVoterIds([]);
        notifySuccess(`Successfully deleted ${res.deletedCount || selectedVoterIds.length} constituents.`);
        await loadPaginatedVoters();
        loadMetaInfo();
      } else {
        showError('Bulk Deletion Failed', res?.error || 'Unknown error occurred during bulk deletion.');
      }
    }
  };

  const handleDeleteAllMatching = async () => {
    if (isRestrictedRole) {
      showError('Action Prohibited', 'Deleting voter records is strictly prohibited for Candidate, Campaign Manager, and Volunteer roles.');
      return;
    }

    const activeFilters = {
      search: searchQuery.trim(),
      epicNo: epicSearch.trim(),
      name: nameSearch.trim(),
      phone: phoneSearch.trim(),
      email: emailSearch.trim(),
      state: stateFilter,
      district: districtFilter,
      constituency: constituencyFilter,
      pc: constituencyFilter,
      ac: assemblyFilter,
      ward: wardFilter,
      booth: boothFilter,
      statusTag: statusTagFilter !== 'All' ? statusTagFilter : '',
      gender: genderFilter !== 'All' ? genderFilter : ''
    };

    if (window.confirm(`Delete ALL matching voters? This action permanently removes all constituents matching active filters across PostgreSQL. Proceed?`)) {
      const res = await bulkDeleteVoterRecords([], 'filtered', activeFilters);
      if (res && res.success) {
        setSelectedVoterIds([]);
        notifySuccess(`Successfully deleted ${res.deletedCount} matching constituents.`);
        await loadPaginatedVoters();
        loadMetaInfo();
      } else {
        showError('Filtered Deletion Failed', res?.error || 'Unknown error occurred during bulk filtered deletion.');
      }
    }
  };

  // Complete Export Handlers (Excel & CSV)
  const handleExportFullExcel = async () => {
    setExporting(true);
    const toastId = startProgressToast({
      title: 'Exporting Voter Records (Excel)',
      stage: 'Querying voters from database...',
      initialProgress: 20
    });

    try {
      const queryParams = {
        search: searchQuery.trim(),
        epicNo: epicSearch.trim(),
        name: nameSearch.trim(),
        phone: phoneSearch.trim(),
        email: emailSearch.trim(),
        state: stateFilter !== 'All' ? stateFilter : '',
        constituency: constituencyFilter !== 'All' ? constituencyFilter : '',
        ac: assemblyFilter !== 'All' ? assemblyFilter : '',
        ward: wardFilter !== 'All' ? wardFilter : '',
        booth: boothFilter !== 'All' ? boothFilter : '',
        statusTag: statusTagFilter !== 'All' ? statusTagFilter : ''
      };
      
      updateProgressToast(toastId, {
        progress: 55,
        stage: 'Formatting electorate columns and sheets in .xlsx...'
      });

      const allVoters = await fetchAllVotersForExport(queryParams);
      exportVotersToExcel(allVoters);

      updateProgressToast(toastId, {
        progress: 100,
        stage: 'Excel workbook generated successfully'
      });

      completeProgressToast(toastId, {
        title: 'Excel Export Completed',
        message: `Successfully generated Excel workbook with ${allVoters.length.toLocaleString()} voter records.`,
        type: 'success'
      });

      notifySuccess(`Exported ${allVoters.length} voters to Excel (.xlsx) successfully!`);
    } catch (err) {
      completeProgressToast(toastId, {
        title: 'Export Failed',
        message: err.message,
        type: 'error'
      });
      showError('Export Failed', err.message);
      notifyError(`Export failed: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  const handleExportFullCsv = async () => {
    setExporting(true);
    const toastId = startProgressToast({
      title: 'Exporting Voter Records (CSV)',
      stage: 'Querying voters from database...',
      initialProgress: 20
    });

    try {
      const queryParams = {
        search: searchQuery.trim(),
        epicNo: epicSearch.trim(),
        name: nameSearch.trim(),
        phone: phoneSearch.trim(),
        email: emailSearch.trim(),
        state: stateFilter !== 'All' ? stateFilter : '',
        constituency: constituencyFilter !== 'All' ? constituencyFilter : '',
        ac: assemblyFilter !== 'All' ? assemblyFilter : '',
        ward: wardFilter !== 'All' ? wardFilter : '',
        booth: boothFilter !== 'All' ? boothFilter : '',
        statusTag: statusTagFilter !== 'All' ? statusTagFilter : ''
      };

      updateProgressToast(toastId, {
        progress: 60,
        stage: 'Formatting comma-separated values (.csv)...'
      });

      const allVoters = await fetchAllVotersForExport(queryParams);
      exportVotersToCsv(allVoters);

      completeProgressToast(toastId, {
        title: 'CSV Export Completed',
        message: `Generated CSV file with ${allVoters.length.toLocaleString()} voter records.`,
        type: 'success'
      });

      notifySuccess(`Exported ${allVoters.length} voters to CSV (.csv) successfully!`);
    } catch (err) {
      completeProgressToast(toastId, {
        title: 'Export Failed',
        message: err.message,
        type: 'error'
      });
      showError('Export Failed', err.message);
      notifyError(`Export failed: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  // Helper for Status Tag styling
  const getStatusBadge = (tag) => {
    const normalized = tag || 'Undecided';
    if (normalized === 'Supporter') {
      return (
        <span className="px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center space-x-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
          <span>Supporter</span>
        </span>
      );
    }
    if (normalized === 'Undecided') {
      return (
        <span className="px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300 flex items-center space-x-1">
          <HelpCircle className="w-3 h-3 text-amber-600" />
          <span>Undecided</span>
        </span>
      );
    }
    if (normalized === 'Opposition') {
      return (
        <span className="px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-300 flex items-center space-x-1">
          <ShieldAlert className="w-3 h-3 text-rose-600" />
          <span>Opposition</span>
        </span>
      );
    }
    if (normalized === 'First-Time Voter') {
      return (
        <span className="px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider bg-purple-100 text-purple-800 border border-purple-300 flex items-center space-x-1">
          <Sparkles className="w-3 h-3 text-purple-600" />
          <span>First-Time</span>
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-300 flex items-center space-x-1">
        <Award className="w-3 h-3 text-blue-600" />
        <span>Influencer</span>
      </span>
    );
  };

  const isCurrentPageAllSelected = voters.length > 0 && voters.every(v => selectedVoterIds.includes(v.id));

  return (
    <div className="space-y-6">
      {/* Toast Notifications */}
      {successMsg && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-700 text-white px-5 py-3 rounded-xl shadow-xl flex items-center space-x-3 text-sm font-semibold animate-fade-in border border-emerald-500">
          <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="fixed top-4 right-4 z-50 bg-rose-700 text-white px-5 py-3 rounded-xl shadow-xl flex items-center space-x-3 text-sm font-semibold animate-fade-in border border-rose-500">
          <AlertCircle className="w-5 h-5 text-rose-200 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-500/20 via-transparent to-transparent pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs font-bold uppercase tracking-wider border border-blue-500/30">
              <Vote className="w-3.5 h-3.5" />
              <span>Voters Management & Constituent Intelligence Engine</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-black text-white tracking-tight">
              Electorate Intelligence & Geographic Canvassing
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl">
              Manage constituency voter rolls with server-side 10/25 pagination, PC/AC/Ward/Booth mapping, date-stamped Excel/CSV backups, and real-time search across EPIC, Name, Email, and Phone.
            </p>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Add Constituent - Admin Only */}
            {!isRestrictedRole && (
              <button
                onClick={handleOpenCreateModal}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center space-x-1.5 transition-all cursor-pointer hover:shadow-emerald-500/25"
              >
                <Plus className="w-4 h-4" />
                <span>Add Constituent</span>
              </button>
            )}

            {/* Bulk Import Excel / CSV - Admin Only */}
            {!isRestrictedRole && (
              <button
                onClick={() => setModuleTab('importer')}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center space-x-1.5 transition-all cursor-pointer hover:shadow-indigo-500/25"
              >
                <Upload className="w-4 h-4" />
                <span>Bulk Importer (CSV/JSON/Excel)</span>
              </button>
            )}

            {/* Date Backups Manager - Admin Only */}
            {!isRestrictedRole && (
              <button
                onClick={() => setShowBackupModal(true)}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-all cursor-pointer relative"
                title="Manage Date-stamped CSV & Excel Backups"
              >
                <Archive className="w-4 h-4 text-amber-400" />
                <span>Date Backups</span>
                {backupCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 bg-amber-500/30 text-amber-300 rounded-full text-[10px] font-mono font-bold">
                    {backupCount}
                  </span>
                )}
              </button>
            )}

            {/* Constituency Mapping Hierarchy */}
            <button
              onClick={() => setShowHierarchyModal(true)}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-all cursor-pointer"
              title="View PC • AC • Ward • Booth Structure"
            >
              <Compass className="w-4 h-4 text-blue-400" />
              <span>Constituency Mapping</span>
            </button>

            {/* Voter-to-Hierarchy Live Cross-Referencing & Audit */}
            <button
              onClick={() => setShowHierarchySyncModal(true)}
              className="px-3.5 py-2 bg-indigo-950 hover:bg-indigo-900 text-indigo-200 font-bold text-xs rounded-xl border border-indigo-700/80 flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
              title="Audit and cross-reference active voters with ECI Master Hierarchy"
            >
              <GitCompare className="w-4 h-4 text-indigo-400" />
              <span>Hierarchy Cross-Ref</span>
            </button>

            {/* Cloud DB Sync Status & Debugger Modal Trigger */}
            <button
              onClick={() => setShowSyncDebuggerModal(true)}
              className={`px-3.5 py-2 font-bold text-xs rounded-xl border flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs ${
                pendingSyncErrors > 0
                  ? 'bg-rose-950 text-rose-200 border-rose-600 animate-pulse hover:bg-rose-900'
                  : pendingSyncCount > 0
                  ? 'bg-amber-950 text-amber-200 border-amber-600 hover:bg-amber-900'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
              title="Cloud Database Sync Queue & Error Diagnostics"
            >
              <Database className="w-4 h-4 text-emerald-400" />
              <span>DB Sync Debugger</span>
              {pendingSyncCount > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                  pendingSyncErrors > 0 ? 'bg-rose-600 text-white' : 'bg-amber-500 text-slate-950'
                }`}>
                  {pendingSyncCount} {pendingSyncErrors > 0 ? `(${pendingSyncErrors} err)` : ''}
                </span>
              )}
            </button>

            {/* Advanced Bulk Pipeline & Statutory Form Exporter - Admin Only */}
            {!isRestrictedRole && (
              <button
                onClick={() => setShowAdvancedPipelineModal(true)}
                className="px-3.5 py-2 bg-gradient-to-r from-emerald-900 to-teal-950 hover:from-emerald-800 hover:to-teal-900 text-emerald-200 font-bold text-xs rounded-xl border border-emerald-700/80 flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
                title="ECI Statutory Forms (6, 7, 8) & Advanced Batch Pipeline"
              >
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>Bulk & ECI Pipeline</span>
              </button>
            )}

            {/* Export Dropdown */}
            <div className="relative group">
              <button
                disabled={exporting}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-all cursor-pointer disabled:opacity-50"
              >
                {exporting ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
                ) : (
                  <Download className="w-4 h-4 text-indigo-400" />
                )}
                <span>Export Electorate ▾</span>
              </button>

              <div className="absolute right-0 top-full mt-1.5 w-64 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 py-1.5 z-30 hidden group-hover:block animate-fade-in">
                <button
                  onClick={() => {
                    setGranularExportConfig({
                      granularity: boothFilter !== 'All' ? 'BOOTH' : assemblyFilter !== 'All' ? 'AC' : 'PC',
                      pc: constituencyFilter !== 'All' ? constituencyFilter : 'Varanasi Lok Sabha (PC-77)',
                      ac: assemblyFilter !== 'All' ? assemblyFilter : '',
                      booth: boothFilter !== 'All' ? boothFilter : '',
                      format: 'xlsx'
                    });
                    setShowGranularExportModal(true);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-bold hover:bg-indigo-50 flex items-center space-x-2 text-indigo-900 border-b border-slate-100 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-indigo-600" />
                  <div>
                    <p className="font-black text-slate-900">Bulk Voter Roll Exporter</p>
                    <span className="text-[10px] text-slate-500 font-normal">Granular PC / AC / Booth rolls</span>
                  </div>
                </button>
                <button
                  onClick={() => setShowAdvancedPipelineModal(true)}
                  className="w-full text-left px-3.5 py-2 text-xs font-bold hover:bg-emerald-50 flex items-center space-x-2 text-emerald-800 border-b border-slate-100 cursor-pointer"
                >
                  <Layers className="w-4 h-4 text-emerald-600" />
                  <span>ECI Forms (6, 7, 8) & Batch Tools</span>
                </button>
                <button
                  onClick={handleExportFullExcel}
                  className="w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 flex items-center space-x-2 text-slate-700 hover:text-indigo-600 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Quick Export to Excel (.xlsx)</span>
                </button>
                <button
                  onClick={handleExportFullCsv}
                  className="w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 flex items-center space-x-2 text-slate-700 hover:text-blue-600 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>Quick Export to CSV (.csv)</span>
                </button>
                <div className="border-t border-slate-100 my-1" />
                <button
                  onClick={() => getVoterImportTemplateExcel()}
                  className="w-full text-left px-3.5 py-1.5 text-[11px] font-medium hover:bg-slate-50 flex items-center space-x-2 text-slate-500 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Excel Template</span>
                </button>
                <button
                  onClick={() => {
                    const template = getVoterImportTemplateCsv();
                    const blob = new Blob([template], { type: 'text/csv' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'Voter_Import_Template.csv';
                    a.click();
                  }}
                  className="w-full text-left px-3.5 py-1.5 text-[11px] font-medium hover:bg-slate-50 flex items-center space-x-2 text-slate-500 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CSV Template</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Telemetry Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-slate-800">
          {/* Total Electors */}
          <div className="bg-slate-800/70 p-3 rounded-xl border border-slate-700">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Electors</span>
            <p className="text-xl font-black text-white font-mono mt-0.5">{serverStats?.total || totalVotersCount || 0}</p>
            <span className="text-[10px] text-slate-400">In queried zone</span>
          </div>

          {/* Supporters */}
          <div className="bg-slate-800/70 p-3 rounded-xl border border-emerald-500/30">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">Supporters</span>
              <span className="text-xs font-mono font-bold text-emerald-400">
                {Number(serverStats?.total) > 0 ? Math.round(((Number(serverStats?.supporters) || 0) / Number(serverStats.total)) * 100) : 0}%
              </span>
            </div>
            <p className="text-xl font-black text-emerald-400 font-mono mt-0.5">{serverStats?.supporters || 0}</p>
            <span className="text-[10px] text-emerald-200">Committed base</span>
          </div>

          {/* Undecided / Swing */}
          <div className="bg-slate-800/70 p-3 rounded-xl border border-amber-500/30">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">Undecided</span>
              <span className="text-xs font-mono font-bold text-amber-400">
                {Number(serverStats?.total) > 0 ? Math.round(((Number(serverStats?.undecided) || 0) / Number(serverStats.total)) * 100) : 0}%
              </span>
            </div>
            <p className="text-xl font-black text-amber-400 font-mono mt-0.5">{serverStats?.undecided || 0}</p>
            <span className="text-[10px] text-amber-200">Key swing targets</span>
          </div>

          {/* Opposition */}
          <div className="bg-slate-800/70 p-3 rounded-xl border border-rose-500/30">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold text-rose-300 uppercase tracking-wider">Opposition</span>
              <span className="text-xs font-mono font-bold text-rose-400">
                {Number(serverStats?.total) > 0 ? Math.round(((Number(serverStats?.opposition) || 0) / Number(serverStats.total)) * 100) : 0}%
              </span>
            </div>
            <p className="text-xl font-black text-rose-400 font-mono mt-0.5">{serverStats?.opposition || 0}</p>
            <span className="text-[10px] text-rose-200">Rival leanings</span>
          </div>

          {/* First-Time Youth */}
          <div className="bg-slate-800/70 p-3 rounded-xl border border-purple-500/30">
            <span className="text-[10px] font-bold text-purple-300 uppercase tracking-wider block">First-Time</span>
            <p className="text-xl font-black text-purple-400 font-mono mt-0.5">{serverStats?.firstTime || 0}</p>
            <span className="text-[10px] text-purple-200">18-24 Age Cohort</span>
          </div>

          {/* Influencers */}
          <div className="bg-slate-800/70 p-3 rounded-xl border border-blue-500/30">
            <span className="text-[10px] font-bold text-blue-300 uppercase tracking-wider block">Influencers</span>
            <p className="text-xl font-black text-blue-400 font-mono mt-0.5">{serverStats?.influencers || 0}</p>
            <span className="text-[10px] text-blue-200">Community leaders</span>
          </div>
        </div>
      </div>

      {/* Mapped Constituency Overview Card */}
      {hierarchySummary && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-700">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Mapped Constituency</span>
                <span className="text-[10px] px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-full font-bold">
                  {hierarchySummary.parliamentaryConstituency || 'PC-77 Varanasi'}
                </span>
              </div>
              <h3 className="text-base font-black text-slate-900">
                {hierarchySummary.constituency} Electorate Database
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            <div>
              <span className="text-slate-400 text-[10px] block uppercase font-bold">Total Electorate</span>
              <span className="text-sm font-black text-indigo-700 font-mono">{hierarchySummary.totalVoters} Voters</span>
            </div>
            <div className="h-6 w-px bg-slate-300" />
            <div>
              <span className="text-slate-400 text-[10px] block uppercase font-bold">Assemblies (AC)</span>
              <span className="text-sm font-black text-slate-900 font-mono">{hierarchySummary.totalAssemblies} AC Segments</span>
            </div>
            <div className="h-6 w-px bg-slate-300" />
            <div>
              <span className="text-slate-400 text-[10px] block uppercase font-bold">Wards</span>
              <span className="text-sm font-black text-slate-900 font-mono">{hierarchySummary.totalWards} Municipal Wards</span>
            </div>
            <div className="h-6 w-px bg-slate-300" />
            <div>
              <span className="text-slate-400 text-[10px] block uppercase font-bold">Polling Booths</span>
              <span className="text-sm font-black text-slate-900 font-mono">{hierarchySummary.totalBooths} Polling Stations</span>
            </div>

            <div className="h-6 w-px bg-slate-300 hidden sm:block" />
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setModuleTab('geomap')}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg flex items-center space-x-1.5 transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>GIS Map</span>
              </button>
              <button
                onClick={() => {
                  setGranularExportConfig({
                    granularity: 'PC',
                    pc: hierarchySummary?.parliamentaryConstituency || 'Varanasi Lok Sabha (PC-77)',
                    ac: '',
                    booth: '',
                    format: 'xlsx'
                  });
                  setShowGranularExportModal(true);
                }}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center space-x-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Bulk Export</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subview Tabs: Directory / GIS Geographic Map / AI Sentiment / Visual Distribution */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-200/80 p-1.5 rounded-2xl max-w-fit border border-slate-300 shadow-inner">
        <button
          onClick={() => {
            setModuleTab('directory');
            setSentimentTargetVoter(null);
          }}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center space-x-2 cursor-pointer ${
            moduleTab === 'directory'
              ? 'bg-white text-slate-900 shadow-md border border-slate-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4 text-indigo-600" />
          <span>Voter Table & Geography</span>
        </button>

        <button
          onClick={() => {
            setModuleTab('geomap');
            setSentimentTargetVoter(null);
          }}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center space-x-2 cursor-pointer ${
            moduleTab === 'geomap'
              ? 'bg-gradient-to-r from-slate-900 to-indigo-950 text-white shadow-md'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Compass className="w-4 h-4 text-indigo-400" />
          <span>Geographic Map & Density</span>
          <span className="px-1.5 py-0.2 bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 text-[10px] rounded-full font-mono font-bold">
            GIS Map
          </span>
        </button>

        <button
          onClick={() => setModuleTab('sentiment')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center space-x-2 cursor-pointer ${
            moduleTab === 'sentiment'
              ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
          <span>AI Sentiment & Transcripts</span>
        </button>

        <button
          onClick={() => setModuleTab('analytics')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center space-x-2 cursor-pointer ${
            moduleTab === 'analytics'
              ? 'bg-white text-slate-900 shadow-md border border-slate-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <BarChart3 className="w-4 h-4 text-purple-600" />
          <span>Distribution Charts</span>
        </button>

        {!isRestrictedRole && (
          <button
            onClick={() => setModuleTab('importer')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center space-x-2 cursor-pointer ${
              moduleTab === 'importer'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Upload className="w-4 h-4 text-emerald-500" />
            <span>Universal Bulk Importer</span>
            <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[10px] rounded-full font-bold">
              Schema Validated
            </span>
          </button>
        )}
      </div>

      {moduleTab === 'geomap' ? (
        <VoterGeographicMapExplorer
          selectedConstituency={constituencyFilter !== 'All' ? constituencyFilter : 'Varanasi'}
          selectedAssembly={assemblyFilter}
          selectedBooth={boothFilter}
          onApplyFilter={({ constituency, ac, ward, booth }) => {
            if (constituency) setSelectedPc(constituency);
            if (ac) setSelectedAc(ac);
            if (ward) setSelectedWard(ward);
            if (booth) setSelectedBooth(booth);
            setCurrentPage(1);
          }}
          onTriggerExport={(exportMeta) => {
            setGranularExportConfig({
              granularity: exportMeta.granularity || 'PC',
              pc: exportMeta.pc || constituencyFilter || 'Varanasi Lok Sabha (PC-77)',
              ac: exportMeta.ac || assemblyFilter || '',
              booth: exportMeta.booth || boothFilter || '',
              format: exportMeta.format || 'xlsx'
            });
            setShowGranularExportModal(true);
          }}
        />
      ) : moduleTab === 'importer' ? (
        <div className="space-y-4">
          <PermissionGuard module="universal_data_importer" action="write">
            <UniversalDataImporter
              defaultEntity="voters"
              onClose={() => setModuleTab('directory')}
              onViewCommitted={(entity, batchId) => {
                setVerificationBatchId(batchId || null);
                setShowVerificationModal(true);
                loadPaginatedVoters();
              }}
              onViewIngestionStatus={() => setModuleTab('directory')}
              onImportComplete={async () => {
                await loadPaginatedVoters();
                notifySuccess('Voter records imported and validated into the database successfully!');
              }}
            />
          </PermissionGuard>
        </div>
      ) : moduleTab === 'sentiment' ? (
        <AiVoterSentimentAnalyzer
          selectedVoter={sentimentTargetVoter}
          onVoterUpdated={() => loadPaginatedVoters()}
          onNavigateToVoter={(voterId) => {
            setModuleTab('directory');
            setSearchQuery(voterId);
          }}
          candidateName="Rajesh Kumar Sharma"
          constituency={constituencyFilter !== 'All' ? constituencyFilter : 'Varanasi'}
        />
      ) : moduleTab === 'analytics' ? (
        <VoterDistributionDashboard
          voters={voters}
          constituency={constituencyFilter !== 'All' ? constituencyFilter : 'Varanasi'}
          ac={assemblyFilter}
          ward={wardFilter}
          booth={boothFilter}
          onFilterSelect={(type, val) => {
            if (type === 'support') {
              setStatusTagFilter(val.includes('Supporter') ? 'Supporter' : val === 'Undecided' ? 'Undecided' : 'Opposition');
              setModuleTab('directory');
            } else if (type === 'caste') {
              setSearchQuery(val);
              setModuleTab('directory');
            }
          }}
        />
      ) : (
        <>
          {/* Geography & Categorization Filter Bar */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            {/* Row 1: Geographic Hierarchy Selectors (6-Tier Cascading PostgreSQL Integration) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  <span>1. Map & Filter by Geographic Hierarchy:</span>
                  {(selectedStateId || selectedDistrictId || selectedPcId || selectedAcId || selectedWardId || selectedBoothId) && (
                    <span className="px-2 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-full text-[10px] font-bold">
                      PostgreSQL Filter Active
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {(selectedStateId || selectedDistrictId || selectedPcId || selectedAcId || selectedWardId || selectedBoothId) && (
                    <button
                      type="button"
                      onClick={() => {
                        clearGeographyHierarchy();
                        setCurrentPage(1);
                      }}
                      className="text-xs text-slate-500 hover:text-slate-800 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <X className="w-3 h-3" />
                      <span>Clear Hierarchy</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowHierarchyModal(true)}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-bold flex items-center space-x-1 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Explore Hierarchy Tree</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {/* 1. STATE / UT */}
                <div className="space-y-1">
                  <label className="text-slate-600 font-bold text-[11px] flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <span>1. State / UT</span>
                      {isStatesEmpty && <span className="text-[10px] text-amber-600 font-semibold">(0 in DB)</span>}
                    </span>
                    {loadingStates ? (
                      <span className="flex items-center gap-1 text-[10px] text-indigo-600 font-semibold">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Loading</span>
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">{states.length} available</span>
                    )}
                  </label>
                  <select
                    value={selectedStateId}
                    onChange={e => setSelectedState(e.target.value)}
                    disabled={loadingStates}
                    className={`w-full px-2.5 py-1.5 bg-slate-50 border rounded-lg text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer transition-colors ${
                      loadingStates ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-300'
                    }`}
                  >
                    <option value="">
                      {loadingStates ? 'Fetching States from PostgreSQL...' : states.length === 0 && fetchedStates ? 'No States in Database' : 'All States (Select State)'}
                    </option>
                    {states.map(st => (
                      <option key={st.id || st.name} value={st.id || st.name}>
                        {st.name} {st.state_code || st.stateCode ? `(${st.state_code || st.stateCode})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. DISTRICT */}
                <div className="space-y-1">
                  <label className="text-slate-600 font-bold text-[11px] flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <span>2. District</span>
                      {isDistrictsEmpty && <span className="text-[10px] text-amber-600 font-semibold">(0 in DB)</span>}
                    </span>
                    {loadingDistricts ? (
                      <span className="flex items-center gap-1 text-[10px] text-indigo-600 font-semibold">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Loading</span>
                      </span>
                    ) : selectedStateId ? (
                      <span className="text-[10px] text-slate-400">{districts.length} available</span>
                    ) : null}
                  </label>
                  <select
                    value={selectedDistrictId}
                    onChange={e => setSelectedDistrict(e.target.value)}
                    disabled={!selectedStateId || loadingDistricts || isDistrictsEmpty}
                    className={`w-full px-2.5 py-1.5 bg-slate-50 border rounded-lg text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                      loadingDistricts ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-300'
                    }`}
                  >
                    <option value="">
                      {!selectedStateId
                        ? 'Select State First'
                        : loadingDistricts
                          ? 'Fetching Districts from PostgreSQL...'
                          : isDistrictsEmpty
                            ? 'No Districts in PostgreSQL for this State'
                            : 'All Districts in Scope'}
                    </option>
                    {districts.map(d => (
                      <option key={d.id || d.name} value={d.id || d.name}>
                        {d.name} District
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. PARLIAMENTARY CONSTITUENCY (PC) */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-600 font-bold text-[11px] flex items-center gap-1">
                      <span>3. Lok Sabha (PC)</span>
                      {isPcsEmpty && <span className="text-[10px] text-amber-600 font-semibold">(0 in DB)</span>}
                    </label>
                    {isCandidate ? (
                      <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 bg-indigo-100 text-indigo-800 rounded">
                        Authorized Scope
                      </span>
                    ) : loadingPcs ? (
                      <span className="flex items-center gap-1 text-[10px] text-indigo-600 font-semibold">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Loading</span>
                      </span>
                    ) : selectedStateId ? (
                      <span className="text-[10px] text-slate-400">{pcs.length} available</span>
                    ) : null}
                  </div>
                  {isCandidate ? (
                    <div className="w-full px-2.5 py-1.5 bg-indigo-50/70 border border-indigo-200 rounded-lg text-xs font-bold text-indigo-900 flex items-center justify-between">
                      <span className="truncate">{candidateScopeConstituency}</span>
                      <span className="text-[10px] text-indigo-600 font-extrabold ml-1">🔒 Locked</span>
                    </div>
                  ) : (
                    <select
                      value={selectedPcId}
                      onChange={e => setSelectedPc(e.target.value)}
                      disabled={!selectedStateId || loadingPcs || isPcsEmpty}
                      className={`w-full px-2.5 py-1.5 bg-slate-50 border rounded-lg text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                        loadingPcs ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-300'
                      }`}
                    >
                      <option value="">
                        {!selectedStateId
                          ? 'Select State First'
                          : loadingPcs
                            ? 'Fetching PCs from PostgreSQL...'
                            : isPcsEmpty
                              ? 'No PCs in PostgreSQL for this State'
                              : 'All PCs in Scope'}
                      </option>
                      {pcs.map(p => (
                        <option key={p.id || p.name} value={p.id || p.name}>
                          {p.pc_number || p.pcNumber ? `#${p.pc_number || p.pcNumber} ` : ''}{p.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* 4. ASSEMBLY SEGMENT (AC) */}
                <div className="space-y-1">
                  <label className="text-slate-600 font-bold text-[11px] flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <span>4. Assembly (AC)</span>
                      {isAcsEmpty && <span className="text-[10px] text-amber-600 font-semibold">(0 in DB)</span>}
                    </span>
                    {loadingAcs ? (
                      <span className="flex items-center gap-1 text-[10px] text-indigo-600 font-semibold">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Loading</span>
                      </span>
                    ) : (selectedStateId || selectedDistrictId || selectedPcId) ? (
                      <span className="text-[10px] text-slate-400">{acs.length} available</span>
                    ) : null}
                  </label>
                  <select
                    value={selectedAcId}
                    onChange={e => setSelectedAc(e.target.value)}
                    disabled={(!selectedStateId && !selectedDistrictId && !selectedPcId) || loadingAcs || isAcsEmpty}
                    className={`w-full px-2.5 py-1.5 bg-slate-50 border rounded-lg text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                      loadingAcs ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-300'
                    }`}
                  >
                    <option value="">
                      {!selectedStateId && !selectedDistrictId && !selectedPcId
                        ? 'Select Parent Level'
                        : loadingAcs
                          ? 'Fetching ACs from PostgreSQL...'
                          : isAcsEmpty
                            ? 'No ACs in PostgreSQL for this scope'
                            : 'All Assembly Segments'}
                    </option>
                    {acs.map(a => (
                      <option key={a.id || a.name} value={a.id || a.name}>
                        {a.ac_number || a.acNumber ? `AC #${a.ac_number || a.acNumber} ` : ''}{a.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 5. MUNICIPAL WARD / ZONE */}
                <div className="space-y-1">
                  <label className="text-slate-600 font-bold text-[11px] flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <span>5. Ward / Zone</span>
                      {isWardsEmpty && <span className="text-[10px] text-amber-600 font-semibold">(0 in DB)</span>}
                    </span>
                    {loadingWards ? (
                      <span className="flex items-center gap-1 text-[10px] text-indigo-600 font-semibold">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Loading</span>
                      </span>
                    ) : selectedAcId ? (
                      <span className="text-[10px] text-slate-400">{wards.length} available</span>
                    ) : null}
                  </label>
                  <select
                    value={selectedWardId}
                    onChange={e => setSelectedWard(e.target.value)}
                    disabled={!selectedAcId || loadingWards || isWardsEmpty}
                    className={`w-full px-2.5 py-1.5 bg-slate-50 border rounded-lg text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                      loadingWards ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-300'
                    }`}
                  >
                    <option value="">
                      {!selectedAcId
                        ? 'Select AC First'
                        : loadingWards
                          ? 'Fetching Wards from PostgreSQL...'
                          : isWardsEmpty
                            ? 'No Wards in PostgreSQL for this AC'
                            : 'All Wards in AC'}
                    </option>
                    {wards.map(w => (
                      <option key={w.id || w.name} value={w.id || w.name}>
                        {w.ward_number || w.wardNumber ? `W#${w.ward_number || w.wardNumber} ` : ''}{w.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 6. POLLING BOOTH STATION */}
                <div className="space-y-1">
                  <label className="text-slate-600 font-bold text-[11px] flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <span>6. Polling Booth</span>
                      {isBoothsEmpty && <span className="text-[10px] text-amber-600 font-semibold">(0 in DB)</span>}
                    </span>
                    {loadingBooths ? (
                      <span className="flex items-center gap-1 text-[10px] text-indigo-600 font-semibold">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Loading</span>
                      </span>
                    ) : selectedAcId ? (
                      <span className="text-[10px] text-slate-400">{booths.length} available</span>
                    ) : null}
                  </label>
                  <select
                    value={selectedBoothId}
                    onChange={e => setSelectedBooth(e.target.value)}
                    disabled={!selectedAcId || loadingBooths || isBoothsEmpty}
                    className={`w-full px-2.5 py-1.5 bg-slate-50 border rounded-lg text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                      loadingBooths ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-300'
                    }`}
                  >
                    <option value="">
                      {!selectedAcId
                        ? 'Select AC/Ward First'
                        : loadingBooths
                          ? 'Fetching Booths from PostgreSQL...'
                          : isBoothsEmpty
                            ? 'No Booths in PostgreSQL for this scope'
                            : 'All Booths in Scope'}
                    </option>
                    {booths.map(b => (
                      <option key={b.id || b.name} value={b.booth_number ? String(b.booth_number) : (b.id || b.name)}>
                        {b.booth_number || b.boothNumber ? `B#${b.booth_number || b.boothNumber} - ` : ''}{b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* PostgreSQL Scope Status Bar / Empty State Feedback */}
              {(isDistrictsEmpty || isPcsEmpty || isAcsEmpty || isWardsEmpty || isBoothsEmpty) && (
                <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl flex items-center gap-2.5 text-xs text-amber-800 animate-fade-in">
                  <Layers className="w-4 h-4 text-amber-600 shrink-0" />
                  <div className="flex-1">
                    <span className="font-bold">Authoritative PostgreSQL Status: </span>
                    <span>
                      {isDistrictsEmpty && 'No districts are recorded in PostgreSQL under the selected State. '}
                      {isPcsEmpty && 'No Parliamentary Constituencies (PCs) recorded under this State. '}
                      {isAcsEmpty && 'No Assembly Constituencies (ACs) recorded under this selection. '}
                      {isWardsEmpty && 'No municipal wards recorded under this Assembly Segment. '}
                      {isBoothsEmpty && 'No polling booths recorded under this selection. '}
                      <strong className="text-amber-900 font-semibold">Strict 100% database fidelity is active — no fallback or synthetic mock options are displayed.</strong>
                    </span>
                  </div>
                </div>
              )}

              {/* Dynamic Breadcrumb with 1-Click Drill-Up */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-600">
                <span className="text-slate-400 text-[11px] mr-1">Scope Trail:</span>
                {geoBreadcrumbTrail.map((crumb, idx) => (
                  <React.Fragment key={crumb.level}>
                    {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                    <button
                      type="button"
                      onClick={() => {
                        resetTo(crumb.level);
                        setCurrentPage(1);
                      }}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        crumb.active
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {crumb.label}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Row 2: Status Tags & Key Interest Filters */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <Tag className="w-3.5 h-3.5 text-indigo-600" />
                <span>2. Categorize by Status Tags & Key Interests:</span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Status Tag Pill Buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => handleFilterChange(setStatusTagFilter, 'All')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      statusTagFilter === 'All'
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    All Tags
                  </button>

                  <button
                    onClick={() => handleFilterChange(setStatusTagFilter, 'Supporter')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                      statusTagFilter === 'Supporter'
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>Supporter</span>
                  </button>

                  <button
                    onClick={() => handleFilterChange(setStatusTagFilter, 'Undecided')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                      statusTagFilter === 'Undecided'
                        ? 'bg-amber-600 text-white shadow-2xs'
                        : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                    }`}
                  >
                    <HelpCircle className="w-3 h-3 text-amber-600" />
                    <span>Undecided</span>
                  </button>

                  <button
                    onClick={() => handleFilterChange(setStatusTagFilter, 'Opposition')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                      statusTagFilter === 'Opposition'
                        ? 'bg-rose-600 text-white shadow-2xs'
                        : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                    }`}
                  >
                    <ShieldAlert className="w-3 h-3 text-rose-600" />
                    <span>Opposition</span>
                  </button>

                  <button
                    onClick={() => handleFilterChange(setStatusTagFilter, 'First-Time Voter')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                      statusTagFilter === 'First-Time Voter'
                        ? 'bg-purple-600 text-white shadow-2xs'
                        : 'bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 text-purple-600" />
                    <span>First-Time</span>
                  </button>

                  <button
                    onClick={() => handleFilterChange(setStatusTagFilter, 'Influencer')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                      statusTagFilter === 'Influencer'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'
                    }`}
                  >
                    <Award className="w-3 h-3 text-blue-600" />
                    <span>Influencer</span>
                  </button>
                </div>

                {/* Key Interests Dropdown */}
                <div className="flex items-center space-x-1.5">
                  <label className="text-xs font-bold text-slate-700">Key Interest:</label>
                  <select
                    value={selectedInterestFilter}
                    onChange={e => handleFilterChange(setSelectedInterestFilter, e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:bg-white focus:outline-hidden"
                  >
                    <option value="All">All Key Interests ({KEY_INTERESTS_LIST.length})</option>
                    {KEY_INTERESTS_LIST.map(interest => (
                      <option key={interest} value={interest}>{interest}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Row 3: Real-Time Multi-Field Search (EPIC, Name, Phone, Email) */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Global Search Bar */}
                <div className="relative flex-1 min-w-[260px] max-w-lg">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search across EPIC No., Name, Phone, Email, Locality, Demands..."
                    value={searchQuery}
                    onChange={e => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setCurrentPage(1);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Toggle Targeted Fields Search */}
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-xl border flex items-center space-x-1.5 transition-all cursor-pointer ${
                      showAdvancedSearch
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-300 ring-2 ring-indigo-500/20'
                        : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Specific Field Search</span>
                    {(epicSearch || nameSearch || phoneSearch || emailSearch) && (
                      <span className="w-2 h-2 rounded-full bg-indigo-600" />
                    )}
                  </button>

                  {(selectedStateId || selectedDistrictId || selectedPcId || selectedAcId || selectedWardId || selectedBoothId || statusTagFilter !== 'All' || selectedInterestFilter !== 'All' || searchQuery || epicSearch || nameSearch || phoneSearch || emailSearch) && (
                    <button
                      onClick={() => {
                        clearGeographyHierarchy();
                        setStatusTagFilter('All');
                        setSelectedInterestFilter('All');
                        setSearchQuery('');
                        setEpicSearch('');
                        setNameSearch('');
                        setPhoneSearch('');
                        setEmailSearch('');
                        setCurrentPage(1);
                      }}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center space-x-1"
                    >
                      <X className="w-3 h-3" />
                      <span>Reset Filters</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Advanced Field-Specific Search Inputs (EPIC, Name, Email, Phone) */}
              {showAdvancedSearch && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-3.5 bg-slate-50 rounded-xl border border-slate-200 animate-fade-in">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Search by EPIC No</label>
                    <input
                      type="text"
                      placeholder="e.g. UP/54/218/100001"
                      value={epicSearch}
                      onChange={e => {
                        setEpicSearch(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:outline-hidden focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Search by Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Rajesh Verma"
                      value={nameSearch}
                      onChange={e => {
                        setNameSearch(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Search by Phone</label>
                    <input
                      type="text"
                      placeholder="e.g. 98123 45671"
                      value={phoneSearch}
                      onChange={e => {
                        setPhoneSearch(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-hidden focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Search by Email</label>
                    <input
                      type="text"
                      placeholder="e.g. rajesh@example.com"
                      value={emailSearch}
                      onChange={e => {
                        setEmailSearch(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:border-indigo-600"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bulk Action Toolbar */}
          {selectedVoterIds.length > 0 && (
            <div className="bg-indigo-950 text-white p-4 rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-4 border border-indigo-800 animate-fade-in">
              <div className="flex items-center space-x-3">
                <span className="px-3 py-1 bg-indigo-700 text-white font-mono font-bold text-xs rounded-xl shadow-inner">
                  {selectedVoterIds.length} Selected
                </span>
                <span className="text-xs font-bold text-indigo-200">
                  Bulk Actions:
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleBulkStatusChange('Supporter')}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-2xs flex items-center space-x-1 transition-all cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Set as Supporter</span>
                </button>

                <button
                  onClick={() => handleBulkStatusChange('Undecided')}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl shadow-2xs flex items-center space-x-1 transition-all cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Set as Undecided</span>
                </button>

                <button
                  onClick={() => setShowBulkGeoModal(true)}
                  className="px-3 py-1.5 bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl shadow-2xs flex items-center space-x-1 transition-all cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Assign Geography</span>
                </button>

                <button
                  onClick={() => setShowBulkInterestModal(true)}
                  className="px-3 py-1.5 bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl shadow-2xs flex items-center space-x-1 transition-all cursor-pointer"
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>Add Interest Tag</span>
                </button>

                {!isRestrictedRole && (
                  <button
                    onClick={() => setShowAdvancedPipelineModal(true)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-2xs flex items-center space-x-1 transition-all cursor-pointer"
                    title="Open Advanced ECI Forms and Bulk Mutation Pipeline"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>ECI & Bulk Pipeline</span>
                  </button>
                )}

                {!isRestrictedRole && (
                  <button
                    onClick={handleBulkDelete}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl shadow-2xs flex items-center space-x-1 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}

                <button
                  onClick={() => setSelectedVoterIds([])}
                  className="p-1.5 text-indigo-300 hover:text-white rounded-lg cursor-pointer"
                  title="Deselect all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Main Paginated Constituents Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Table Top Controls & Pagination Limit Switcher */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <span className="text-xs font-bold text-slate-800">
                  Showing <strong className="text-slate-900 font-mono">
                    {totalVotersCount > 0 ? (currentPage - 1) * pageSize + 1 : 0}
                  </strong> to <strong className="text-slate-900 font-mono">
                    {Math.min(currentPage * pageSize, totalVotersCount)}
                  </strong> of <strong className="text-slate-900 font-mono">{totalVotersCount}</strong> registered constituents
                </span>
                <span className="text-[11px] text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded-md font-semibold">
                  Server-Side Stream: 1-Click Status Switcher Enabled
                </span>
              </div>

              {/* Items Per Page (10 / 25 / 50 / 100) */}
              <div className="flex items-center space-x-2">
                <label className="text-xs font-bold text-slate-600">Rows per page:</label>
                <div className="flex items-center bg-white border border-slate-300 rounded-lg p-0.5 shadow-2xs">
                  {[10, 25, 50].map((num) => (
                    <button
                      key={num}
                      onClick={() => {
                        setPageSize(num);
                        setCurrentPage(1);
                      }}
                      className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                        pageSize === num
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>

                <button
                  onClick={loadPaginatedVoters}
                  className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer ml-1"
                  title="Refresh Table"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
                </button>

                {!isRestrictedRole && (
                  <button
                    onClick={handleDeleteAllMatching}
                    className="ml-2 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 text-xs font-bold rounded-lg border border-rose-200 shadow-2xs flex items-center space-x-1 transition-all cursor-pointer"
                    title="Permanently delete ALL voter records matching active filter settings across PostgreSQL"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete All Matching</span>
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="py-20 text-center text-slate-400">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-indigo-600" />
                <p className="text-xs font-bold text-slate-600">Streaming paginated voter records from database...</p>
              </div>
            ) : voters.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                  <Users className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">No matching constituents found</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  No voter records matched the current geography or search parameters. Try resetting filters or adding new voters.
                </p>
                <div className="flex items-center justify-center space-x-2 pt-1">
                  <button
                    onClick={handleOpenCreateModal}
                    className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md hover:bg-indigo-500"
                  >
                    Add Constituent
                  </button>
                  <button
                    onClick={() => setShowBulkUploadModal(true)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Import Spreadsheet
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100/75 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      <th className="py-3 px-4 w-10">
                        <button onClick={handleSelectAllOnPage} className="cursor-pointer">
                          {isCurrentPageAllSelected ? (
                            <CheckSquare className="w-4 h-4 text-indigo-600" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                      </th>
                      <th className="py-3 px-4">Constituent & Demographics</th>
                      <th className="py-3 px-4">Status Tag (1-Click Switch)</th>
                      <th className="py-3 px-4">Constituency Geography</th>
                      <th className="py-3 px-4">Key Interests & Priorities</th>
                      <th className="py-3 px-4">Contact Info</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {voters.map((voter, index) => {
                      const isSelected = selectedVoterIds.includes(voter.id);
                      const statusTag = voter.status_tag || 'Undecided';
                      const interests = Array.isArray(voter.key_interests) ? voter.key_interests : [];

                      return (
                        <tr
                          key={voter.dbId ? `vtr-db-${voter.dbId}` : `${voter.id || 'vtr'}-${voter.epic_No || ''}-${index}`}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            isSelected ? 'bg-indigo-50/60' : ''
                          }`}
                        >
                          {/* Checkbox */}
                          <td className="py-3 px-4">
                            <button
                              onClick={(e) => handleToggleSelectOne(voter.id, e)}
                              className="cursor-pointer"
                            >
                              {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-indigo-600" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-400" />
                              )}
                            </button>
                          </td>

                          {/* Constituent Name & Demographics */}
                          <td className="py-3 px-4">
                            <div className="space-y-0.5">
                              <div className="flex items-center space-x-2">
                                <span className="font-bold text-slate-900 text-xs hover:text-indigo-600">
                                  {voter.name}
                                </span>
                                <span className="text-[10px] text-slate-500 font-mono">
                                  ({voter.gender || 'M'}, {voter.age || 35}y)
                                </span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <span className="text-[10px] font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">
                                  {voter.epic_No || voter.epic_no || voter.epic_card_no}
                                </span>
                                {voter.caste_community_tag && (
                                  <span className="text-[10px] text-slate-500 font-medium">
                                    • {voter.caste_community_tag}
                                  </span>
                                )}
                              </div>
                              {(voter.house_no || voter.relative_name) && (
                                <div className="text-[10px] text-slate-600 font-medium truncate max-w-[220px]">
                                  <span className="font-semibold text-slate-800">H.No:</span> {voter.house_no || '—'} • <span className="font-semibold text-slate-800">{voter.relation_type || voter.relationship_type || 'Rel'}:</span> {voter.relative_name || voter.father_name || '—'}
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Status Tag (1-Click Inline Switcher) */}
                          <td className="py-3 px-4">
                            <div
                              onClick={(e) => handleInlineStatusToggle(voter, e)}
                              className="inline-block cursor-pointer transition-transform hover:scale-105"
                              title="Click to toggle status (Supporter -> Undecided -> Opposition)"
                            >
                              {getStatusBadge(statusTag)}
                            </div>
                          </td>

                          {/* Geography Hierarchy */}
                          <td className="py-3 px-4">
                            <div className="space-y-0.5">
                              <div className="flex items-center space-x-1 text-slate-800 font-semibold text-xs">
                                <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                                <span>{voter.ward || 'Ward #14 Dashaswamedh'}</span>
                              </div>
                              <div className="text-[10px] text-slate-500 truncate max-w-[200px]" title={voter.booth_id}>
                                {voter.booth_id || 'Booth #42'}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate max-w-[200px]">
                                {voter.assembly_name || 'Varanasi Cantt (AC-388)'}
                              </div>
                            </div>
                          </td>

                          {/* Key Interests & Priorities */}
                          <td className="py-3 px-4 max-w-xs">
                            <div className="flex flex-wrap gap-1">
                              {interests.length > 0 ? (
                                interests.slice(0, 2).map((tag, tIdx) => (
                                  <span
                                    key={tIdx}
                                    className="px-2 py-0.5 bg-slate-100 text-slate-800 border border-slate-200 rounded text-[10px] font-semibold truncate max-w-[140px]"
                                    title={tag}
                                  >
                                    {tag}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[10px] text-slate-400 italic">No interests logged</span>
                              )}
                              {interests.length > 2 && (
                                <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 px-1.5 py-0.5 rounded">
                                  +{interests.length - 2}
                                </span>
                              )}
                            </div>
                            {voter.key_demands && (
                              <p className="text-[10px] text-slate-600 truncate mt-1 italic max-w-[200px]" title={voter.key_demands}>
                                "{voter.key_demands}"
                              </p>
                            )}
                          </td>

                          {/* Contact Info */}
                          <td className="py-3 px-4">
                            <div className="space-y-0.5">
                              {voter.phone ? (
                                <div className="flex items-center space-x-1 text-[11px] text-slate-800 font-mono font-semibold">
                                  <Phone className="w-3 h-3 text-slate-400" />
                                  <span>{voter.phone}</span>
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-400">No phone</span>
                              )}
                              {voter.email && (
                                <div className="flex items-center space-x-1 text-[10px] text-slate-500 truncate max-w-[150px]">
                                  <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span>{voter.email}</span>
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Action Buttons */}
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end space-x-1.5">
                              <button
                                onClick={() => {
                                  setSentimentTargetVoter(voter);
                                  setModuleTab('sentiment');
                                }}
                                className="px-2 py-1 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-all cursor-pointer flex items-center space-x-1 text-[11px] font-bold"
                                title="Analyze Call Transcripts / Social Mentions with Gemini AI"
                              >
                                <Sparkles className="w-3 h-3 text-indigo-600" />
                                <span>AI Sentiment</span>
                              </button>
                              {!isRestrictedRole && (
                                <button
                                  onClick={() => handleOpenEditModal(voter)}
                                  className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all cursor-pointer"
                                  title="Edit Constituent"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {!isRestrictedRole && (
                                <button
                                  onClick={() => handleDeleteVoter(voter.id, voter.name)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Bottom Pagination Controls Bar */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-slate-600 font-semibold">
                Page <strong className="text-slate-900 font-mono">{currentPage}</strong> of <strong className="text-slate-900 font-mono">{totalPages}</strong> • Total <strong className="text-indigo-700 font-mono">{totalVotersCount}</strong> Constituents
              </div>

              {/* Page Number Buttons */}
              <div className="flex items-center space-x-1">
                {/* First Page */}
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1 || loading}
                  className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="First Page"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </button>

                {/* Prev Page */}
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1 || loading}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center space-x-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>

                {/* Page Number Chips */}
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let pageNum = i + 1;
                  if (totalPages > 5 && currentPage > 3) {
                    pageNum = currentPage - 3 + i;
                    if (pageNum > totalPages) pageNum = totalPages - (4 - i);
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        currentPage === pageNum
                          ? 'bg-indigo-600 text-white shadow-2xs font-mono'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 font-mono'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                {/* Next Page */}
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages || loading}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center space-x-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>

                {/* Last Page */}
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages || loading}
                  className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="Last Page"
                >
                  <ChevronsRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Bulk Upload Modal (Excel & CSV) */}
      <VoterBulkUploadModal
        isOpen={showBulkUploadModal}
        onClose={() => setShowBulkUploadModal(false)}
        currentConstituency={constituencyFilter !== 'All' ? constituencyFilter : 'Varanasi'}
        onImportSuccess={async (res) => {
          notifySuccess(`Imported ${res.savedCount || 'all'} voters successfully!`);
          await loadPaginatedVoters();
          loadMetaInfo();
        }}
      />

      {/* Date Backups Manager Modal */}
      <VoterBackupManagerModal
        isOpen={showBackupModal}
        onClose={() => setShowBackupModal(false)}
        currentConstituency={constituencyFilter !== 'All' ? constituencyFilter : 'All'}
        onNotification={(msg, type) => {
          if (type === 'error') notifyError(msg);
          else notifySuccess(msg);
          loadMetaInfo();
        }}
      />

      {/* Constituency Hierarchy & Mapping Modal */}
      <ConstituencyHierarchyModal
        isOpen={showHierarchyModal}
        onClose={() => setShowHierarchyModal(false)}
        selectedConstituency={constituencyFilter !== 'All' ? constituencyFilter : 'Varanasi'}
        onApplyFilter={(filters) => {
          if (typeof filters === 'object' && filters !== null) {
            if (filters.constituency && filters.constituency !== 'All') setSelectedPc(filters.constituency);
            if (filters.ac && filters.ac !== 'All') setSelectedAc(filters.ac);
            if (filters.ward && filters.ward !== 'All') setSelectedWard(filters.ward);
            if (filters.booth && filters.booth !== 'All') setSelectedBooth(filters.booth);
            const appliedLabel = filters.booth !== 'All' ? filters.booth : (filters.ward !== 'All' ? filters.ward : (filters.ac !== 'All' ? filters.ac : filters.constituency));
            notifySuccess(`Applied filter: ${appliedLabel}`);
          } else if (typeof filters === 'string') {
            setSelectedAc(filters);
            notifySuccess(`Applied filter: ${filters}`);
          }
          setShowHierarchyModal(false);
          setCurrentPage(1);
        }}
      />

      {/* Voter-to-Hierarchy Live Cross-Referencing & Audit Modal */}
      <VoterHierarchySyncModal
        isOpen={showHierarchySyncModal}
        onClose={() => setShowHierarchySyncModal(false)}
        voters={voters}
        onApplySync={(report) => {
          notifySuccess(`Audited and synchronized ${report.syncedCount} voter records with master ECI hierarchy`);
          fetchVoters();
        }}
      />

      {/* Advanced Bulk Management & ECI Statutory Forms Pipeline Modal */}
      <AdvancedBulkPipelineModal
        isOpen={showAdvancedPipelineModal}
        onClose={() => setShowAdvancedPipelineModal(false)}
        selectedVoters={voters.filter(v => selectedVoterIds.includes(v.id))}
        allVoters={voters}
        onRefresh={() => {
          fetchVoters();
          setSelectedVoterIds([]);
        }}
      />

      {/* Single Constituent Add / Edit Modal */}
      {showVoterModal && (
        <div className="fixed inset-0 z-[9999] bg-slate-900/75 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 pt-4 sm:pt-8 overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden my-2 sm:my-4 flex flex-col max-h-[92vh] animate-scale-up">
            {/* Sticky Modal Top Header */}
            <div className="sticky top-0 z-20 px-6 py-4 bg-slate-900 text-white flex items-center justify-between shadow-md">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                  <Vote className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-black text-white">
                    {isEditing ? `Edit Constituent: ${voterForm.name}` : 'Add Constituent to Database'}
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Set geography hierarchy, status tag, and key policy interests.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowVoterModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveVoter} className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Section 1: Demographics & Identity */}
              <div className="space-y-3">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider border-b border-slate-200 pb-1">
                  1. Constituent Demographics
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2 space-y-1">
                    <label className="text-xs font-bold text-slate-700">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Kumar Verma"
                      value={voterForm.name}
                      onChange={e => setVoterForm({ ...voterForm, name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">EPIC Voter ID No *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. UP/54/218/100001"
                      value={voterForm.epic_No}
                      onChange={e => setVoterForm({ ...voterForm, epic_No: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Age</label>
                    <input
                      type="number"
                      min="18"
                      max="115"
                      value={voterForm.age}
                      onChange={e => setVoterForm({ ...voterForm, age: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Gender</label>
                    <select
                      value={voterForm.gender}
                      onChange={e => setVoterForm({ ...voterForm, gender: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Mobile Phone</label>
                    <input
                      type="tel"
                      placeholder="+91 98123 45678"
                      value={voterForm.phone}
                      onChange={e => setVoterForm({ ...voterForm, phone: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Email Address</label>
                    <input
                      type="email"
                      placeholder="voter@example.com"
                      value={voterForm.email}
                      onChange={e => setVoterForm({ ...voterForm, email: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Household & Electoral Roll Details */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    2. Household & Electoral Roll Details *
                  </h3>
                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                    Mandatory ECI Roll Fields
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">House / Door / Flat No *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. B-14/102 or Flat 4B"
                      value={voterForm.house_no}
                      onChange={e => setVoterForm({ ...voterForm, house_no: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Father / Husband / Guardian Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Shri Ram Prasad Verma"
                      value={voterForm.relative_name}
                      onChange={e => setVoterForm({ ...voterForm, relative_name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Relationship *</label>
                    <select
                      value={voterForm.relation_type}
                      onChange={e => setVoterForm({ ...voterForm, relation_type: e.target.value, relationship_type: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                    >
                      <option value="Father">Father</option>
                      <option value="Husband">Husband</option>
                      <option value="Mother">Mother</option>
                      <option value="Guardian">Guardian</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 3: Geography Mapping */}
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider border-b border-slate-200 pb-1">
                  3. Geography Mapping (PC • AC • Ward • Booth)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">State</label>
                    <input
                      type="text"
                      value={voterForm.state}
                      onChange={e => setVoterForm({ ...voterForm, state: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Parliamentary Constituency (PC)</label>
                    <input
                      type="text"
                      value={voterForm.constituency_name}
                      onChange={e => setVoterForm({ ...voterForm, constituency_name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Assembly Segment (AC)</label>
                    <input
                      type="text"
                      value={voterForm.assembly_name}
                      onChange={e => setVoterForm({ ...voterForm, assembly_name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Municipal Ward / Zone</label>
                    <input
                      type="text"
                      value={voterForm.ward}
                      onChange={e => setVoterForm({ ...voterForm, ward: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Polling Booth Station</label>
                    <input
                      type="text"
                      value={voterForm.booth_id}
                      onChange={e => setVoterForm({ ...voterForm, booth_id: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Locality & Pincode</label>
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        placeholder="e.g. Dashaswamedh Road"
                        value={voterForm.locality}
                        onChange={e => setVoterForm({ ...voterForm, locality: e.target.value })}
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                      />
                      <input
                        type="text"
                        placeholder="221001"
                        value={voterForm.pincode}
                        onChange={e => setVoterForm({ ...voterForm, pincode: e.target.value })}
                        className="w-24 px-2 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-hidden"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 4: Status Tag & Key Interests */}
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider border-b border-slate-200 pb-1">
                  4. Status Tags & Key Issue Interests
                </h3>

                {/* Status Tag Picker */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Constituent Status Tag:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {STATUS_TAG_OPTIONS.map(opt => {
                      const isSelected = voterForm.status_tag === opt.id;
                      return (
                        <div
                          key={opt.id}
                          onClick={() => setVoterForm({ ...voterForm, status_tag: opt.id })}
                          className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center space-x-2 ${
                            isSelected
                              ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${opt.bg}`} />
                          <span className="text-xs font-bold">{opt.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Key Interests Multi-Tag Picker */}
                <div className="space-y-1.5 pt-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    Key Issue Interests (Click to tag):
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {KEY_INTERESTS_LIST.map(interest => {
                      const isSelected = (voterForm.key_interests || []).includes(interest);
                      return (
                        <button
                          key={interest}
                          type="button"
                          onClick={() => toggleInterestInForm(interest)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                          }`}
                        >
                          <span>{interest}</span>
                          {isSelected && <span className="ml-1 text-[10px]">✓</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Specific Demands Notes */}
                <div className="space-y-1 pt-2">
                  <label className="text-xs font-bold text-slate-700">Specific Demands / Notes</label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Subsidized yarn supply, drinking water pressure in lane 4..."
                    value={voterForm.key_demands}
                    onChange={e => setVoterForm({ ...voterForm, key_demands: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-xs flex items-center justify-end space-x-3 pt-3 pb-1 border-t border-slate-200 mt-4">
                <button
                  type="button"
                  onClick={() => setShowVoterModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-2 transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isEditing ? 'Save Changes' : 'Add Constituent'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Geography Modal */}
      {showBulkGeoModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <MapPin className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Bulk Assign Geography ({selectedVoterIds.length} voters)
                </h3>
              </div>
              <button onClick={() => setShowBulkGeoModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBulkGeoSave} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Municipal Ward / Zone</label>
                <input
                  type="text"
                  required
                  value={bulkGeoForm.ward}
                  onChange={e => setBulkGeoForm({ ...bulkGeoForm, ward: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Polling Booth Station</label>
                <input
                  type="text"
                  required
                  value={bulkGeoForm.booth_id}
                  onChange={e => setBulkGeoForm({ ...bulkGeoForm, booth_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Locality / Colony (Optional)</label>
                <input
                  type="text"
                  value={bulkGeoForm.locality}
                  onChange={e => setBulkGeoForm({ ...bulkGeoForm, locality: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowBulkGeoModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl"
                >
                  Apply to {selectedVoterIds.length} Voters
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Interest Modal */}
      {showBulkInterestModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <Tag className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Bulk Add Interest Tag ({selectedVoterIds.length} voters)
                </h3>
              </div>
              <button onClick={() => setShowBulkInterestModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-700">Select Interest Tag to Add:</label>
              <select
                value={bulkInterestTag}
                onChange={e => setBulkInterestTag(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
              >
                {KEY_INTERESTS_LIST.map(interest => (
                  <option key={interest} value={interest}>{interest}</option>
                ))}
              </select>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowBulkInterestModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkAddInterest}
                  className="px-5 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl"
                >
                  Tag {selectedVoterIds.length} Voters
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Export Granularity & Background Job Modal */}
      {showGranularExportModal && (
        <BulkExportGranularityModal
          isOpen={showGranularExportModal}
          onClose={() => setShowGranularExportModal(false)}
          initialGranularity={granularExportConfig.granularity || 'PC'}
          initialPc={granularExportConfig.pc || constituencyFilter || 'Varanasi Lok Sabha (PC-77)'}
          initialAc={granularExportConfig.ac || assemblyFilter !== 'All' ? assemblyFilter : ''}
          initialBooth={granularExportConfig.booth || boothFilter !== 'All' ? boothFilter : ''}
          totalRecordsCount={serverStats?.total || totalVotersCount || 1058}
          currentFilters={{
            state: stateFilter,
            constituency: constituencyFilter,
            assembly: assemblyFilter,
            ward: wardFilter,
            booth: boothFilter,
            statusTag: statusTagFilter,
            search: searchQuery
          }}
          onExportStarted={(task) => {
            setActiveBackgroundTask(task);
            showInfo('Background Export Initialized', `Packaging ${task.scope} records. You can continue working safely.`);
          }}
        />
      )}

      {/* Cloud Database Sync Queue & Error Diagnostics Modal */}
      {showSyncDebuggerModal && (
        <SyncDebuggerDashboardModal
          isOpen={showSyncDebuggerModal}
          onClose={() => setShowSyncDebuggerModal(false)}
          onSyncComplete={() => {
            loadPaginatedVoters();
            showSuccess('Cloud Sync Complete', 'Pending changes synchronized with PostgreSQL database.');
          }}
        />
      )}

      {/* Committed Data Verification Hub Modal */}
      {showVerificationModal && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto p-6 relative border border-slate-200">
            <button
              onClick={() => {
                setShowVerificationModal(false);
                loadPaginatedVoters();
              }}
              className="absolute top-4 right-4 w-9 h-9 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 rounded-full transition-all cursor-pointer font-bold flex items-center justify-center z-20 shadow-sm"
              title="Close Verification Hub"
            >
              ✕
            </button>
            <CommittedDataVerificationHub
              initialEntity="voters"
              highlightBatchId={verificationBatchId}
              onClose={() => {
                setShowVerificationModal(false);
                loadPaginatedVoters();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
