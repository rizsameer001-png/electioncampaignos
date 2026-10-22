import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Globe, MapPin, Landmark, Building, Layers, Users, 
  Search, Plus, Edit3, Trash2, RefreshCw, ChevronRight,
  CheckCircle2, AlertTriangle, Phone, Mail, Compass, X, Filter,
  ChevronsLeft, ChevronLeft, ArrowRight, ShieldCheck,
  Check, FileSpreadsheet, Copy, Download, Upload, Eye,
  UserCheck, PieChart, BarChart2, CheckSquare, Square,
  Calendar, Award, Hash, Tag
} from 'lucide-react';
import { electoralHubService } from '../../services/electoralHubService';
import { useGeographyHierarchy } from '../../hooks/useGeographyHierarchy';
import UniversalDataImporter from '../common/UniversalDataImporter.jsx';

export const ElectoralCascadingExplorer = () => {
  // ---------------------------------------------------------------------------
  // Cascading Geography State Engine (with strict explicit clearing invariant)
  // ---------------------------------------------------------------------------
  const {
    selectedStateId,
    selectedDistrictId,
    selectedPcId,
    selectedAcId,
    selectedWardId,
    selectedBoothId,
    setSelectedStateId,
    setSelectedDistrictId,
    setSelectedPcId,
    setSelectedAcId,
    setSelectedWardId,
    setSelectedBoothId,
    states,
    districts,
    pcs,
    acs,
    wards,
    booths,
    setWards,
    setBooths,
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
    errors: geoErrors,
    currentState,
    currentDistrict,
    currentPc,
    currentAc,
    currentWard,
    currentBooth,
    resetTo,
    breadcrumbTrail
  } = useGeographyHierarchy({ autoFetch: true });

  const voterReqSeq = useRef(0);

  // Clear batch selection when active geographic scope changes
  useEffect(() => {
    setSelectedVoterIds([]);
    setVoterPagination(p => ({ ...p, page: 1 }));
  }, [selectedStateId, selectedDistrictId, selectedPcId, selectedAcId, selectedWardId, selectedBoothId]);

  // ---------------------------------------------------------------------------
  // Voter Roll Table State & Filtering
  // ---------------------------------------------------------------------------
  const [voters, setVoters] = useState([]);
  const [voterMetrics, setVoterMetrics] = useState({
    total: 0,
    male: 0,
    female: 0,
    supporters: 0,
    undecided: 0,
    opposed: 0,
    firstTimeVoters: 0,
    seniorCitizens: 0
  });
  const [voterPagination, setVoterPagination] = useState({
    page: 1,
    limit: 25,
    totalRecords: 0,
    totalPages: 1
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [genderFilter, setGenderFilter] = useState('ALL');
  const [loadingVoters, setLoadingVoters] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const [copiedEpic, setCopiedEpic] = useState(null);

  // ---------------------------------------------------------------------------
  // Batch Selection & Bulk Operations
  // ---------------------------------------------------------------------------
  const [selectedVoterIds, setSelectedVoterIds] = useState([]);
  const [showBulkStatusModal, setShowBulkStatusModal] = useState(false);
  const [bulkStatusValue, setBulkStatusValue] = useState('Supporter');
  const [bulkLikelihoodValue, setBulkLikelihoodValue] = useState('Strong Support');
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [bulkActionLoading, setBulkActionLoading] = useState(false);

  // ---------------------------------------------------------------------------
  // Modals for CRUD Operations & Importer/Exporter
  // ---------------------------------------------------------------------------
  const [viewingVoter, setViewingVoter] = useState(null);
  const [showAddVoterModal, setShowAddVoterModal] = useState(false);
  const [editingVoter, setEditingVoter] = useState(null);
  const [deletingVoter, setDeletingVoter] = useState(null);

  const [showAddBoothModal, setShowAddBoothModal] = useState(false);
  const [editingBooth, setEditingBooth] = useState(null);
  const [deletingBooth, setDeletingBooth] = useState(null);

  const [showAddWardModal, setShowAddWardModal] = useState(false);
  const [showAddAcModal, setShowAddAcModal] = useState(false);
  const [showAddDistrictModal, setShowAddDistrictModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [selectedTemplateEntity, setSelectedTemplateEntity] = useState("voters");
  const [showExportModal, setShowExportModal] = useState(false);
  const [selectedExportEntity, setSelectedExportEntity] = useState("voters");
  const [selectedExportFormat, setSelectedExportFormat] = useState("csv");
  const [exportingRecords, setExportingRecords] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [importing, setImporting] = useState(false);

  // Form states
  const [voterForm, setVoterForm] = useState({
    name: '',
    epic_no: '',
    age: '',
    gender: 'Male',
    relative_name: '',
    relative_type: 'Father',
    phone: '',
    email: '',
    address: '',
    locality: '',
    status_tag: 'Supporter',
    support_likelihood: 'Strong Support',
    caste_category: 'GEN',
    is_pwd: false,
    is_senior_citizen: false
  });

  const [boothForm, setBoothForm] = useState({
    booth_number: '',
    name: '',
    building_name: '',
    blo_name: '',
    blo_phone: '',
    is_sensitive: false,
    is_model_booth: false
  });

  const [wardForm, setWardForm] = useState({
    ward_number: '',
    name: '',
    local_body_type: 'Municipal Corporation',
    total_voters: 2500
  });

  const [districtForm, setDistrictForm] = useState({
    name: '',
    district_code: '',
    headquarters: '',
    total_population: 1500000
  });

  const [acForm, setAcForm] = useState({
    ac_number: '',
    name: '',
    category: 'GEN',
    total_electors: 350000,
    total_booths: 350
  });

  // Helper notification
  const showToast = (msg, type = 'success') => {
    setFeedbackMessage({ text: msg, type });
    setTimeout(() => setFeedbackMessage(null), 4500);
  };

  // ---------------------------------------------------------------------------
  // QUERY VOTERS FROM POSTGRESQL BASED ON ACTIVE SELECTION
  // ---------------------------------------------------------------------------
  const loadVoters = useCallback(async () => {
    const seq = ++voterReqSeq.current;
    setLoadingVoters(true);
    try {
      const activeState = states.find(s => String(s.id) === String(selectedStateId));
      const activeDistrict = districts.find(d => String(d.id) === String(selectedDistrictId));
      const activePc = pcs.find(p => String(p.id) === String(selectedPcId));
      const activeAc = acs.find(a => String(a.id) === String(selectedAcId));
      const activeWard = wards.find(w => String(w.id) === String(selectedWardId));
      const activeBooth = booths.find(b => String(b.id) === String(selectedBoothId));

      const params = {
        stateId: selectedStateId || undefined,
        state: activeState?.name || undefined,
        districtId: selectedDistrictId || undefined,
        district: activeDistrict?.name || undefined,
        pcId: selectedPcId || undefined,
        pc: activePc?.name || undefined,
        acId: selectedAcId || undefined,
        ac: activeAc?.name || undefined,
        wardId: selectedWardId || undefined,
        ward: activeWard?.name || undefined,
        boothId: selectedBoothId || undefined,
        boothNumber: activeBooth?.booth_number || activeBooth?.boothNumber || undefined,
        query: searchQuery.trim() || undefined,
        page: voterPagination.page,
        limit: voterPagination.limit
      };

      const res = await electoralHubService.getVoters(params);

      // Protect against out-of-order responses
      if (seq !== voterReqSeq.current) return;

      if (res && res.success) {
        let voterList = res.data || [];

        // Client filter for status and gender if specified
        if (statusFilter !== 'ALL') {
          voterList = voterList.filter(v => {
            const st = (v.status_tag || v.support_status || v.supportStatus || '').toUpperCase();
            return st.includes(statusFilter);
          });
        }
        if (genderFilter !== 'ALL') {
          voterList = voterList.filter(v => (v.gender || '').toUpperCase() === genderFilter);
        }

        setVoters(voterList);

        const totalRecords = res.total ?? res.pagination?.totalRecords ?? voterList.length;
        const totalPages = res.totalPages ?? res.pagination?.totalPages ?? 1;

        // Calculate active metrics
        const male = res.metrics?.male ?? voterList.filter(v => (v.gender || '').toLowerCase() === 'male').length;
        const female = res.metrics?.female ?? voterList.filter(v => (v.gender || '').toLowerCase() === 'female').length;
        const supporters = res.metrics?.supporters ?? voterList.filter(v => (v.status_tag || v.support_status || '').toLowerCase().includes('support')).length;
        const undecided = res.metrics?.undecided ?? voterList.filter(v => (v.status_tag || v.support_status || '').toLowerCase().includes('undecided')).length;
        const opposed = res.metrics?.opposed ?? Math.max(0, (res.metrics?.total || totalRecords) - supporters - undecided);
        const firstTimeVoters = voterList.filter(v => parseInt(v.age, 10) >= 18 && parseInt(v.age, 10) <= 25).length;
        const seniorCitizens = voterList.filter(v => parseInt(v.age, 10) >= 80 || v.is_senior_citizen || v.isSeniorCitizen).length;

        setVoterMetrics({
          total: res.metrics?.total ?? totalRecords,
          male,
          female,
          supporters,
          undecided,
          opposed,
          firstTimeVoters,
          seniorCitizens
        });

        setVoterPagination(prev => ({
          ...prev,
          totalRecords,
          totalPages
        }));
      }
    } catch (err) {
      if (seq === voterReqSeq.current) {
        console.error('Error fetching voters:', err);
        showToast('Error querying voters from PostgreSQL: ' + err.message, 'error');
      }
    } finally {
      if (seq === voterReqSeq.current) {
        setLoadingVoters(false);
      }
    }
  }, [
    selectedStateId, selectedDistrictId, selectedPcId, selectedAcId, 
    selectedWardId, selectedBoothId, states, districts, pcs, acs, 
    wards, booths, searchQuery, statusFilter, genderFilter, 
    voterPagination.page, voterPagination.limit
  ]);

  // Trigger voter reload when filters/pages change
  useEffect(() => {
    loadVoters();
  }, [loadVoters]);

  // ---------------------------------------------------------------------------
  // 1-CLICK DRILL-UP BREADCRUMB HANDLERS
  // ---------------------------------------------------------------------------
  const handleResetTo = (level) => {
    resetTo(level);
    setVoterPagination(p => ({ ...p, page: 1 }));
    setSelectedVoterIds([]);
  };

  // Copy EPIC handler
  const handleCopyEpic = (epic) => {
    if (!epic) return;
    navigator.clipboard.writeText(epic);
    setCopiedEpic(epic);
    setTimeout(() => setCopiedEpic(null), 2000);
  };

  // ---------------------------------------------------------------------------
  // 4. BATCH ACTIONS & SELECTION
  // ---------------------------------------------------------------------------
  const handleSelectAllOnPage = () => {
    const pageIds = voters.map(v => v.id);
    const allSelected = pageIds.length > 0 && pageIds.every(id => selectedVoterIds.includes(id));
    if (allSelected) {
      setSelectedVoterIds(prev => prev.filter(id => !pageIds.includes(id)));
    } else {
      setSelectedVoterIds(prev => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleToggleVoterSelection = (id) => {
    setSelectedVoterIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleExecuteBulkStatus = async () => {
    if (selectedVoterIds.length === 0) return;
    setBulkActionLoading(true);
    try {
      const res = await electoralHubService.bulkUpdateVoters(selectedVoterIds, {
        status_tag: bulkStatusValue,
        support_likelihood: bulkLikelihoodValue
      });
      if (res?.success) {
        showToast(`Successfully updated ${res.updatedCount || selectedVoterIds.length} electors in PostgreSQL!`);
        setShowBulkStatusModal(false);
        setSelectedVoterIds([]);
        loadVoters();
      }
    } catch (err) {
      console.error('Bulk update error:', err);
      showToast('Error during bulk status update: ' + err.message, 'error');
    } finally {
      setBulkActionLoading(false);
    }
  };

  const handleExecuteBulkDelete = async () => {
    if (selectedVoterIds.length === 0) return;
    setBulkActionLoading(true);
    try {
      const res = await electoralHubService.bulkDeleteVoters(selectedVoterIds);
      if (res?.success) {
        showToast(`Successfully deleted ${res.deletedCount || selectedVoterIds.length} elector(s) from PostgreSQL.`);
        setShowBulkDeleteModal(false);
        setSelectedVoterIds([]);
        loadVoters();
      }
    } catch (err) {
      console.error('Bulk delete error:', err);
      showToast('Error during bulk deletion: ' + err.message, 'error');
    } finally {
      setBulkActionLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 5. EXPORT & BULK IMPORT & TEMPLATES (CSV / XLSX / POSTGRESQL)
  // ---------------------------------------------------------------------------
  const handleDownloadTemplate = (entity, format = "csv") => {
    const url = electoralHubService.getTemplateDownloadUrl(entity, format);
    const link = document.createElement("a");
    link.href = url;
    link.download = `electoral_template_${entity}.${format}`;
    link.click();
    showToast(`Downloading official ${entity.toUpperCase()} template (${format.toUpperCase()})...`);
    setShowTemplatesModal(false);
  };

  const handleDownloadExport = (entity, format = "csv") => {
    setExportingRecords(true);
    const filters = {
      stateId: selectedStateId && selectedStateId !== "All" ? selectedStateId : undefined,
      districtId: selectedDistrictId && selectedDistrictId !== "All" ? selectedDistrictId : undefined,
      pcId: selectedPcId && selectedPcId !== "All" ? selectedPcId : undefined,
      acId: selectedAcId && selectedAcId !== "All" ? selectedAcId : undefined,
      wardId: selectedWardId && selectedWardId !== "All" ? selectedWardId : undefined,
      boothNumber: currentBooth?.booth_number || (selectedBoothId && selectedBoothId !== "All" ? selectedBoothId : undefined),
      assemblyName: currentAc?.name,
      wardName: currentWard?.name,
      stateName: currentState?.name,
      search: searchQuery || undefined
    };

    const url = electoralHubService.getExportDownloadUrl(entity, format, filters);
    const link = document.createElement("a");
    link.href = url;
    link.download = `electoral_export_${entity}_${Date.now()}.${format}`;
    link.click();
    showToast(`Initiated authoritative ${entity.toUpperCase()} export from PostgreSQL (${format.toUpperCase()}).`);
    setExportingRecords(false);
    setShowExportModal(false);
  };

  const handleImportComplete = (detail) => {
    showToast(`Bulk data successfully imported & persisted into PostgreSQL!`);
    loadVoters();
    if (selectedAcId) {
      electoralHubService.getWards({ acId: selectedAcId }).then(res => {
        if (res?.success && setWards) setWards(res.data || []);
      });
      electoralHubService.getBooths({ acId: selectedAcId, wardId: selectedWardId || undefined }).then(res => {
        if (res?.success && setBooths) setBooths(res.data || []);
      });
    }
  };
  const handleExportData = (format = 'csv') => {
    if (voters.length === 0) {
      showToast('No voter records to export in active scope.', 'error');
      return;
    }

    const scopeTag = [
      currentState?.name,
      currentDistrict?.name,
      currentAc?.name,
      currentBooth?.booth_number ? `Booth_${currentBooth.booth_number}` : ''
    ].filter(Boolean).join('_') || 'All_India';

    if (format === 'json') {
      const jsonStr = JSON.stringify(voters, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Voters_${scopeTag}_${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      showToast(`Exported ${voters.length} electors as JSON.`);
    } else {
      // CSV format
      const headers = ['id', 'epic_no', 'name', 'age', 'gender', 'relative_name', 'phone', 'state', 'constituency_name', 'assembly_name', 'ward', 'booth_number', 'status_tag', 'address'];
      const rows = voters.map(v => [
        v.id || '',
        `"${v.epic_no || v.epicNumber || ''}"`,
        `"${v.name || ''}"`,
        v.age || '',
        v.gender || '',
        `"${v.relative_name || ''}"`,
        `"${v.phone || ''}"`,
        `"${v.state || currentState?.name || ''}"`,
        `"${v.constituency_name || currentDistrict?.name || ''}"`,
        `"${v.assembly_name || currentAc?.name || ''}"`,
        `"${v.ward || currentWard?.name || ''}"`,
        v.booth_number || currentBooth?.booth_number || '',
        `"${v.status_tag || v.support_status || 'Undecided'}"`,
        `"${(v.address || v.locality || '').replace(/"/g, '""')}"`
      ]);

      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Voters_${scopeTag}_${Date.now()}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      showToast(`Exported ${voters.length} electors as CSV.`);
    }
  };

  const handleBulkImportJson = async () => {
    if (!importJsonText.trim()) {
      showToast('Please provide valid JSON records or CSV data to import.', 'error');
      return;
    }

    setImporting(true);
    try {
      let parsedRecords = [];
      try {
        parsedRecords = JSON.parse(importJsonText.trim());
      } catch (parseErr) {
        // Try parsing basic CSV
        const lines = importJsonText.trim().split('\n');
        if (lines.length > 1) {
          const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
          parsedRecords = lines.slice(1).map(line => {
            const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
            const obj = {};
            headers.forEach((h, i) => { obj[h] = vals[i] || ''; });
            return obj;
          });
        } else {
          throw new Error('Could not parse as JSON or CSV.');
        }
      }

      if (!Array.isArray(parsedRecords) || parsedRecords.length === 0) {
        throw new Error('No valid records found in payload.');
      }

      // Normalize records with current geographic context
      const normalized = parsedRecords.map((r, i) => ({
        name: r.name || r.full_name || `Imported Elector ${i + 1}`,
        epic_no: r.epic_no || r.epic || r.epicNumber || `UP/${Date.now().toString().slice(-4)}/${i + 1000}`,
        age: parseInt(r.age, 10) || 35,
        gender: r.gender || 'Male',
        phone: r.phone || r.mobile || '',
        email: r.email || '',
        state: r.state || currentState?.name || 'Uttar Pradesh',
        constituency_name: r.district || r.constituency_name || currentDistrict?.name || 'Varanasi',
        parliamentary_constituency: r.pc || r.parliamentary_constituency || currentPc?.name || 'Varanasi Lok Sabha (PC-77)',
        assembly_name: r.ac || r.assembly_name || currentAc?.name || 'Varanasi Cantt (AC-388)',
        ward: r.ward || currentWard?.name || 'Sigra Ward',
        booth_number: parseInt(r.booth_number || currentBooth?.booth_number || 101, 10),
        status_tag: r.status_tag || r.status || 'Supporter',
        support_likelihood: r.support_likelihood || 'Strong Support',
        address: r.address || r.locality || 'Civil Lines'
      }));

      const res = await electoralHubService.bulkImportVoters(normalized);
      if (res?.success) {
        showToast(`Successfully imported & persisted ${res.totalProcessed || normalized.length} electors into PostgreSQL!`);
        setShowImportModal(false);
        setImportJsonText('');
        loadVoters();
      }
    } catch (err) {
      console.error('Import error:', err);
      showToast('Import failed: ' + err.message, 'error');
    } finally {
      setImporting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 6. ACID CRUD OPERATIONS (UI -> API -> PostgreSQL -> UI Refresh)
  // ---------------------------------------------------------------------------

  // Handle Save (Create or Update) Voter
  const handleSaveVoter = async (e) => {
    e.preventDefault();
    try {
      if (!voterForm.name?.trim()) {
        showToast('Please enter the elector full name.', 'error');
        return;
      }
      if (!voterForm.epic_no?.trim()) {
        showToast('Please enter a valid EPIC voter number.', 'error');
        return;
      }

      const activeState = currentState?.name || '';
      const activeDistrict = currentDistrict?.name || '';
      const activePc = currentPc?.name || '';
      const activeAc = currentAc?.name || '';
      const activeWard = currentWard?.name || '';
      const activeBoothNum = currentBooth?.booth_number || currentBooth?.boothNumber || null;
      const activeBoothDesc = currentBooth?.name || (activeBoothNum ? `Booth #${activeBoothNum}` : '');

      const payload = {
        name: voterForm.name.trim(),
        epic_no: voterForm.epic_no.trim().toUpperCase(),
        age: voterForm.age ? parseInt(voterForm.age, 10) : null,
        gender: voterForm.gender || 'Other',
        phone: voterForm.phone?.trim() || null,
        email: voterForm.email?.trim() || null,
        relative_name: voterForm.relative_name?.trim() || null,
        relative_type: voterForm.relative_type || 'Father',
        house_number: voterForm.address?.trim() || null,
        section_name: voterForm.locality?.trim() || activeWard || null,
        address: voterForm.address?.trim() || null,
        locality: voterForm.locality?.trim() || null,
        pincode: null,
        state: activeState || null,
        constituency_name: activeDistrict || null,
        parliamentary_constituency: activePc || null,
        assembly_name: activeAc || null,
        ward: activeWard || null,
        booth_id: activeBoothDesc || null,
        booth_number: activeBoothNum,
        status_tag: voterForm.status_tag || 'Undecided',
        support_likelihood: voterForm.support_likelihood || 'Undecided',
        support_status: voterForm.support_likelihood || 'Undecided',
        voter_status: 'Active',
        caste_category: voterForm.caste_category || 'GEN',
        is_pwd: Boolean(voterForm.is_pwd),
        is_senior_citizen: Boolean(voterForm.is_senior_citizen)
      };

      if (editingVoter) {
        await electoralHubService.updateVoter(editingVoter.id, payload);
        showToast(`Voter ${payload.name} (${payload.epic_no}) successfully updated in PostgreSQL!`);
      } else {
        await electoralHubService.createVoter(payload);
        showToast(`Voter ${payload.name} (${payload.epic_no}) registered and saved to database!`);
      }

      setShowAddVoterModal(false);
      setEditingVoter(null);
      loadVoters();
    } catch (err) {
      console.error('Save voter error:', err);
      showToast('Database error saving voter: ' + err.message, 'error');
    }
  };

  // Handle Delete Voter
  const handleConfirmDeleteVoter = async () => {
    if (!deletingVoter) return;
    try {
      await electoralHubService.deleteVoter(deletingVoter.id);
      showToast(`Voter ${deletingVoter.name} deleted from PostgreSQL successfully.`, 'info');
      setDeletingVoter(null);
      loadVoters();
    } catch (err) {
      console.error('Delete voter error:', err);
      showToast('Error deleting voter: ' + err.message, 'error');
    }
  };

  // Handle Save Booth
  const handleSaveBooth = async (e) => {
    e.preventDefault();
    try {
      if (!selectedAcId) {
        showToast('Please select an Assembly Constituency (AC) first before adding a booth.', 'error');
        return;
      }
      const payload = {
        booth_number: parseInt(boothForm.booth_number, 10),
        name: boothForm.name.trim(),
        building_name: boothForm.building_name?.trim() || boothForm.name.trim(),
        blo_name: boothForm.blo_name?.trim() || null,
        blo_phone: boothForm.blo_phone?.trim() || null,
        ac_id: parseInt(selectedAcId, 10),
        ward_id: (boothForm.ward_id && boothForm.ward_id !== 'none') ? parseInt(boothForm.ward_id, 10) : (selectedWardId ? parseInt(selectedWardId, 10) : null),
        district_id: selectedDistrictId ? parseInt(selectedDistrictId, 10) : null,
        is_sensitive: Boolean(boothForm.is_sensitive),
        is_model_booth: Boolean(boothForm.is_model_booth),
        total_voters: 0
      };

      if (editingBooth) {
        await electoralHubService.updateBooth(editingBooth.id, payload);
        showToast(`Polling Station #${payload.booth_number} updated in PostgreSQL.`);
      } else {
        await electoralHubService.createBooth(payload);
        showToast(`Polling Station #${payload.booth_number} created and saved in PostgreSQL.`);
      }

      setShowAddBoothModal(false);
      setEditingBooth(null);

      // Refresh booth options
      const res = await electoralHubService.getBooths({ acId: selectedAcId, wardId: selectedWardId || undefined });
      if (res?.success) setBooths(res.data || []);
    } catch (err) {
      console.error('Save booth error:', err);
      showToast('Database error saving booth: ' + err.message, 'error');
    }
  };

  // Handle Save Ward
  const handleSaveWard = async (e) => {
    e.preventDefault();
    try {
      if (!selectedAcId) {
        showToast('Please select an Assembly Constituency (AC) first before adding a ward.', 'error');
        return;
      }
      const payload = {
        ward_number: parseInt(wardForm.ward_number, 10),
        name: wardForm.name.trim(),
        ac_id: parseInt(selectedAcId, 10),
        district_id: selectedDistrictId ? parseInt(selectedDistrictId, 10) : null,
        local_body_type: wardForm.local_body_type || 'Municipal Corporation',
        total_voters: wardForm.total_voters ? parseInt(wardForm.total_voters, 10) : 0
      };

      await electoralHubService.createWard(payload);
      showToast(`Ward #${payload.ward_number} (${payload.name}) saved to PostgreSQL database!`);
      setShowAddWardModal(false);

      const res = await electoralHubService.getWards({ acId: selectedAcId });
      if (res?.success) setWards(res.data || []);
    } catch (err) {
      console.error('Save ward error:', err);
      showToast('Error saving ward: ' + err.message, 'error');
    }
  };

  // Pre-fill Edit Voter modal
  const handleOpenEditVoter = (voter) => {
    setEditingVoter(voter);
    setVoterForm({
      name: voter.name || '',
      epic_no: voter.epic_no || voter.epicNumber || voter.epic_card_no || '',
      age: voter.age || '',
      gender: voter.gender || 'Male',
      relative_name: voter.relative_name || voter.relativeName || '',
      relative_type: voter.relation_type || voter.relationType || 'Father',
      phone: voter.phone || '',
      email: voter.email || '',
      address: voter.house_number || voter.houseNumber || voter.address || '',
      locality: voter.section_name || voter.sectionName || voter.locality || '',
      status_tag: voter.status_tag || voter.support_status || 'Supporter',
      support_likelihood: voter.support_likelihood || voter.supportStatus || 'Strong Support',
      caste_category: voter.caste_category || 'GEN',
      is_pwd: Boolean(voter.is_pwd || voter.isPwd),
      is_senior_citizen: Boolean(voter.is_senior_citizen || voter.isSeniorCitizen)
    });
    setShowAddVoterModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {feedbackMessage && (
        <div className={`p-4 rounded-2xl flex items-center justify-between shadow-lg text-xs font-bold transition-all ${
          feedbackMessage.type === 'error'
            ? 'bg-rose-50 border border-rose-200 text-rose-800'
            : feedbackMessage.type === 'info'
            ? 'bg-slate-900 border border-slate-700 text-white'
            : 'bg-emerald-50 border border-emerald-200 text-emerald-900'
        }`}>
          <div className="flex items-center gap-2.5">
            {feedbackMessage.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{feedbackMessage.text}</span>
          </div>
          <button onClick={() => setFeedbackMessage(null)} className="p-1 hover:opacity-75 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* HEADER & ACTIONS BAR */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded-full uppercase flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
              100% PostgreSQL-Driven
            </span>
            <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-extrabold rounded-full uppercase">
              6-Tier Cascading Navigation
            </span>
          </div>
          <h2 className="text-xl font-black text-slate-900 mt-1.5 flex items-center gap-2">
            <Globe className="w-5 h-5 text-indigo-600" />
            <span>Universal Electoral Data Hub</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Authoritative cascading hierarchy traversal: India → State → District → PC → AC → Ward → Booth → Voter Roll.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          {/* 1. Add Ward */}
          <button
            onClick={() => {
              if (!selectedAcId) {
                showToast('Please select an Assembly Constituency (AC) first before adding a municipal ward.', 'error');
                return;
              }
              setWardForm({
                ward_number: wards.length + 1,
                name: '',
                local_body_type: 'Municipal Corporation',
                total_voters: ''
              });
              setShowAddWardModal(true);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer ${
              selectedAcId ? 'bg-purple-600 hover:bg-purple-700 text-white' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
            }`}
            title={selectedAcId ? 'Add a new municipal ward to this AC' : 'Select an Assembly Constituency first'}
          >
            <Plus className="w-4 h-4" />
            <span>Add Ward {selectedAcId ? '' : '(Select AC)'}</span>
          </button>

          {/* 2. Add Booth */}
          <button
            onClick={() => {
              if (!selectedAcId) {
                showToast('Please select an Assembly Constituency (AC) first before adding a polling booth.', 'error');
                return;
              }
              setBoothForm({
                booth_number: booths.length + 1,
                name: '',
                building_name: '',
                blo_name: '',
                blo_phone: '',
                ward_id: selectedWardId || '',
                is_sensitive: false,
                is_model_booth: false
              });
              setEditingBooth(null);
              setShowAddBoothModal(true);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer ${
              selectedAcId ? 'bg-slate-900 hover:bg-slate-800 text-white' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
            }`}
            title={selectedAcId ? 'Add a new polling booth station to this AC' : 'Select an Assembly Constituency first'}
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            <span>Add Booth {selectedAcId ? '' : '(Select AC)'}</span>
          </button>

          {/* 3. Add Voter */}
          <button
            onClick={() => {
              setVoterForm({
                name: '',
                epic_no: '',
                age: '',
                gender: 'Male',
                relative_name: '',
                relative_type: 'Father',
                phone: '',
                email: '',
                address: '',
                locality: '',
                status_tag: 'Supporter',
                support_likelihood: 'Strong Support',
                caste_category: 'GEN',
                is_pwd: false,
                is_senior_citizen: false
              });
              setEditingVoter(null);
              setShowAddVoterModal(true);
            }}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Voter</span>
          </button>

          {/* 4. Import CSV / XLSX */}
          <button
            onClick={() => setShowImportModal(true)}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            title="Import CSV or XLSX files for Wards, Booths, or Voters with validation and dry run"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV / XLSX</span>
          </button>

          {/* 5. Download Templates */}
          <button
            onClick={() => setShowTemplatesModal(true)}
            className="px-3 py-2 bg-sky-50 text-sky-800 border border-sky-200 hover:bg-sky-100 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            title="Download verified canonical templates for Wards, Booths, or Voters"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-sky-600" />
            <span>Templates</span>
          </button>

          {/* 6. Export Records */}
          <button
            onClick={() => setShowExportModal(true)}
            className="px-3 py-2 bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            title="Export authoritative live PostgreSQL records (Wards, Booths, Voters) as CSV or XLSX"
          >
            <Download className="w-3.5 h-3.5 text-amber-600" />
            <span>Export</span>
          </button>

          {/* Refresh Live Sync */}
          <button
            onClick={() => {
              loadVoters();
              if (selectedAcId) {
                electoralHubService.getWards({ acId: selectedAcId }).then(res => {
                  if (res?.success && setWards) setWards(res.data || []);
                });
                electoralHubService.getBooths({ acId: selectedAcId, wardId: selectedWardId || undefined }).then(res => {
                  if (res?.success && setBooths) setBooths(res.data || []);
                });
              }
            }}
            className="p-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-slate-700 transition-colors cursor-pointer"
            title="Sync Live PostgreSQL Data"
          >
            <RefreshCw className={`w-4 h-4 ${loadingVoters ? 'animate-spin text-indigo-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 6-TIER INTERACTIVE CASCADING SELECTOR CONSOLE */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
              6-Tier Cascading Selectors (PostgreSQL Live)
            </h3>
          </div>
          {(selectedStateId || selectedDistrictId || selectedPcId || selectedAcId || selectedWardId || selectedBoothId) && (
            <button
              onClick={() => handleResetTo('india')}
              className="text-[11px] font-extrabold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reset to All India</span>
            </button>
          )}
        </div>

        {/* 6 Dependent Dropdown Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 text-xs font-semibold">
          {/* 1. STATE / UT */}
          <div className="space-y-1.5">
            <label className="text-slate-500 font-bold text-[11px] flex items-center justify-between">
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
              onChange={(e) => setSelectedStateId(e.target.value)}
              disabled={loadingStates}
              className={`w-full p-2.5 bg-slate-50 border rounded-xl text-slate-800 font-bold focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer transition-colors ${
                loadingStates ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-200'
              }`}
            >
              <option value="">
                {loadingStates ? 'Fetching States from PostgreSQL...' : states.length === 0 && fetchedStates ? 'No States in Database' : 'All India (Select State)'}
              </option>
              {states.map(st => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.state_code || st.stateCode})
                </option>
              ))}
            </select>
          </div>

          {/* 2. DISTRICT */}
          <div className="space-y-1.5">
            <label className="text-slate-500 font-bold text-[11px] flex items-center justify-between">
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
              onChange={(e) => setSelectedDistrictId(e.target.value)}
              disabled={!selectedStateId || loadingDistricts || isDistrictsEmpty}
              className={`w-full p-2.5 bg-slate-50 border rounded-xl text-slate-800 font-bold focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                loadingDistricts ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-200'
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
                <option key={d.id} value={d.id}>
                  {d.name} District
                </option>
              ))}
            </select>
          </div>

          {/* 3. PARLIAMENTARY CONSTITUENCY (PC) */}
          <div className="space-y-1.5">
            <label className="text-slate-500 font-bold text-[11px] flex items-center justify-between">
              <span className="flex items-center gap-1">
                <span>3. Lok Sabha (PC)</span>
                {isPcsEmpty && <span className="text-[10px] text-amber-600 font-semibold">(0 in DB)</span>}
              </span>
              {loadingPcs ? (
                <span className="flex items-center gap-1 text-[10px] text-indigo-600 font-semibold">
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  <span>Loading</span>
                </span>
              ) : selectedStateId ? (
                <span className="text-[10px] text-slate-400">{pcs.length} available</span>
              ) : null}
            </label>
            <select
              value={selectedPcId}
              onChange={(e) => setSelectedPcId(e.target.value)}
              disabled={!selectedStateId || loadingPcs || isPcsEmpty}
              className={`w-full p-2.5 bg-slate-50 border rounded-xl text-slate-800 font-bold focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                loadingPcs ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-200'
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
                <option key={p.id} value={p.id}>
                  #{p.pc_number || p.pcNumber} {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* 4. ASSEMBLY SEGMENT (AC) */}
          <div className="space-y-1.5">
            <label className="text-slate-500 font-bold text-[11px] flex items-center justify-between">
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
              onChange={(e) => setSelectedAcId(e.target.value)}
              disabled={(!selectedStateId && !selectedDistrictId && !selectedPcId) || loadingAcs || isAcsEmpty}
              className={`w-full p-2.5 bg-slate-50 border rounded-xl text-slate-800 font-bold focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                loadingAcs ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-200'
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
                <option key={a.id} value={a.id}>
                  #{a.ac_number || a.acNumber} {a.name}
                </option>
              ))}
            </select>
          </div>

          {/* 5. MUNICIPAL WARD / ZONE */}
          <div className="space-y-1.5">
            <label className="text-slate-500 font-bold text-[11px] flex items-center justify-between">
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
              onChange={(e) => setSelectedWardId(e.target.value)}
              disabled={!selectedAcId || loadingWards || isWardsEmpty}
              className={`w-full p-2.5 bg-slate-50 border rounded-xl text-slate-800 font-bold focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                loadingWards ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-200'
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
                <option key={w.id} value={w.id}>
                  W#{w.ward_number || w.wardNumber} {w.name}
                </option>
              ))}
            </select>
          </div>

          {/* 6. POLLING BOOTH STATION */}
          <div className="space-y-1.5">
            <label className="text-slate-500 font-bold text-[11px] flex items-center justify-between">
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
              onChange={(e) => setSelectedBoothId(e.target.value)}
              disabled={!selectedAcId || loadingBooths || isBoothsEmpty}
              className={`w-full p-2.5 bg-slate-50 border rounded-xl text-slate-800 font-bold focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                loadingBooths ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-200'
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
                <option key={b.id} value={b.id}>
                  B#{b.booth_number || b.boothNumber} - {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* PostgreSQL Scope Status Bar / Empty State Feedback */}
        {(isDistrictsEmpty || isPcsEmpty || isAcsEmpty || isWardsEmpty || isBoothsEmpty) && (
          <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-2xl flex items-center gap-2.5 text-xs text-amber-800">
            <Layers className="w-4 h-4 text-amber-600 shrink-0" />
            <div className="flex-1">
              <span className="font-bold">Authoritative PostgreSQL Status: </span>
              <span>
                {isDistrictsEmpty && 'No districts are recorded in PostgreSQL under the selected State. '}
                {isPcsEmpty && 'No Parliamentary Constituencies (PCs) recorded under this State. '}
                {isAcsEmpty && 'No Assembly Constituencies (ACs) recorded under this selection. '}
                {isWardsEmpty && 'No municipal wards recorded under this Assembly Segment. '}
                {isBoothsEmpty && 'No polling booths recorded under this selection. '}
                <strong className="text-amber-900 font-semibold">Strict 100% database fidelity is active — no fallback or synthetic mock options are generated.</strong>
              </span>
            </div>
          </div>
        )}

        {/* Dynamic Breadcrumb with 1-Click Drill-Up */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-600">
          <span className="text-slate-400 text-[11px] mr-1">Scope Trail:</span>
          
          <button
            onClick={() => handleResetTo('india')}
            className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
              !selectedStateId ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
            }`}
          >
            <Globe className="w-3 h-3" />
            <span>India</span>
          </button>

          {currentState && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <button
                onClick={() => handleResetTo('state')}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
                  selectedStateId && !selectedDistrictId && !selectedPcId ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                <MapPin className="w-3 h-3 text-indigo-500" />
                <span>{currentState.name}</span>
              </button>
            </>
          )}

          {currentDistrict && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <button
                onClick={() => handleResetTo('district')}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
                  selectedDistrictId && !selectedPcId && !selectedAcId ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                <Building className="w-3 h-3 text-slate-500" />
                <span>{currentDistrict.name}</span>
              </button>
            </>
          )}

          {currentPc && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <button
                onClick={() => handleResetTo('pc')}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
                  selectedPcId && !selectedAcId ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                <Landmark className="w-3 h-3 text-purple-600" />
                <span>PC #{currentPc.pc_number || currentPc.pcNumber}: {currentPc.name}</span>
              </button>
            </>
          )}

          {currentAc && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <button
                onClick={() => handleResetTo('ac')}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
                  selectedAcId && !selectedWardId && !selectedBoothId ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                <Building className="w-3 h-3 text-indigo-600" />
                <span>AC #{currentAc.ac_number || currentAc.acNumber}: {currentAc.name}</span>
              </button>
            </>
          )}

          {currentWard && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <button
                onClick={() => handleResetTo('ward')}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
                  selectedWardId && !selectedBoothId ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                <Layers className="w-3 h-3 text-amber-600" />
                <span>{currentWard.name}</span>
              </button>
            </>
          )}

          {currentBooth && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1 font-black">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                <span>Booth #{currentBooth.booth_number || currentBooth.boothNumber}</span>
              </span>
            </>
          )}
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* LIVE ELECTORATE METRICS & DISTRIBUTION (Active PostgreSQL Dataset) */}
      {/* --------------------------------------------------------------------- */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Electors in Scope</span>
          <p className="text-2xl font-black text-slate-900">{Number(voterMetrics.total || 0).toLocaleString()}</p>
          <span className="text-[11px] text-slate-500 font-semibold">PostgreSQL Verified</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Strong Supporters</span>
          <p className="text-2xl font-black text-emerald-600">{Number(voterMetrics.supporters || 0).toLocaleString()}</p>
          <span className="text-[11px] text-emerald-600 font-bold">
            {voterMetrics.total > 0 ? ((voterMetrics.supporters / voterMetrics.total) * 100).toFixed(1) : 0}% Base
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Undecided / Swing</span>
          <p className="text-2xl font-black text-amber-600">{Number(voterMetrics.undecided || 0).toLocaleString()}</p>
          <span className="text-[11px] text-amber-600 font-bold">Persuasion Targets</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Opposed / Lean Out</span>
          <p className="text-2xl font-black text-slate-600">{Number(voterMetrics.opposed || 0).toLocaleString()}</p>
          <span className="text-[11px] text-slate-500 font-semibold">Opposition Base</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">First-Time (18-25)</span>
          <p className="text-2xl font-black text-indigo-600">{Number(voterMetrics.firstTimeVoters || 0).toLocaleString()}</p>
          <span className="text-[11px] text-indigo-600 font-semibold">Youth Mobilization</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Gender Ratio (M / F)</span>
          <p className="text-lg font-black text-slate-900 mt-1">
            <span className="text-blue-600">{Number(voterMetrics.male || 0).toLocaleString()}</span>
            <span className="text-slate-400 mx-1">/</span>
            <span className="text-pink-600">{Number(voterMetrics.female || 0).toLocaleString()}</span>
          </p>
          <span className="text-[11px] text-slate-500 font-semibold">
            {voterMetrics.total > 0 ? ((voterMetrics.female / voterMetrics.total) * 100).toFixed(1) : 0}% Female
          </span>
        </div>
      </div>

      {/* Visual Support Breakdown Bar */}
      {voterMetrics.total > 0 && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex justify-between items-center text-xs font-bold">
            <span className="text-slate-700">Calculated Voter Stance Distribution:</span>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="flex items-center gap-1 text-emerald-700">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Supporters ({((voterMetrics.supporters / voterMetrics.total) * 100).toFixed(1)}%)
              </span>
              <span className="flex items-center gap-1 text-amber-700">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                Undecided ({((voterMetrics.undecided / voterMetrics.total) * 100).toFixed(1)}%)
              </span>
              <span className="flex items-center gap-1 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                Opposed ({((voterMetrics.opposed / voterMetrics.total) * 100).toFixed(1)}%)
              </span>
            </div>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
            <div
              style={{ width: `${(voterMetrics.supporters / voterMetrics.total) * 100}%` }}
              className="bg-emerald-500 h-full transition-all duration-500"
              title={`Supporters: ${voterMetrics.supporters}`}
            />
            <div
              style={{ width: `${(voterMetrics.undecided / voterMetrics.total) * 100}%` }}
              className="bg-amber-400 h-full transition-all duration-500"
              title={`Undecided: ${voterMetrics.undecided}`}
            />
            <div
              style={{ width: `${(voterMetrics.opposed / voterMetrics.total) * 100}%` }}
              className="bg-slate-400 h-full transition-all duration-500"
              title={`Opposed: ${voterMetrics.opposed}`}
            />
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* AUTHORITATIVE VOTER ROLL TABLE & CRUD */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Sticky Batch Action Bar (When Voters are selected) */}
        {selectedVoterIds.length > 0 && (
          <div className="p-3.5 bg-indigo-900 text-white flex flex-wrap justify-between items-center gap-3 text-xs animate-in fade-in duration-200">
            <div className="flex items-center gap-2 font-bold">
              <span className="px-2 py-0.5 bg-indigo-700 text-white rounded-lg text-[11px] font-black">
                {selectedVoterIds.length} Selected
              </span>
              <span>Batch Actions on PostgreSQL Electors</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowBulkStatusModal(true)}
                className="px-3 py-1.5 bg-indigo-700 hover:bg-indigo-600 text-white rounded-xl font-bold cursor-pointer transition-colors flex items-center gap-1.5"
              >
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Bulk Update Status</span>
              </button>

              <button
                onClick={() => setShowBulkDeleteModal(true)}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold cursor-pointer transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Bulk Delete</span>
              </button>

              <button
                onClick={() => setSelectedVoterIds([])}
                className="px-2.5 py-1.5 text-slate-300 hover:text-white cursor-pointer"
              >
                Deselect All
              </button>
            </div>
          </div>
        )}

        {/* Table Toolbar */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            {/* Search Box */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by EPIC, Name, Phone, or Locality..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVoterPagination(p => ({ ...p, page: 1 }));
                }}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {/* Support Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
            >
              <option value="ALL">All Support Statuses</option>
              <option value="SUPPORT">Supporters Only</option>
              <option value="UNDECIDED">Undecided Only</option>
              <option value="OPPOSED">Opposed Only</option>
            </select>

            {/* Gender Filter */}
            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value)}
              className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
            >
              <option value="ALL">All Genders</option>
              <option value="MALE">Male Electors</option>
              <option value="FEMALE">Female Electors</option>
            </select>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-center">
            {/* Page Size */}
            <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600">
              <span className="text-[11px] text-slate-400">Rows:</span>
              <select
                value={voterPagination.limit}
                onChange={(e) => {
                  setVoterPagination(p => ({ ...p, limit: Number(e.target.value), page: 1 }));
                }}
                className="bg-transparent font-black text-indigo-600 cursor-pointer focus:outline-hidden"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>

            <button
              onClick={() => {
                setVoterForm({
                  name: '',
                  epic_no: `UP/${Date.now().toString().slice(-2)}/${selectedAcId || 101}/${Date.now().toString().slice(-6)}`,
                  age: '35',
                  gender: 'Male',
                  relative_name: '',
                  relative_type: 'Father',
                  phone: '+91 ',
                  email: '',
                  address: '',
                  locality: '',
                  status_tag: 'Supporter',
                  support_likelihood: 'Strong Support',
                  caste_category: 'GEN',
                  is_pwd: false,
                  is_senior_citizen: false
                });
                setEditingVoter(null);
                setShowAddVoterModal(true);
              }}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register Elector</span>
            </button>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          {loadingVoters ? (
            <div className="py-20 text-center text-slate-500 text-xs">
              <RefreshCw className="w-7 h-7 animate-spin mx-auto text-indigo-600 mb-2.5" />
              <span className="font-bold text-slate-700">Querying live records from PostgreSQL database...</span>
              <p className="text-slate-400 text-[11px] mt-0.5">Filtering by active geographic hierarchy</p>
            </div>
          ) : voters.length === 0 ? (
            <div className="py-16 text-center px-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mx-auto mb-3">
                <Users className="w-6 h-6 text-indigo-600" />
              </div>
              <h4 className="text-sm font-black text-slate-800">No records found in PostgreSQL</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                No electors currently match the active geographic filter or search query. You can add the first voter record now to persist it into the database.
              </p>
              <button
                onClick={() => {
                  setVoterForm({
                    name: '',
                    epic_no: `UP/${Date.now().toString().slice(-2)}/${selectedAcId || 101}/${Date.now().toString().slice(-6)}`,
                    age: '30',
                    gender: 'Male',
                    relative_name: '',
                    relative_type: 'Father',
                    phone: '+91 ',
                    email: '',
                    address: '',
                    locality: '',
                    status_tag: 'Supporter',
                    support_likelihood: 'Strong Support',
                    caste_category: 'GEN',
                    is_pwd: false,
                    is_senior_citizen: false
                  });
                  setEditingVoter(null);
                  setShowAddVoterModal(true);
                }}
                className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Voter to This Scope</span>
              </button>
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <th className="py-3 px-3 w-10 text-center">
                    <button
                      onClick={handleSelectAllOnPage}
                      className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                      title="Select All on this page"
                    >
                      {voters.length > 0 && voters.every(v => selectedVoterIds.includes(v.id)) ? (
                        <CheckSquare className="w-4 h-4 text-indigo-600" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-3 w-10 text-center">#</th>
                  <th className="py-3 px-4">EPIC ID / Code</th>
                  <th className="py-3 px-4">Elector Name & Demographics</th>
                  <th className="py-3 px-4">Relative / Relation</th>
                  <th className="py-3 px-4">Constituency & Booth</th>
                  <th className="py-3 px-4">Address & Contact</th>
                  <th className="py-3 px-4">Support Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {voters.map((v, idx) => {
                  const epic = v.epic_no || v.epicNumber || v.epic_card_no;
                  const voterCode = v.voter_code || v.voterCode || `VTR-${v.id}`;
                  const relativeName = v.relative_name || v.relativeName || v.relative_husband_name || 'N/A';
                  const relationType = v.relation_type || v.relationType || 'Father';
                  const boothNumber = v.booth_number || v.boothNumber;
                  const assembly = v.assembly_name || v.assemblyName || currentAc?.name || 'Assembly Segment';
                  const supportStatus = v.status_tag || v.support_status || v.supportStatus || 'Undecided';
                  const isCopied = copiedEpic === epic;
                  const isSelected = selectedVoterIds.includes(v.id);

                  return (
                    <tr
                      key={v.id || idx}
                      className={`hover:bg-slate-50/80 transition-colors ${isSelected ? 'bg-indigo-50/60' : ''}`}
                    >
                      {/* Checkbox */}
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => handleToggleVoterSelection(v.id)}
                          className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-indigo-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      {/* Serial Number */}
                      <td className="py-3 px-3 text-center font-bold text-slate-400 text-[11px]">
                        {(voterPagination.page - 1) * voterPagination.limit + idx + 1}
                      </td>

                      {/* EPIC ID */}
                      <td className="py-3 px-4 font-mono">
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100 text-[11px]">
                            {epic || 'PENDING'}
                          </span>
                          {epic && (
                            <button
                              onClick={() => handleCopyEpic(epic)}
                              className="p-1 text-slate-400 hover:text-indigo-600 rounded transition-colors cursor-pointer"
                              title="Copy EPIC ID"
                            >
                              {isCopied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            </button>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{voterCode}</div>
                      </td>

                      {/* Elector Name */}
                      <td className="py-3 px-4">
                        <div className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                          <span>{v.name}</span>
                          {parseInt(v.age, 10) >= 18 && parseInt(v.age, 10) <= 25 && (
                            <span className="px-1.5 py-0.2 bg-blue-100 text-blue-800 text-[9px] font-black rounded">
                              Youth
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-semibold mt-0.5">
                          {v.age} Yrs • {v.gender}
                          {v.caste_category && ` • ${v.caste_category}`}
                          {(v.is_pwd || v.isPwd) && (
                            <span className="ml-1.5 px-1.5 py-0.5 bg-purple-100 text-purple-800 text-[9px] font-black rounded">
                              PwD
                            </span>
                          )}
                          {(v.is_senior_citizen || v.isSeniorCitizen || parseInt(v.age, 10) >= 80) && (
                            <span className="ml-1.5 px-1.5 py-0.5 bg-amber-100 text-amber-800 text-[9px] font-black rounded">
                              Senior 80+
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Relative */}
                      <td className="py-3 px-4 text-slate-700">
                        <div className="font-bold">{relativeName}</div>
                        <div className="text-[10px] text-slate-400">Relation: {relationType}</div>
                      </td>

                      {/* Geography & Booth */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{assembly}</div>
                        <div className="text-[11px] text-indigo-600 font-medium">
                          {boothNumber ? `Booth #${boothNumber}` : (v.booth_id || 'Assigned Booth')}
                        </div>
                      </td>

                      {/* Address & Phone */}
                      <td className="py-3 px-4">
                        <div className="text-slate-800 font-medium max-w-[180px] truncate" title={v.address || v.house_number}>
                          {v.address || v.house_number || 'Local Area'}
                        </div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone className="w-2.5 h-2.5 text-slate-400" />
                          <span>{v.phone || 'No phone'}</span>
                        </div>
                      </td>

                      {/* Support Status Tag */}
                      <td className="py-3 px-4">
                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase inline-block ${
                          supportStatus.toLowerCase().includes('support')
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : supportStatus.toLowerCase().includes('undecided')
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}>
                          {supportStatus}
                        </span>
                      </td>

                      {/* Actions: View | Edit | Delete */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setViewingVoter(v)}
                            className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title="View Full Profile"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenEditVoter(v)}
                            className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Voter"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeletingVoter(v)}
                            className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Voter"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Table Footer with Server-Side Pagination */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-600">
          <div className="font-medium">
            Showing <strong className="text-slate-900">
              {voters.length === 0 ? 0 : (voterPagination.page - 1) * voterPagination.limit + 1}
            </strong> to <strong className="text-slate-900">
              {Math.min(voterPagination.page * voterPagination.limit, voterPagination.totalRecords || voters.length)}
            </strong> of <strong className="text-slate-900">
              {voterPagination.totalRecords || voters.length}
            </strong> Registered Electors (100% PostgreSQL)
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setVoterPagination(p => ({ ...p, page: 1 }))}
              disabled={voterPagination.page <= 1}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
              title="First Page"
            >
              <ChevronsLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setVoterPagination(p => ({ ...p, page: Math.max(1, p.page - 1) }))}
              disabled={voterPagination.page <= 1}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
              title="Previous Page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-200 text-indigo-800 font-black rounded-lg text-xs">
              Page {voterPagination.page} of {voterPagination.totalPages || 1}
            </span>
            <button
              onClick={() => setVoterPagination(p => ({ ...p, page: Math.min(p.totalPages, p.page + 1) }))}
              disabled={voterPagination.page >= (voterPagination.totalPages || 1)}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
              title="Next Page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* MODAL: VIEW VOTER PROFILE DOSSIER */}
      {/* --------------------------------------------------------------------- */}
      {viewingVoter && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div>
                <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-black rounded uppercase">
                  Elector Dossier
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">{viewingVoter.name}</h3>
                <p className="text-xs font-mono text-indigo-600 font-bold">
                  EPIC: {viewingVoter.epic_no || viewingVoter.epicNumber || 'PENDING'}
                </p>
              </div>
              <button
                onClick={() => setViewingVoter(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Demographics</span>
                <p className="font-bold text-slate-800">{viewingVoter.age} Yrs • {viewingVoter.gender}</p>
                <p className="text-slate-500 font-semibold">{viewingVoter.caste_category || 'GEN'}</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Support Stance</span>
                <p className="font-bold text-emerald-700">
                  {viewingVoter.status_tag || viewingVoter.support_status || 'Undecided'}
                </p>
                <p className="text-slate-500 text-[11px]">{viewingVoter.support_likelihood || 'General'}</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Relative / Guardian</span>
                <p className="font-bold text-slate-800">{viewingVoter.relative_name || 'N/A'}</p>
                <p className="text-slate-500 text-[11px]">Relation: {viewingVoter.relation_type || 'Father'}</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Contact</span>
                <p className="font-bold text-slate-800">{viewingVoter.phone || 'No phone recorded'}</p>
                <p className="text-slate-500 text-[11px] truncate">{viewingVoter.email || 'No email'}</p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl space-y-1.5 text-xs">
              <span className="text-[10px] text-slate-400 uppercase font-bold">Assigned Hierarchy</span>
              <p className="text-slate-800 font-bold">
                {viewingVoter.state || currentState?.name || 'State'} → {viewingVoter.constituency_name || currentDistrict?.name || 'District'} → {viewingVoter.assembly_name || currentAc?.name || 'Assembly'} → {viewingVoter.booth_id || `Booth #${viewingVoter.booth_number || 101}`}
              </p>
              <p className="text-slate-500">
                <strong>Address:</strong> {viewingVoter.address || viewingVoter.locality || 'Civil Lines, Local Ward'}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  const target = viewingVoter;
                  setViewingVoter(null);
                  handleOpenEditVoter(target);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
              >
                Edit Elector Record
              </button>
              <button
                onClick={() => setViewingVoter(null)}
                className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* MODAL: BULK STATUS UPDATE */}
      {/* --------------------------------------------------------------------- */}
      {showBulkStatusModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">Bulk Support Status Update</h3>
                <p className="text-xs text-slate-500">Updating {selectedVoterIds.length} selected elector records</p>
              </div>
              <button onClick={() => setShowBulkStatusModal(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs font-semibold">
              <div>
                <label className="text-slate-700 block mb-1">New Support Status</label>
                <select
                  value={bulkStatusValue}
                  onChange={(e) => setBulkStatusValue(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white cursor-pointer"
                >
                  <option value="Supporter">Supporter</option>
                  <option value="Strong Supporter">Strong Supporter</option>
                  <option value="Undecided">Undecided / Swing</option>
                  <option value="Opposed">Opposed</option>
                </select>
              </div>

              <div>
                <label className="text-slate-700 block mb-1">Likelihood Tag</label>
                <select
                  value={bulkLikelihoodValue}
                  onChange={(e) => setBulkLikelihoodValue(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white cursor-pointer"
                >
                  <option value="Strong Support">Strong Support</option>
                  <option value="Leaning Supporter">Leaning Supporter</option>
                  <option value="Undecided">Undecided</option>
                  <option value="Hard Opposed">Hard Opposed</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => setShowBulkStatusModal(false)}
                className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteBulkStatus}
                disabled={bulkActionLoading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 flex items-center gap-1.5"
              >
                {bulkActionLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Apply to {selectedVoterIds.length} Records</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* MODAL: BULK DELETE CONFIRMATION */}
      {/* --------------------------------------------------------------------- */}
      {showBulkDeleteModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Confirm Bulk Deletion</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to permanently delete <strong className="text-rose-600">{selectedVoterIds.length}</strong> selected elector records from PostgreSQL? This change is permanent and will recalculate all electorate totals.
              </p>
            </div>
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                onClick={() => setShowBulkDeleteModal(false)}
                className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteBulkDelete}
                disabled={bulkActionLoading}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {bulkActionLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete {selectedVoterIds.length} Records</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* MODAL: UNIVERSAL ELECTORAL DATA IMPORTER (CSV / XLSX) */}
      {/* --------------------------------------------------------------------- */}
      {showImportModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] shadow-2xl flex flex-col overflow-hidden border border-slate-200 my-auto">
            <div className="p-4 bg-slate-900 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-black text-white">Universal Electoral Data Importer</h3>
                  <p className="text-[11px] text-slate-400">PostgreSQL ACID Ingestion • Schema Validation • Column Mapping • Dry-Run Audit</p>
                </div>
              </div>
              <button
                onClick={() => setShowImportModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <UniversalDataImporter
                defaultEntity={selectedBoothId ? 'voters' : selectedWardId ? 'booths' : selectedAcId ? 'wards' : 'voters'}
                onClose={() => setShowImportModal(false)}
                onImportComplete={handleImportComplete}
              />
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* MODAL: DOWNLOAD CANONICAL TEMPLATES (CSV / XLSX) */}
      {/* --------------------------------------------------------------------- */}
      {showTemplatesModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-sky-600" />
                <h3 className="text-base font-black text-slate-900">Download Official Templates</h3>
              </div>
              <button onClick={() => setShowTemplatesModal(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Download verified canonical templates with pre-configured headers, schema rules, and sample guide columns for bulk data upload into PostgreSQL.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-slate-700 block mb-1 text-xs font-bold">Select Electoral Entity</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'wards', label: 'Wards' },
                    { id: 'booths', label: 'Booths' },
                    { id: 'voters', label: 'Voters' }
                  ].map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedTemplateEntity(item.id)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        selectedTemplateEntity === item.id
                          ? 'bg-sky-50 border-sky-500 text-sky-800 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-[11px] text-slate-600 space-y-1">
                <div className="font-bold text-slate-800">
                  {selectedTemplateEntity === 'wards' && 'Ward Template: ward_number, ward_name, local_body_type, total_voters, assembly_name, state'}
                  {selectedTemplateEntity === 'booths' && 'Booth Template: booth_number, name, building_name, blo_name, blo_phone, is_sensitive, ward, assembly_name, state'}
                  {selectedTemplateEntity === 'voters' && 'Voter Template: epic_no, name, age, gender, relative_name, relation_type, phone, address, booth_number, ward, assembly_name, state'}
                </div>
                <div className="text-slate-500">Available in standard CSV or formatted multi-tab Excel (.XLSX) with data dictionaries.</div>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleDownloadTemplate(selectedTemplateEntity, 'csv')}
                className="flex-1 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CSV</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadTemplate(selectedTemplateEntity, 'xlsx')}
                className="flex-1 py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Download XLSX</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* MODAL: EXPORT AUTHORITATIVE POSTGRESQL RECORDS (CSV / XLSX) */}
      {/* --------------------------------------------------------------------- */}
      {showExportModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Download className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-black text-slate-900">Export Live PostgreSQL Records</h3>
              </div>
              <button onClick={() => setShowExportModal(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Export live, verified database records filtered by your currently active cascading electoral scope. Zero mock or fabricated data.
            </p>

            <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-2xl text-[11px] text-amber-950 space-y-1">
              <span className="font-bold uppercase tracking-wider text-[10px] text-amber-800">Active Export Scope Filter:</span>
              <div className="font-bold">
                {[currentState?.name, currentDistrict?.name, currentAc?.name, currentWard?.name, currentBooth ? `Booth #${currentBooth.booth_number || currentBooth.boothNumber}` : null].filter(Boolean).join(' → ') || 'Root Scope (All India)'}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-slate-700 block mb-1 text-xs font-bold">Select Entity to Export</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'wards', label: 'Wards' },
                    { id: 'booths', label: 'Booths' },
                    { id: 'voters', label: 'Voters' }
                  ].map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedExportEntity(item.id)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        selectedExportEntity === item.id
                          ? 'bg-amber-50 border-amber-500 text-amber-900 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-slate-700 block mb-1 text-xs font-bold">Select Export Format</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'csv', label: 'Comma-Separated Values (.CSV)' },
                    { id: 'xlsx', label: 'Microsoft Excel (.XLSX)' }
                  ].map(fmt => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setSelectedExportFormat(fmt.id)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        selectedExportFormat === fmt.id
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={exportingRecords}
                onClick={() => handleDownloadExport(selectedExportEntity, selectedExportFormat)}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs disabled:opacity-50"
              >
                {exportingRecords ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>Export from Database</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* MODAL: ADD / EDIT VOTER (ACID PostgreSQL Persistence) */}
      {/* --------------------------------------------------------------------- */}
      {showAddVoterModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] shadow-2xl flex flex-col overflow-hidden border border-slate-200">
            <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">
                  PostgreSQL Electors Registry
                </span>
                <h3 className="text-base font-black text-white">
                  {editingVoter ? `Edit Elector: ${editingVoter.name}` : 'Register New Elector in Database'}
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowAddVoterModal(false);
                  setEditingVoter(null);
                }}
                className="p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveVoter} className="p-6 overflow-y-auto space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-slate-700 block mb-1">Full Elector Name *</label>
                  <input
                    type="text"
                    required
                    value={voterForm.name}
                    onChange={(e) => setVoterForm({ ...voterForm, name: e.target.value })}
                    placeholder="e.g. Ramesh Chandra Mishra"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="text-slate-700 block mb-1">EPIC Number (Voter ID Card) *</label>
                  <input
                    type="text"
                    required
                    value={voterForm.epic_no}
                    onChange={(e) => setVoterForm({ ...voterForm, epic_no: e.target.value.toUpperCase() })}
                    placeholder="e.g. UP/35/101/001234"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="text-slate-700 block mb-1">Age (Years) *</label>
                  <input
                    type="number"
                    required
                    min="18"
                    max="120"
                    value={voterForm.age}
                    onChange={(e) => setVoterForm({ ...voterForm, age: e.target.value })}
                    placeholder="e.g. 35"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="text-slate-700 block mb-1">Gender *</label>
                  <select
                    value={voterForm.gender}
                    onChange={(e) => setVoterForm({ ...voterForm, gender: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white cursor-pointer"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Third Gender">Third Gender</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-700 block mb-1">Father / Husband / Guardian Name</label>
                  <input
                    type="text"
                    value={voterForm.relative_name}
                    onChange={(e) => setVoterForm({ ...voterForm, relative_name: e.target.value })}
                    placeholder="e.g. Late Shri S. C. Mishra"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-slate-700 block mb-1">Relation Type</label>
                  <select
                    value={voterForm.relative_type}
                    onChange={(e) => setVoterForm({ ...voterForm, relative_type: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white cursor-pointer"
                  >
                    <option value="Father">Father</option>
                    <option value="Husband">Husband</option>
                    <option value="Mother">Mother</option>
                    <option value="Other">Other Guardian</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-700 block mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={voterForm.phone}
                    onChange={(e) => setVoterForm({ ...voterForm, phone: e.target.value })}
                    placeholder="+91 98390 12345"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-slate-700 block mb-1">Support Likelihood / Stance</label>
                  <select
                    value={voterForm.support_likelihood}
                    onChange={(e) => setVoterForm({ ...voterForm, support_likelihood: e.target.value, status_tag: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white cursor-pointer"
                  >
                    <option value="Strong Support">Strong Support</option>
                    <option value="Leaning">Leaning Supporter</option>
                    <option value="Undecided">Undecided / Swing</option>
                    <option value="Opposed">Opposed</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-slate-700 block mb-1">Residential House & Street Address</label>
                  <input
                    type="text"
                    value={voterForm.address}
                    onChange={(e) => setVoterForm({ ...voterForm, address: e.target.value })}
                    placeholder="e.g. 14/B Civil Lines, Near State Bank"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={voterForm.is_pwd}
                    onChange={(e) => setVoterForm({ ...voterForm, is_pwd: e.target.checked })}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                  />
                  <span className="text-slate-700 font-bold">Persons with Disability (PwD) Priority</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={voterForm.is_senior_citizen}
                    onChange={(e) => setVoterForm({ ...voterForm, is_senior_citizen: e.target.checked })}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                  />
                  <span className="text-slate-700 font-bold">Senior Citizen (80+ Eligible)</span>
                </label>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Assigned Scope Hierarchy:</span>
                <p className="text-slate-800 font-bold">
                  {[currentState?.name, currentDistrict?.name, currentAc?.name, currentWard?.name, currentBooth ? `Booth #${currentBooth.booth_number || currentBooth.boothNumber}` : null].filter(Boolean).join(' → ') || 'Root Scope (All India)'}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddVoterModal(false);
                    setEditingVoter(null);
                  }}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer transition-all shadow-xs"
                >
                  {editingVoter ? 'Commit Changes to PostgreSQL' : 'Register in PostgreSQL'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* MODAL: DELETE VOTER CONFIRMATION */}
      {/* --------------------------------------------------------------------- */}
      {deletingVoter && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Confirm Elector Deletion</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to permanently delete elector <strong className="text-slate-800">{deletingVoter.name}</strong> (EPIC: <span className="font-mono text-indigo-600">{deletingVoter.epic_no || deletingVoter.epicNumber}</span>) from the PostgreSQL database? This action is immediate and ACID-compliant.
              </p>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setDeletingVoter(null)}
                className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteVoter}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Delete from PostgreSQL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* MODAL: ADD / EDIT POLLING BOOTH */}
      {/* --------------------------------------------------------------------- */}
      {showAddBoothModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900">
                {editingBooth ? `Edit Booth #${editingBooth.booth_number || editingBooth.boothNumber}` : 'Add Polling Booth Station'}
              </h3>
              <button onClick={() => setShowAddBoothModal(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBooth} className="space-y-3 text-xs font-semibold">
              <div>
                <label className="text-slate-700 block mb-1">Booth Number *</label>
                <input
                  type="number"
                  required
                  value={boothForm.booth_number}
                  onChange={(e) => setBoothForm({ ...boothForm, booth_number: e.target.value })}
                  placeholder="e.g. 101"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="text-slate-700 block mb-1">Polling Station Name *</label>
                <input
                  type="text"
                  required
                  value={boothForm.name}
                  onChange={(e) => setBoothForm({ ...boothForm, name: e.target.value })}
                  placeholder="e.g. Primary School Sigra Room 1"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

                <div>
                  <label className="text-slate-700 block mb-1">Building / Campus Name</label>
                  <input
                    type="text"
                    value={boothForm.building_name}
                    onChange={(e) => setBoothForm({ ...boothForm, building_name: e.target.value })}
                    placeholder="e.g. Government Inter College"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="text-slate-700 block mb-1">Municipal Ward (Optional)</label>
                  <select
                    value={boothForm.ward_id || ''}
                    onChange={(e) => setBoothForm({ ...boothForm, ward_id: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer"
                  >
                    <option value="">No Ward (Rural / Unassigned)</option>
                    {wards.map(w => (
                      <option key={w.id} value={w.id}>
                        Ward #{w.ward_number} - {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-700 block mb-1">BLO Officer Name</label>
                    <input
                      type="text"
                      value={boothForm.blo_name}
                      onChange={(e) => setBoothForm({ ...boothForm, blo_name: e.target.value })}
                      placeholder="e.g. Officer Name"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="text-slate-700 block mb-1">BLO Phone</label>
                    <input
                      type="text"
                      value={boothForm.blo_phone}
                      onChange={(e) => setBoothForm({ ...boothForm, blo_phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

              <div className="flex gap-4 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={boothForm.is_sensitive}
                    onChange={(e) => setBoothForm({ ...boothForm, is_sensitive: e.target.checked })}
                    className="rounded border-slate-300 text-rose-600 focus:ring-rose-500 w-4 h-4"
                  />
                  <span className="text-slate-700">Mark as Sensitive Booth</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={boothForm.is_model_booth}
                    onChange={(e) => setBoothForm({ ...boothForm, is_model_booth: e.target.checked })}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                  />
                  <span className="text-slate-700">Model Polling Booth</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddBoothModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold cursor-pointer"
                >
                  Save to PostgreSQL
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* MODAL: ADD WARD */}
      {/* --------------------------------------------------------------------- */}
      {showAddWardModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900">Add Municipal Ward</h3>
              <button onClick={() => setShowAddWardModal(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveWard} className="space-y-3 text-xs font-semibold">
              <div>
                <label className="text-slate-700 block mb-1">Ward Number *</label>
                <input
                  type="number"
                  required
                  value={wardForm.ward_number}
                  onChange={(e) => setWardForm({ ...wardForm, ward_number: e.target.value })}
                  placeholder="e.g. 1"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="text-slate-700 block mb-1">Ward Name *</label>
                <input
                  type="text"
                  required
                  value={wardForm.name}
                  onChange={(e) => setWardForm({ ...wardForm, name: e.target.value })}
                  placeholder="e.g. Ward 1 - Sigra Nagar"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="text-slate-700 block mb-1">Local Body Classification</label>
                <select
                  value={wardForm.local_body_type}
                  onChange={(e) => setWardForm({ ...wardForm, local_body_type: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer"
                >
                  <option value="Municipal Corporation">Municipal Corporation (Nagar Nigam)</option>
                  <option value="Municipality">Municipality (Nagar Parishad)</option>
                  <option value="Town Panchayat">Town Panchayat (Nagar Panchayat)</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddWardModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  Save to PostgreSQL
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ElectoralCascadingExplorer;
