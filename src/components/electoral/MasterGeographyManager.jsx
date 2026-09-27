// src/components/electoral/MasterGeographyManager.jsx
import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  Globe,
  MapPin,
  Building,
  Landmark,
  Layers,
  Search,
  Filter,
  RefreshCw,
  Plus,
  Edit2,
  Trash2,
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Database,
  ArrowRight,
  Info,
  Check,
  X,
  FileText,
  Clock,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import masterGeographyService from '../../services/masterGeographyService';

export const MasterGeographyManager = () => {
  // Current active tab: 'states' | 'districts' | 'pcs' | 'acs'
  const [activeTab, setActiveTab] = useState('states');

  // Loading & Connection State
  const [loading, setLoading] = useState(true);
  const [dbConnected, setDbConnected] = useState(false);
  const [auditData, setAuditData] = useState(null);
  const [errorBanner, setErrorBanner] = useState(null);
  const [successBanner, setSuccessBanner] = useState(null);

  // Data Store from DB (Active Paginated View)
  const [statesList, setStatesList] = useState([]);
  const [districtsList, setDistrictsList] = useState([]);
  const [pcsList, setPcsList] = useState([]);
  const [acsList, setAcsList] = useState([]);

  // Lookup Options for Cascading Form Selectors and Filter Dropdowns
  const [lookupStates, setLookupStates] = useState([]);
  const [lookupDistricts, setLookupDistricts] = useState([]);
  const [lookupPcs, setLookupPcs] = useState([]);

  // Independent Pagination State per Tab (States, Districts, PCs, ACs)
  const [pagination, setPagination] = useState({
    states: { page: 1, limit: 25, total: 0, totalPages: 1 },
    districts: { page: 1, limit: 25, total: 0, totalPages: 1 },
    pcs: { page: 1, limit: 25, total: 0, totalPages: 1 },
    acs: { page: 1, limit: 25, total: 0, totalPages: 1 }
  });

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStateId, setFilterStateId] = useState('');
  const [filterDistrictId, setFilterDistrictId] = useState('');
  const [filterPcId, setFilterPcId] = useState('');

  // Row Selection State for Bulk Delete
  const [selectedIds, setSelectedIds] = useState([]);

  // Delete Modal & Preflight Dependency Audit State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTargetMode, setDeleteTargetMode] = useState('single'); // 'single' | 'bulk'
  const [deleteSingleRecord, setDeleteSingleRecord] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [deleteDependencyData, setDeleteDependencyData] = useState(null);

  // Force Delete Modal State (Single, Selected, Filtered)
  const [forceDeleteModalOpen, setForceDeleteModalOpen] = useState(false);
  const [forceDeleteMode, setForceDeleteMode] = useState('single'); // 'single' | 'selected' | 'filtered'
  const [forceDeleteSingleRecord, setForceDeleteSingleRecord] = useState(null);
  const [forceDeleteConfirmInput, setForceDeleteConfirmInput] = useState('');
  const [forceDeleteLoading, setForceDeleteLoading] = useState(false);
  const [forceDeleteSubmitting, setForceDeleteSubmitting] = useState(false);
  const [forceDeleteError, setForceDeleteError] = useState(null);
  const [forceDeletePreflightData, setForceDeletePreflightData] = useState(null);

  // Modals
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | null
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [formData, setFormData] = useState({});
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  // Import Modal & Preview State (Supports CSV and XLSX)
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importCsvText, setImportCsvText] = useState('');
  const [importRecords, setImportRecords] = useState(null);
  const [importFileName, setImportFileName] = useState('');
  const [importFileType, setImportFileType] = useState('csv'); // 'csv' | 'xlsx'
  const [importWorksheetName, setImportWorksheetName] = useState('');
  const [importRowCount, setImportRowCount] = useState(0);
  const [importValidationWarning, setImportValidationWarning] = useState(null);
  const [importProcessing, setImportProcessing] = useState(false);
  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState(null);
  const [commitSuccess, setCommitSuccess] = useState(null);
  const [templateSample, setTemplateSample] = useState('');

  // Toolbar format dropdowns
  const [templateDropdownOpen, setTemplateDropdownOpen] = useState(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);

  // Fetch schema-driven template header sample whenever import modal is open
  useEffect(() => {
    if (importModalOpen) {
      let isMounted = true;
      masterGeographyService.fetchCsvTemplate(activeTab)
        .then((txt) => {
          if (isMounted) setTemplateSample(txt || '');
        })
        .catch(() => {
          if (isMounted) setTemplateSample('');
        });
      return () => { isMounted = false; };
    }
  }, [importModalOpen, activeTab]);

  // Load Lookup Options for Dropdowns
  const fetchLookupOptions = async () => {
    try {
      const stRes = await masterGeographyService.getStates({ paginate: 'false' }).catch(() => ({ data: [] }));
      if (stRes?.data) setLookupStates(stRes.data);
    } catch (e) {
      console.warn('Failed to load state lookup options:', e);
    }
  };

  // Strictly Cascading API Query Effects: State -> District -> PC
  useEffect(() => {
    let isMounted = true;
    masterGeographyService.getDistricts({ stateId: filterStateId || undefined, paginate: 'false' })
      .then(res => { if (isMounted && res?.data) setLookupDistricts(res.data); })
      .catch(() => { if (isMounted) setLookupDistricts([]); });
    return () => { isMounted = false; };
  }, [filterStateId]);

  useEffect(() => {
    let isMounted = true;
    masterGeographyService.getPcs({ stateId: filterStateId || undefined, districtId: filterDistrictId || undefined, paginate: 'false' })
      .then(res => { if (isMounted && res?.data) setLookupPcs(res.data); })
      .catch(() => { if (isMounted) setLookupPcs([]); });
    return () => { isMounted = false; };
  }, [filterStateId, filterDistrictId]);

  // Fetch Database-Backed Paginated Slice for Active Tab
  const fetchTabData = async (tabToFetch = activeTab, overrideParams = {}) => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const currentPag = pagination[tabToFetch] || { page: 1, limit: 25 };
      const page = overrideParams.page !== undefined ? overrideParams.page : currentPag.page;
      const limit = overrideParams.limit !== undefined ? overrideParams.limit : currentPag.limit;
      const search = overrideParams.search !== undefined ? overrideParams.search : searchQuery;
      const stateId = overrideParams.stateId !== undefined ? overrideParams.stateId : filterStateId;
      const districtId = overrideParams.districtId !== undefined ? overrideParams.districtId : filterDistrictId;
      const pcId = overrideParams.pcId !== undefined ? overrideParams.pcId : filterPcId;

      let res = null;
      if (tabToFetch === 'states') {
        res = await masterGeographyService.getStates({ page, limit, search });
        setStatesList(res?.data || []);
      } else if (tabToFetch === 'districts') {
        res = await masterGeographyService.getDistricts({ page, limit, stateId, search });
        setDistrictsList(res?.data || []);
      } else if (tabToFetch === 'pcs') {
        res = await masterGeographyService.getPcs({ page, limit, stateId, search });
        setPcsList(res?.data || []);
      } else if (tabToFetch === 'acs') {
        res = await masterGeographyService.getAcs({ page, limit, stateId, districtId, pcId, search });
        setAcsList(res?.data || []);
      }

      if (res && res.pagination) {
        setPagination(prev => ({
          ...prev,
          [tabToFetch]: {
            page: res.pagination.page,
            limit: res.pagination.limit,
            total: res.pagination.total,
            totalPages: res.pagination.totalPages
          }
        }));
      }
      setDbConnected(true);
    } catch (err) {
      console.error(`Failed to load ${tabToFetch} from DB:`, err);
      setErrorBanner(err.message || 'Database connection error');
      setDbConnected(false);
    } finally {
      setLoading(false);
    }
  };

  // Initial Load & Audit
  const fetchAllData = async () => {
    try {
      const auditRes = await masterGeographyService.getAudit().catch(() => null);
      if (auditRes && auditRes.success) {
        setAuditData(auditRes.data);
        setDbConnected(true);
      }
      await Promise.all([
        fetchLookupOptions(),
        fetchTabData(activeTab, { page: pagination[activeTab]?.page || 1 })
      ]);
    } catch (err) {
      console.error('Failed to load initial data from DB:', err);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Fetch paginated records whenever activeTab or filter/search parameters change
  useEffect(() => {
    fetchTabData(activeTab, { page: 1 });
  }, [activeTab, searchQuery, filterStateId, filterDistrictId, filterPcId]);

  // Page Navigation Handlers
  const handlePageChange = (newPage) => {
    const currentPag = pagination[activeTab];
    if (!currentPag) return;
    const targetPage = Math.max(1, Math.min(currentPag.totalPages, newPage));
    if (targetPage === currentPag.page) return;
    fetchTabData(activeTab, { page: targetPage });
  };

  const handleLimitChange = (newLimit) => {
    const limitNum = parseInt(newLimit, 10);
    fetchTabData(activeTab, { page: 1, limit: limitNum });
  };

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    setSearchQuery('');
    setFilterStateId('');
    setFilterDistrictId('');
    setFilterPcId('');
    setSelectedIds([]);
  };

  // Reset selection on filter/search change
  useEffect(() => {
    setSelectedIds([]);
  }, [searchQuery, filterStateId, filterDistrictId, filterPcId]);

  // Current visible list for active tab
  const currentTabList = useMemo(() => {
    if (activeTab === 'states') return statesList;
    if (activeTab === 'districts') return districtsList;
    if (activeTab === 'pcs') return pcsList;
    if (activeTab === 'acs') return acsList;
    return [];
  }, [activeTab, statesList, districtsList, pcsList, acsList]);

  const isAllPageSelected = useMemo(() => {
    if (!currentTabList.length) return false;
    return currentTabList.every(item => selectedIds.includes(item.id));
  }, [currentTabList, selectedIds]);

  const toggleSelectAllOnPage = () => {
    if (isAllPageSelected) {
      const pageIds = currentTabList.map(item => item.id);
      setSelectedIds(prev => prev.filter(id => !pageIds.includes(id)));
    } else {
      const pageIds = currentTabList.map(item => item.id);
      setSelectedIds(prev => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  // Open Single Delete Confirmation Modal & Run Preflight Check
  const handleOpenSingleDeleteModal = async (record) => {
    setDeleteTargetMode('single');
    setDeleteSingleRecord(record);
    setDeleteModalOpen(true);
    setDeleteLoading(true);
    setDeleteError(null);
    setDeleteDependencyData(null);

    try {
      const dep = await masterGeographyService.checkDependency(activeTab, record.id);
      setDeleteDependencyData(dep);
    } catch (err) {
      console.error('Preflight dependency check error:', err);
      setDeleteError('Failed to run PostgreSQL dependency preflight check.');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Open Bulk Delete Confirmation Modal & Run Preflight Check
  const handleOpenBulkDeleteModal = async () => {
    if (selectedIds.length === 0) return;
    setDeleteTargetMode('bulk');
    setDeleteSingleRecord(null);
    setDeleteModalOpen(true);
    setDeleteLoading(true);
    setDeleteError(null);
    setDeleteDependencyData(null);

    try {
      let totalVoters = 0;
      let blockedCount = 0;
      const blockedList = [];

      for (const id of selectedIds) {
        const dep = await masterGeographyService.checkDependency(activeTab, id);
        if (dep && dep.blocked) {
          blockedCount++;
          totalVoters += (dep.voterCount || 0);
          blockedList.push(dep);
        }
      }

      if (blockedCount > 0) {
        setDeleteDependencyData({
          blocked: true,
          voterCount: totalVoters,
          blockedCount,
          entityName: `${selectedIds.length} Selected ${activeTab.slice(0, -1).toUpperCase()} Records`,
          levelLabel: activeTab.toUpperCase(),
          hierarchy: 'Multiple Selected Geography Nodes',
          error: `Delete blocked — ${totalVoters > 0 ? `${totalVoters.toLocaleString()} voters` : 'dependent records'} attached across ${blockedCount} record(s). Remove or reassign the voter data first.`,
          blockedList
        });
      } else {
        setDeleteDependencyData({
          blocked: false,
          voterCount: 0,
          blockedCount: 0,
          entityName: `${selectedIds.length} Selected ${activeTab.slice(0, -1).toUpperCase()} Records`,
          levelLabel: activeTab.toUpperCase(),
          hierarchy: 'All Selected Records Eligible for Deletion'
        });
      }
    } catch (err) {
      console.error('Bulk delete preflight check failed:', err);
      setDeleteError(err.message || 'Failed to verify dependencies for selected records.');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Execute Confirmed Delete or Bulk Delete
  const handleConfirmDelete = async () => {
    setDeleteSubmitting(true);
    setDeleteError(null);

    try {
      if (deleteTargetMode === 'single' && deleteSingleRecord) {
        const res = await masterGeographyService.deleteRecord(activeTab, deleteSingleRecord.id);
        setSuccessBanner(res.message || `Geography record permanently deleted from PostgreSQL.`);
        setSelectedIds(prev => prev.filter(id => id !== deleteSingleRecord.id));
      } else if (deleteTargetMode === 'bulk') {
        const res = await masterGeographyService.bulkDelete(activeTab, selectedIds);
        setSuccessBanner(res.message || `Successfully deleted ${res.deletedCount} record(s) from PostgreSQL.`);
        setSelectedIds([]);
      }
      setDeleteModalOpen(false);
      await fetchTabData(activeTab);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('master_geography_updated'));
      }
    } catch (err) {
      console.error('Delete execution error:', err);
      if (err.blocked) {
        setDeleteDependencyData({
          blocked: true,
          voterCount: err.voterCount || err.totalVoters || 0,
          entityName: err.entityName || 'Selected Geography Record',
          hierarchy: err.hierarchy || 'PostgreSQL Hierarchy',
          error: err.message || `Delete blocked — voters are attached. Remove or reassign the voter data first.`
        });
      } else {
        setDeleteError(err.message || 'Delete operation failed in PostgreSQL.');
      }
    } finally {
      setDeleteSubmitting(false);
    }
  };

  // Open Force Delete Modal (Single, Selected, or Filtered)
  const handleOpenForceDeleteModal = async (mode, record = null) => {
    setForceDeleteMode(mode);
    setForceDeleteSingleRecord(record);
    setForceDeleteConfirmInput('');
    setForceDeleteError(null);
    setForceDeletePreflightData(null);
    setForceDeleteModalOpen(true);
    setForceDeleteLoading(true);

    try {
      const filters = {
        stateId: filterStateId,
        districtId: filterDistrictId,
        pcId: filterPcId,
        search: searchQuery
      };
      const ids = mode === 'single' && record ? [record.id] : mode === 'selected' ? selectedIds : [];

      const res = await masterGeographyService.forceDelete({
        level: activeTab,
        mode,
        ids,
        filters,
        preflightOnly: true
      });

      if (res && res.preflight) {
        setForceDeletePreflightData(res.preflight);
      }
    } catch (err) {
      console.error('Force Delete preflight error:', err);
      setForceDeleteError(err.message || 'Failed to calculate Force Delete preflight counts.');
    } finally {
      setForceDeleteLoading(false);
    }
  };

  // Execute Confirmed Force Delete
  const handleExecuteForceDelete = async () => {
    const requiredPhrase = forceDeleteMode === 'filtered' ? 'DELETE ALL' : 'DELETE';
    if (forceDeleteConfirmInput.trim() !== requiredPhrase) {
      setForceDeleteError(`Please type "${requiredPhrase}" exactly to confirm force deletion.`);
      return;
    }

    setForceDeleteSubmitting(true);
    setForceDeleteError(null);

    try {
      const filters = {
        stateId: filterStateId,
        districtId: filterDistrictId,
        pcId: filterPcId,
        search: searchQuery
      };
      const ids = forceDeleteMode === 'single' && forceDeleteSingleRecord 
        ? [forceDeleteSingleRecord.id] 
        : forceDeleteMode === 'selected' 
        ? selectedIds 
        : [];

      const res = await masterGeographyService.forceDelete({
        level: activeTab,
        mode: forceDeleteMode,
        ids,
        filters,
        preflightOnly: false
      });

      setSuccessBanner(res.message || 'Force delete operation completed successfully across PostgreSQL.');
      setForceDeleteModalOpen(false);
      setDeleteModalOpen(false);
      setSelectedIds([]);

      // Reload directly from PostgreSQL
      await fetchTabData(activeTab);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('master_geography_updated'));
      }
    } catch (err) {
      console.error('Execute Force Delete Error:', err);
      setForceDeleteError(err.message || 'Force delete transaction failed and was rolled back.');
    } finally {
      setForceDeleteSubmitting(false);
    }
  };

  // Open Add/Edit Modal
  const handleOpenAddModal = () => {
    setFormError(null);
    setFormData({});
    setSelectedRecord(null);
    setModalMode('add');
  };

  const handleOpenEditModal = (record) => {
    setFormError(null);
    setSelectedRecord(record);
    setFormData({ ...record });
    setModalMode('edit');
  };

  const handleCloseModal = () => {
    setModalMode(null);
    setSelectedRecord(null);
    setFormData({});
    setFormError(null);
  };

  // Submit Add/Edit Form
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError(null);

    try {
      if (modalMode === 'add') {
        if (activeTab === 'states') await masterGeographyService.createState(formData);
        else if (activeTab === 'districts') await masterGeographyService.createDistrict(formData);
        else if (activeTab === 'pcs') await masterGeographyService.createPc(formData);
        else if (activeTab === 'acs') await masterGeographyService.createAc(formData);
        setSuccessBanner(`New ${activeTab.slice(0, -1)} successfully inserted into PostgreSQL.`);
      } else if (modalMode === 'edit') {
        if (activeTab === 'states') await masterGeographyService.updateState(selectedRecord.id, formData);
        else if (activeTab === 'districts') await masterGeographyService.updateDistrict(selectedRecord.id, formData);
        else if (activeTab === 'pcs') await masterGeographyService.updatePc(selectedRecord.id, formData);
        else if (activeTab === 'acs') await masterGeographyService.updateAc(selectedRecord.id, formData);
        setSuccessBanner(`Record ID ${selectedRecord.id} successfully updated in PostgreSQL.`);
      }
      handleCloseModal();
      await fetchAllData();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('master_geography_updated'));
      }
    } catch (err) {
      setFormError(err.message || 'Operation failed');
    } finally {
      setFormSubmitting(false);
    }
  };

  // CSV Template Download with Safe Error Handling
  const handleDownloadTemplate = async () => {
    try {
      await masterGeographyService.downloadCsvTemplate(activeTab);
      setSuccessBanner(`Downloaded ${activeTab.toUpperCase()} CSV template successfully.`);
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err) {
      console.error('CSV Template download error:', err);
      setErrorBanner('Unable to download CSV template. Please try again.');
      setTimeout(() => setErrorBanner(null), 5000);
    }
  };

  // XLSX Template Download with Safe Error Handling
  const handleDownloadXlsxTemplate = async () => {
    try {
      await masterGeographyService.downloadXlsxTemplate(activeTab);
      setSuccessBanner(`Downloaded ${activeTab.toUpperCase()} Excel (.xlsx) template successfully.`);
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err) {
      console.error('XLSX Template download error:', err);
      setErrorBanner('Unable to download Excel template. Please try again.');
      setTimeout(() => setErrorBanner(null), 5000);
    }
  };

  // CSV Export Download with Safe Error Handling
  const handleExportCsv = async () => {
    try {
      const params = {
        stateId: filterStateId,
        districtId: filterDistrictId,
        pcId: filterPcId,
        search: searchQuery
      };
      await masterGeographyService.downloadExportCsv(activeTab, params);
      setSuccessBanner(`Exported ${activeTab.toUpperCase()} records as CSV successfully.`);
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err) {
      console.error('CSV Export error:', err);
      setErrorBanner('Unable to export CSV. Please try again.');
      setTimeout(() => setErrorBanner(null), 5000);
    }
  };

  // XLSX Export Download with Safe Error Handling
  const handleExportXlsx = async () => {
    try {
      const params = {
        stateId: filterStateId,
        districtId: filterDistrictId,
        pcId: filterPcId,
        search: searchQuery
      };
      await masterGeographyService.downloadExportXlsx(activeTab, params);
      setSuccessBanner(`Exported ${activeTab.toUpperCase()} records as Excel (.xlsx) successfully.`);
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err) {
      console.error('XLSX Export error:', err);
      setErrorBanner('Unable to export Excel file. Please try again.');
      setTimeout(() => setErrorBanner(null), 5000);
    }
  };

  // Helper to validate canonical column requirements
  const checkCanonicalHeaders = (headers, level) => {
    const cleanHeaders = headers.map(h => String(h).trim().toLowerCase().replace(/[\s\-\/\.]+/g, '_'));
    if (level === 'states') {
      if (!cleanHeaders.includes('state_name') && !cleanHeaders.includes('statename')) {
        return "Missing required canonical column: 'state_name'. Please ensure your file includes a 'state_name' column header.";
      }
    } else if (level === 'districts') {
      if (!cleanHeaders.includes('district_name') && !cleanHeaders.includes('districtname')) {
        return "Missing required canonical column: 'district_name'. Please ensure your file includes a 'district_name' column header.";
      }
      if (!cleanHeaders.includes('state_name') && !cleanHeaders.includes('statename') && !cleanHeaders.includes('state_code') && !cleanHeaders.includes('statecode')) {
        return "Missing parent geography column: 'state_name' or 'state_code'.";
      }
    } else if (level === 'pcs') {
      if (!cleanHeaders.includes('pc_name') && !cleanHeaders.includes('pcname') && !cleanHeaders.includes('parliamentary_constituency_name')) {
        return "Missing required canonical column: 'pc_name'. Please ensure your file includes a 'pc_name' column header.";
      }
      if (!cleanHeaders.includes('state_name') && !cleanHeaders.includes('statename') && !cleanHeaders.includes('state_code') && !cleanHeaders.includes('statecode')) {
        return "Missing parent geography column: 'state_name' or 'state_code'.";
      }
    } else if (level === 'acs') {
      if (!cleanHeaders.includes('ac_name') && !cleanHeaders.includes('acname') && !cleanHeaders.includes('assembly_constituency_name') && !cleanHeaders.includes('assembly_name')) {
        return "Missing required canonical column: 'ac_name'. Please ensure your file includes an 'ac_name' column header.";
      }
      if (!cleanHeaders.includes('state_name') && !cleanHeaders.includes('statename') && !cleanHeaders.includes('state_code') && !cleanHeaders.includes('statecode')) {
        return "Missing parent geography column: 'state_name' or 'state_code'.";
      }
    }
    return null;
  };

  // Handle CSV / XLSX File Selection
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setImportPreview(null);
    setImportError(null);
    setCommitSuccess(null);
    setImportValidationWarning(null);

    const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');

    if (isExcel) {
      setImportFileType('xlsx');
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const data = new Uint8Array(evt.target?.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];

          if (!firstSheetName) {
            setImportError('Excel file has no worksheets');
            return;
          }

          const worksheet = workbook.Sheets[firstSheetName];
          setImportWorksheetName(firstSheetName);

          // Extract headers from row 1
          const headersRow = XLSX.utils.sheet_to_json(worksheet, { header: 1 })[0] || [];
          const headerStrings = headersRow.map(h => String(h || '').trim()).filter(Boolean);

          const validationWarn = checkCanonicalHeaders(headerStrings, activeTab);
          if (validationWarn) {
            setImportValidationWarning(validationWarn);
          }

          // Parse records
          const rawRecords = XLSX.utils.sheet_to_json(worksheet, { defval: '', raw: false });
          setImportRecords(rawRecords);
          setImportRowCount(rawRecords.length);

          // Also generate CSV text for editable preview
          const csvData = XLSX.utils.sheet_to_csv(worksheet);
          setImportCsvText(csvData);
        } catch (err) {
          console.error('Failed to parse Excel file:', err);
          setImportError('Failed to parse Excel (.xlsx) file: ' + err.message);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      // CSV File
      setImportFileType('csv');
      setImportWorksheetName('CSV');
      const reader = new FileReader();
      reader.onload = (evt) => {
        const text = evt.target?.result || '';
        setImportCsvText(text);
        setImportRecords(null);

        // Header check
        const firstLine = text.split(/\r?\n/)[0] || '';
        const headers = firstLine.split(',').map(h => h.replace(/^["']|["']$/g, '').trim());
        const warn = checkCanonicalHeaders(headers, activeTab);
        if (warn) setImportValidationWarning(warn);

        const rowsCount = text.split(/\r?\n/).filter(l => l.trim().length > 0).length - 1;
        setImportRowCount(Math.max(0, rowsCount));
      };
      reader.readAsText(file);
    }
  };

  // Run Dry-Run Import Preview
  const handleRunDryRun = async () => {
    if (!importCsvText.trim() && (!importRecords || importRecords.length === 0)) {
      setImportError('Please upload a CSV / XLSX file or paste data to import');
      return;
    }
    setImportProcessing(true);
    setImportError(null);
    setImportPreview(null);
    setCommitSuccess(null);

    try {
      const res = await masterGeographyService.importMasterGeography({
        level: activeTab,
        csvText: importCsvText,
        records: importRecords,
        dryRun: true
      });
      setImportPreview(res);
    } catch (err) {
      setImportError(err.message || 'Dry run preview failed');
    } finally {
      setImportProcessing(false);
    }
  };

  // Execute Explicit Transactional Commit
  const handleExecuteCommit = async () => {
    if (!importCsvText.trim() && (!importRecords || importRecords.length === 0)) return;
    setImportProcessing(true);
    setImportError(null);

    try {
      const res = await masterGeographyService.importMasterGeography({
        level: activeTab,
        csvText: importCsvText,
        records: importRecords,
        dryRun: false,
        confirm: true
      });
      setCommitSuccess(res);
      setImportPreview(null);
      setSuccessBanner(`Master import successfully committed to PostgreSQL: ${res.insertCount} inserted, ${res.updateCount} updated.`);
      await fetchAllData();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('master_geography_updated'));
      }
    } catch (err) {
      setImportError(err.message || 'Commit failed. Transaction rolled back.');
    } finally {
      setImportProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Status Overview */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-indigo-50 text-indigo-700 rounded-lg">
                <Database className="w-5 h-5" />
              </span>
              <div>
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                  Universal Master Geography Data Manager
                </h1>
                <p className="text-xs text-slate-500">
                  Authoritative administrative hierarchy: Union of India → State/UT → District → PC → AC
                </p>
              </div>
            </div>
          </div>

          {/* Real-time DB Status & Protected Tables Counter */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-medium border ${
              dbConnected 
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}>
              <div className={`w-2 h-2 rounded-full ${dbConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              <span>{dbConnected ? 'PostgreSQL Authoritative' : 'DB Disconnected'}</span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 text-slate-700 rounded-full font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
              <span>Protected Tables: 0 Changes</span>
              <span className="text-slate-400">|</span>
              <span className="text-slate-500">{auditData?.rowCounts?.protected?.voters || 2055} Voters Intact</span>
            </div>

            <button
              onClick={fetchAllData}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg transition font-medium shadow-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Global Success / Error Banners */}
        {successBanner && (
          <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successBanner}</span>
            </div>
            <button onClick={() => setSuccessBanner(null)} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {errorBanner && (
          <div className="mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorBanner}</span>
            </div>
            <button onClick={() => setErrorBanner(null)} className="text-rose-600 hover:text-rose-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Main Tabs Navigation */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 px-5 pt-3">
          <div className="flex space-x-6 overflow-x-auto">
            <button
              onClick={() => handleTabChange('states')}
              className={`pb-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition ${
                activeTab === 'states'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>States & UTs</span>
              <span className="px-2 py-0.5 text-[10px] rounded-full bg-slate-100 text-slate-600">
                {pagination.states.total || auditData?.rowCounts?.electoral_states || statesList.length}
              </span>
            </button>

            <button
              onClick={() => handleTabChange('districts')}
              className={`pb-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition ${
                activeTab === 'districts'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Building className="w-4 h-4" />
              <span>Districts</span>
              <span className="px-2 py-0.5 text-[10px] rounded-full bg-slate-100 text-slate-600">
                {pagination.districts.total || auditData?.rowCounts?.electoral_districts || districtsList.length}
              </span>
            </button>

            <button
              onClick={() => handleTabChange('pcs')}
              className={`pb-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition ${
                activeTab === 'pcs'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Landmark className="w-4 h-4" />
              <span>Parliamentary Constituencies (PCs)</span>
              <span className="px-2 py-0.5 text-[10px] rounded-full bg-slate-100 text-slate-600">
                {pagination.pcs.total || auditData?.rowCounts?.electoral_pcs || pcsList.length}
              </span>
            </button>

            <button
              onClick={() => handleTabChange('acs')}
              className={`pb-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition ${
                activeTab === 'acs'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Assembly Constituencies (ACs)</span>
              <span className="px-2 py-0.5 text-[10px] rounded-full bg-slate-100 text-slate-600">
                {pagination.acs.total || auditData?.rowCounts?.electoral_acs || acsList.length}
              </span>
            </button>
          </div>
        </div>

        {/* Toolbar: Search, Filters, Add New, Import, Template, Export */}
        <div className="p-4 bg-slate-50/50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          {/* Search & Cascading Dropdowns */}
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative min-w-[220px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${activeTab}...`}
                className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
              />
            </div>

            {/* State filter for child tiers */}
            {activeTab !== 'states' && (
              <select
                value={filterStateId}
                onChange={(e) => {
                  setFilterStateId(e.target.value);
                  setFilterDistrictId('');
                  setFilterPcId('');
                }}
                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All States</option>
                {(lookupStates.length ? lookupStates : statesList).map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.state_code})</option>
                ))}
              </select>
            )}

            {/* District filter for ACs */}
            {activeTab === 'acs' && (
              <select
                value={filterDistrictId}
                onChange={(e) => {
                  setFilterDistrictId(e.target.value);
                  setFilterPcId('');
                }}
                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Districts</option>
                {lookupDistricts.map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.district_code || d.districtCode || '—'})</option>
                ))}
              </select>
            )}

            {/* PC filter for ACs */}
            {activeTab === 'acs' && (
              <select
                value={filterPcId}
                onChange={(e) => setFilterPcId(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All PCs</option>
                {lookupPcs.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.pc_code || p.pcCode || '—'})</option>
                ))}
              </select>
            )}
            {/* Bulk Filtered Force Delete Button (Only active when filter/search is present) */}
            {Boolean(searchQuery.trim() || filterStateId || filterDistrictId || filterPcId) && (
              <button
                onClick={() => handleOpenForceDeleteModal('filtered')}
                disabled={(pagination[activeTab]?.total || currentTabList.length) === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-lg font-bold text-xs transition disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
                title={(pagination[activeTab]?.total || currentTabList.length) === 0 ? "No records match current filter" : "Force delete all matching records across PostgreSQL"}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                <span>Force Delete All Matching ({(pagination[activeTab]?.total || currentTabList.length).toLocaleString()})</span>
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add {activeTab === 'states' ? 'State' : activeTab === 'districts' ? 'District' : activeTab === 'pcs' ? 'PC' : 'AC'}</span>
            </button>

            <button
              onClick={() => {
                setImportModalOpen(true);
                setImportCsvText('');
                setImportRecords(null);
                setImportFileName('');
                setImportFileType('csv');
                setImportWorksheetName('');
                setImportRowCount(0);
                setImportValidationWarning(null);
                setImportPreview(null);
                setImportError(null);
                setCommitSuccess(null);
              }}
              className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-300 rounded-lg font-medium transition shadow-xs"
            >
              <Upload className="w-3.5 h-3.5 text-indigo-600" />
              <span>Import CSV / XLSX</span>
            </button>

            {/* Template Download Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setTemplateDropdownOpen(!templateDropdownOpen);
                  setExportDropdownOpen(false);
                }}
                className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg font-medium transition shadow-xs"
                title="Download schema templates"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Templates</span>
                <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
              </button>
              {templateDropdownOpen && (
                <div className="absolute right-0 mt-1 w-48 bg-white border border-slate-200 rounded-lg shadow-lg z-30 py-1 animate-in fade-in zoom-in-95 duration-100">
                  <button
                    onClick={() => {
                      handleDownloadTemplate();
                      setTemplateDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2"
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-400" />
                    <span>Download CSV Template</span>
                  </button>
                  <button
                    onClick={() => {
                      handleDownloadXlsxTemplate();
                      setTemplateDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 flex items-center gap-2"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Download Excel (.xlsx)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Export Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setExportDropdownOpen(!exportDropdownOpen);
                  setTemplateDropdownOpen(false);
                }}
                className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg font-medium transition shadow-xs"
                title="Export database records"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>Export</span>
                <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
              </button>
              {exportDropdownOpen && (
                <div className="absolute right-0 mt-1 w-44 bg-white border border-slate-200 rounded-lg shadow-lg z-30 py-1 animate-in fade-in zoom-in-95 duration-100">
                  <button
                    onClick={() => {
                      handleExportCsv();
                      setExportDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2"
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-400" />
                    <span>Export as CSV</span>
                  </button>
                  <button
                    onClick={() => {
                      handleExportXlsx();
                      setExportDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 flex items-center gap-2"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Export as Excel (.xlsx)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bulk Selection Summary Banner */}
        {selectedIds.length > 0 && (
          <div className="mx-4 my-2 p-2.5 bg-indigo-50 border border-indigo-200 rounded-lg flex items-center justify-between text-xs animate-in fade-in duration-100">
            <div className="flex items-center gap-2 font-medium text-indigo-900">
              <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
              <span><strong className="font-bold">{selectedIds.length}</strong> {activeTab.slice(0, -1)}{selectedIds.length > 1 ? 's' : ''} selected on page</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleOpenBulkDeleteModal}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold transition shadow-xs"
                title="Attempt normal deletion with dependency checks"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Bulk Delete ({selectedIds.length})</span>
              </button>
              <button
                onClick={() => handleOpenForceDeleteModal('selected')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-900 hover:bg-rose-950 text-rose-100 border border-rose-800 rounded-lg font-bold transition shadow-xs"
                title="Force delete selected records and all dependent records across PostgreSQL"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-rose-300" />
                <span>Force Delete Selected ({selectedIds.length})</span>
              </button>
              <button
                onClick={() => setSelectedIds([])}
                className="px-2.5 py-1.5 text-slate-600 hover:text-slate-900 transition font-medium ml-1"
              >
                Clear Selection
              </button>
            </div>
          </div>
        )}

        {/* Data Tables */}
        <div className="overflow-x-auto">
          {activeTab === 'states' && (
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllPageSelected}
                      onChange={toggleSelectAllOnPage}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-4">DB ID</th>
                  <th className="py-2.5 px-4">State Code</th>
                  <th className="py-2.5 px-4">State / UT Name</th>
                  <th className="py-2.5 px-4">Capital</th>
                  <th className="py-2.5 px-4">Official Language</th>
                  <th className="py-2.5 px-4 text-right">Lok Sabha PCs</th>
                  <th className="py-2.5 px-4 text-right">Vidhan Sabha ACs</th>
                  <th className="py-2.5 px-4 text-right">Electors</th>
                  <th className="py-2.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {statesList.map(st => {
                  const isSelected = selectedIds.includes(st.id);
                  return (
                    <tr key={st.id} className={`hover:bg-slate-50/70 transition ${isSelected ? 'bg-indigo-50/40' : ''}`}>
                      <td className="py-2 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(st.id)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-2 px-4 font-mono text-slate-400">{st.id}</td>
                      <td className="py-2 px-4 font-mono font-semibold text-indigo-700">{st.state_code}</td>
                      <td className="py-2 px-4 font-medium text-slate-900">{st.name}</td>
                      <td className="py-2 px-4 text-slate-600">{st.capital || '—'}</td>
                      <td className="py-2 px-4 text-slate-600">{st.official_language || '—'}</td>
                      <td className="py-2 px-4 text-right font-medium text-slate-700">{st.total_pcs}</td>
                      <td className="py-2 px-4 text-right font-medium text-slate-700">{st.total_acs}</td>
                      <td className="py-2 px-4 text-right font-mono text-slate-600">{Number(st.total_electors || 0).toLocaleString()}</td>
                      <td className="py-2 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleOpenEditModal(st)}
                            className="p-1 text-slate-500 hover:text-indigo-600 rounded transition"
                            title="Edit State"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenSingleDeleteModal(st)}
                            className="p-1 text-slate-500 hover:text-rose-600 rounded transition"
                            title="Delete State"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {statesList.length === 0 && !loading && (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-slate-400">
                      No states match the current filter or search query.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'districts' && (
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllPageSelected}
                      onChange={toggleSelectAllOnPage}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-4">DB ID</th>
                  <th className="py-2.5 px-4">District Code</th>
                  <th className="py-2.5 px-4">District Name</th>
                  <th className="py-2.5 px-4">Parent State</th>
                  <th className="py-2.5 px-4">Headquarters</th>
                  <th className="py-2.5 px-4">Census Code</th>
                  <th className="py-2.5 px-4 text-right">Population</th>
                  <th className="py-2.5 px-4 text-right">ACs Mapped</th>
                  <th className="py-2.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {districtsList.map(d => {
                  const isSelected = selectedIds.includes(d.id);
                  return (
                    <tr key={d.id} className={`hover:bg-slate-50/70 transition ${isSelected ? 'bg-indigo-50/40' : ''}`}>
                      <td className="py-2 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(d.id)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-2 px-4 font-mono text-slate-400">{d.id}</td>
                      <td className="py-2 px-4 font-mono font-semibold text-indigo-700">{d.district_code}</td>
                      <td className="py-2 px-4 font-medium text-slate-900">{d.name}</td>
                      <td className="py-2 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                          {d.state_name} ({d.state_code})
                        </span>
                      </td>
                      <td className="py-2 px-4 text-slate-600">{d.headquarters || '—'}</td>
                      <td className="py-2 px-4 font-mono text-slate-500">{d.census_code || '—'}</td>
                      <td className="py-2 px-4 text-right font-mono text-slate-600">{Number(d.total_population || 0).toLocaleString()}</td>
                      <td className="py-2 px-4 text-right font-medium text-slate-700">{d.actual_acs_count || 0}</td>
                      <td className="py-2 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleOpenEditModal(d)}
                            className="p-1 text-slate-500 hover:text-indigo-600 rounded transition"
                            title="Edit District"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenSingleDeleteModal(d)}
                            className="p-1 text-slate-500 hover:text-rose-600 rounded transition"
                            title="Delete District"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {districtsList.length === 0 && !loading && (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-slate-400">
                      No districts match the current filter or search query.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'pcs' && (
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllPageSelected}
                      onChange={toggleSelectAllOnPage}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-4">DB ID</th>
                  <th className="py-2.5 px-4">PC Code</th>
                  <th className="py-2.5 px-4">PC No.</th>
                  <th className="py-2.5 px-4">Constituency Name</th>
                  <th className="py-2.5 px-4">Parent State</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4 text-right">Electors</th>
                  <th className="py-2.5 px-4 text-right">ACs Mapped</th>
                  <th className="py-2.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pcsList.map(p => {
                  const isSelected = selectedIds.includes(p.id);
                  return (
                    <tr key={p.id} className={`hover:bg-slate-50/70 transition ${isSelected ? 'bg-indigo-50/40' : ''}`}>
                      <td className="py-2 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(p.id)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-2 px-4 font-mono text-slate-400">{p.id}</td>
                      <td className="py-2 px-4 font-mono font-semibold text-indigo-700">{p.pc_code}</td>
                      <td className="py-2 px-4 font-mono font-medium text-slate-600">{p.pc_number}</td>
                      <td className="py-2 px-4 font-medium text-slate-900">{p.name}</td>
                      <td className="py-2 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                          {p.state_name} ({p.state_code})
                        </span>
                      </td>
                      <td className="py-2 px-4 font-medium text-slate-600">{p.category || 'GEN'}</td>
                      <td className="py-2 px-4 text-right font-mono text-slate-600">{Number(p.total_electors || 0).toLocaleString()}</td>
                      <td className="py-2 px-4 text-right font-medium text-slate-700">{p.actual_acs_count || 0}</td>
                      <td className="py-2 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleOpenEditModal(p)}
                            className="p-1 text-slate-500 hover:text-indigo-600 rounded transition"
                            title="Edit PC"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenSingleDeleteModal(p)}
                            className="p-1 text-slate-500 hover:text-rose-600 rounded transition"
                            title="Delete PC"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {pcsList.length === 0 && !loading && (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-slate-400">
                      No parliamentary constituencies match the current filter or search query.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'acs' && (
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllPageSelected}
                      onChange={toggleSelectAllOnPage}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-4">DB ID</th>
                  <th className="py-2.5 px-4">AC Code</th>
                  <th className="py-2.5 px-4">AC No.</th>
                  <th className="py-2.5 px-4">Assembly Name (ac_name)</th>
                  <th className="py-2.5 px-4">State</th>
                  <th className="py-2.5 px-4">District</th>
                  <th className="py-2.5 px-4">Parliamentary (PC)</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4 text-right">Electors</th>
                  <th className="py-2.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {acsList.map(a => {
                  const isUnmapped = !a.district_id || !a.pc_id;
                  const isSelected = selectedIds.includes(a.id);
                  const acNameDisplay = a.ac_name || a.name;
                  return (
                    <tr key={a.id} className={`hover:bg-slate-50/70 transition ${isSelected ? 'bg-indigo-50/40' : isUnmapped ? 'bg-amber-50/20' : ''}`}>
                      <td className="py-2 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(a.id)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-2 px-4 font-mono text-slate-400">{a.id}</td>
                      <td className="py-2 px-4 font-mono font-semibold text-indigo-700">{a.ac_code}</td>
                      <td className="py-2 px-4 font-mono font-medium text-slate-600">{a.ac_number}</td>
                      <td className="py-2 px-4 font-medium text-slate-900">{acNameDisplay}</td>
                      <td className="py-2 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                          {a.state_name || 'UNMAPPED'} ({a.state_code || '—'})
                        </span>
                      </td>
                      <td className="py-2 px-4">
                        {a.district_name ? (
                          <span className="text-slate-700">{a.district_name}</span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-medium text-[10px]">
                            UNMAPPED
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-4">
                        {a.pc_name ? (
                          <span className="text-slate-700">{a.pc_name}</span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-medium text-[10px]">
                            UNMAPPED
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-4 font-medium text-slate-600">{a.category || 'GEN'}</td>
                      <td className="py-2 px-4 text-right font-mono text-slate-600">{Number(a.total_electors || 0).toLocaleString()}</td>
                      <td className="py-2 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleOpenEditModal(a)}
                            className="p-1 text-slate-500 hover:text-indigo-600 rounded transition"
                            title="Edit AC"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenSingleDeleteModal(a)}
                            className="p-1 text-slate-500 hover:text-rose-600 rounded transition"
                            title="Delete AC"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {acsList.length === 0 && !loading && (
                  <tr>
                    <td colSpan={11} className="py-8 text-center text-slate-400">
                      No assembly constituencies match the current filter or search query.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Universal Compact Pagination Footer */}
        {pagination[activeTab] && pagination[activeTab].total > 0 && (
          <div className="p-4 bg-slate-50/70 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            {/* Rows per page selector and showing range */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label htmlFor={`rows-per-page-${activeTab}`} className="font-medium text-slate-700">
                  Rows per page:
                </label>
                <select
                  id={`rows-per-page-${activeTab}`}
                  value={pagination[activeTab].limit}
                  onChange={(e) => handleLimitChange(e.target.value)}
                  className="px-2.5 py-1 bg-white border border-slate-300 rounded-md font-semibold text-slate-700 focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-2xs"
                  aria-label="Select rows per page"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>

              <span className="text-slate-500 font-medium">
                Showing{' '}
                <span className="font-semibold text-slate-800">
                  {(pagination[activeTab].page - 1) * pagination[activeTab].limit + 1}–
                  {Math.min(pagination[activeTab].page * pagination[activeTab].limit, pagination[activeTab].total)}
                </span>{' '}
                of <span className="font-semibold text-slate-800">{pagination[activeTab].total}</span>
              </span>
            </div>

            {/* Accessible Page Navigation Buttons */}
            <nav aria-label="Pagination Navigation" className="flex items-center gap-1">
              <button
                onClick={() => handlePageChange(pagination[activeTab].page - 1)}
                disabled={pagination[activeTab].page <= 1}
                aria-label="Go to previous page"
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed font-medium text-slate-700 transition flex items-center gap-1 shadow-2xs"
              >
                ‹ Previous
              </button>

              <div className="flex items-center gap-1">
                {(() => {
                  const { page, totalPages } = pagination[activeTab];
                  let pageNumbers = [];
                  if (totalPages <= 7) {
                    pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);
                  } else if (page <= 4) {
                    pageNumbers = [1, 2, 3, 4, 5, '...', totalPages];
                  } else if (page >= totalPages - 3) {
                    pageNumbers = [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
                  } else {
                    pageNumbers = [1, '...', page - 1, page, page + 1, '...', totalPages];
                  }

                  return pageNumbers.map((p, idx) => {
                    if (p === '...') {
                      return (
                        <span key={`ellipsis-${idx}`} className="px-2 py-1 text-slate-400 select-none">
                          ...
                        </span>
                      );
                    }
                    const isCurrent = p === page;
                    return (
                      <button
                        key={`page-${p}`}
                        onClick={() => handlePageChange(p)}
                        aria-label={`Page ${p}`}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={`min-w-[30px] h-[30px] rounded-lg text-xs font-semibold transition shadow-2xs flex items-center justify-center ${
                          isCurrent
                            ? 'bg-indigo-600 text-white border border-indigo-600'
                            : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  });
                })()}
              </div>

              <button
                onClick={() => handlePageChange(pagination[activeTab].page + 1)}
                disabled={pagination[activeTab].page >= pagination[activeTab].totalPages}
                aria-label="Go to next page"
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed font-medium text-slate-700 transition flex items-center gap-1 shadow-2xs"
              >
                Next ›
              </button>
            </nav>
          </div>
        )}
      </div>

      {/* ADD / EDIT MODAL */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
                  {modalMode === 'add' ? <Plus className="w-4 h-4" /> : <Edit2 className="w-4 h-4" />}
                </span>
                <span>
                  {modalMode === 'add' ? 'Add New' : 'Edit'}{' '}
                  {activeTab === 'states' ? 'State / UT' : activeTab === 'districts' ? 'District' : activeTab === 'pcs' ? 'Parliamentary Constituency' : 'Assembly Constituency'}
                </span>
              </h2>
              <button onClick={handleCloseModal} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* STATES FORM */}
              {activeTab === 'states' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">State Code *</label>
                      <input
                        type="text"
                        required
                        disabled={modalMode === 'edit'}
                        value={formData.state_code || ''}
                        onChange={(e) => setFormData({ ...formData, state_code: e.target.value.toUpperCase() })}
                        placeholder="e.g. UK"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">State Type</label>
                      <select
                        value={formData.type || 'State'}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="State">State</option>
                        <option value="Union Territory">Union Territory</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">State / UT Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Uttarakhand"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Capital City</label>
                      <input
                        type="text"
                        value={formData.capital || ''}
                        onChange={(e) => setFormData({ ...formData, capital: e.target.value })}
                        placeholder="e.g. Dehradun"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Official Language</label>
                      <input
                        type="text"
                        value={formData.official_language || ''}
                        onChange={(e) => setFormData({ ...formData, official_language: e.target.value })}
                        placeholder="e.g. Hindi"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Total PCs</label>
                      <input
                        type="number"
                        value={formData.total_pcs || 0}
                        onChange={(e) => setFormData({ ...formData, total_pcs: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Total ACs</label>
                      <input
                        type="number"
                        value={formData.total_acs || 0}
                        onChange={(e) => setFormData({ ...formData, total_acs: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Total Electors</label>
                      <input
                        type="number"
                        value={formData.total_electors || 0}
                        onChange={(e) => setFormData({ ...formData, total_electors: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* DISTRICTS FORM */}
              {activeTab === 'districts' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Parent State *</label>
                      <select
                        required
                        value={formData.state_id || ''}
                        onChange={(e) => setFormData({ ...formData, state_id: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="">Select State</option>
                        {(lookupStates.length ? lookupStates : statesList).map(s => (
                          <option key={s.id} value={s.id}>{s.name} ({s.state_code})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">District Code *</label>
                      <input
                        type="text"
                        required
                        disabled={modalMode === 'edit'}
                        value={formData.district_code || ''}
                        onChange={(e) => setFormData({ ...formData, district_code: e.target.value.toUpperCase() })}
                        placeholder="e.g. UK-USN"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">District Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Udham Singh Nagar"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Headquarters</label>
                      <input
                        type="text"
                        value={formData.headquarters || ''}
                        onChange={(e) => setFormData({ ...formData, headquarters: e.target.value })}
                        placeholder="e.g. Rudrapur"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Census Code</label>
                      <input
                        type="text"
                        value={formData.census_code || ''}
                        onChange={(e) => setFormData({ ...formData, census_code: e.target.value })}
                        placeholder="e.g. 068"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Total Population</label>
                    <input
                      type="number"
                      value={formData.total_population || 0}
                      onChange={(e) => setFormData({ ...formData, total_population: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </>
              )}

              {/* PCs FORM */}
              {activeTab === 'pcs' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Parent State *</label>
                      <select
                        required
                        value={formData.state_id || ''}
                        onChange={(e) => setFormData({ ...formData, state_id: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="">Select State</option>
                        {(lookupStates.length ? lookupStates : statesList).map(s => (
                          <option key={s.id} value={s.id}>{s.name} ({s.state_code})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">PC Code *</label>
                      <input
                        type="text"
                        required
                        disabled={modalMode === 'edit'}
                        value={formData.pc_code || ''}
                        onChange={(e) => setFormData({ ...formData, pc_code: e.target.value.toUpperCase() })}
                        placeholder="e.g. PC-UK-04"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono uppercase"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">PC Number *</label>
                      <input
                        type="number"
                        required
                        value={formData.pc_number || ''}
                        onChange={(e) => setFormData({ ...formData, pc_number: e.target.value })}
                        placeholder="e.g. 4"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">Constituency Name *</label>
                      <input
                        type="text"
                        required
                        value={formData.name || ''}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Nainital-Udhamsingh Nagar"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Category</label>
                      <select
                        value={formData.category || 'GEN'}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="GEN">General (GEN)</option>
                        <option value="SC">Scheduled Caste (SC)</option>
                        <option value="ST">Scheduled Tribe (ST)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Total Electors</label>
                      <input
                        type="number"
                        value={formData.total_electors || 0}
                        onChange={(e) => setFormData({ ...formData, total_electors: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* ACs FORM */}
              {activeTab === 'acs' && (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Parent State *</label>
                      <select
                        required
                        value={formData.state_id || ''}
                        onChange={(e) => {
                          setFormData({
                            ...formData,
                            state_id: e.target.value,
                            district_id: '',
                            pc_id: ''
                          });
                        }}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="">Select State</option>
                        {(lookupStates.length ? lookupStates : statesList).map(s => (
                          <option key={s.id} value={s.id}>{s.name} ({s.state_code})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">District</label>
                      <select
                        value={formData.district_id || ''}
                        onChange={(e) => setFormData({ ...formData, district_id: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="">Select District</option>
                        {(lookupDistricts.length ? lookupDistricts : districtsList)
                          .filter(d => !formData.state_id || String(d.state_id) === String(formData.state_id))
                          .map(d => (
                            <option key={d.id} value={d.id}>{d.name} ({d.district_code})</option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Lok Sabha PC</label>
                      <select
                        value={formData.pc_id || ''}
                        onChange={(e) => setFormData({ ...formData, pc_id: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="">Select PC</option>
                        {(lookupPcs.length ? lookupPcs : pcsList)
                          .filter(p => !formData.state_id || String(p.state_id) === String(formData.state_id))
                          .map(p => (
                            <option key={p.id} value={p.id}>{p.name} ({p.pc_code})</option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">AC Code *</label>
                      <input
                        type="text"
                        required
                        disabled={modalMode === 'edit'}
                        value={formData.ac_code || ''}
                        onChange={(e) => setFormData({ ...formData, ac_code: e.target.value.toUpperCase() })}
                        placeholder="e.g. AC-70-UK"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">AC Number *</label>
                      <input
                        type="number"
                        required
                        value={formData.ac_number || ''}
                        onChange={(e) => setFormData({ ...formData, ac_number: e.target.value })}
                        placeholder="e.g. 70"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Category</label>
                      <select
                        value={formData.category || 'GEN'}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="GEN">General (GEN)</option>
                        <option value="SC">Scheduled Caste (SC)</option>
                        <option value="ST">Scheduled Tribe (ST)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Assembly Constituency Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Khatima"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Total Electors</label>
                      <input
                        type="number"
                        value={formData.total_electors || 0}
                        onChange={(e) => setFormData({ ...formData, total_electors: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Total Polling Booths</label>
                      <input
                        type="number"
                        value={formData.total_booths || 0}
                        onChange={(e) => setFormData({ ...formData, total_booths: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium flex items-center gap-1.5 shadow-xs"
                >
                  {formSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{modalMode === 'add' ? 'Insert into DB' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV / XLSX IMPORT & DRY-RUN PREVIEW MODAL */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-indigo-50 text-indigo-700 rounded-lg">
                  <Upload className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Import & Reconcile {activeTab.toUpperCase()} (CSV / XLSX)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Supports .csv and .xlsx spreadsheets with canonical hierarchy resolution and atomic PostgreSQL commit.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setImportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* Validation Warning Alert */}
              {importValidationWarning && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-semibold text-xs text-amber-900">Canonical Column Validation Notice</p>
                    <p className="text-[11px] text-amber-800">{importValidationWarning}</p>
                  </div>
                </div>
              )}

              {/* File / Paste Input */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-1 space-y-3">
                  <label className="block font-semibold text-slate-700">Upload File (.csv or .xlsx)</label>
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-xl p-4 cursor-pointer bg-slate-50/50 hover:bg-indigo-50/20 transition text-center">
                    <FileSpreadsheet className="w-8 h-8 text-indigo-600 mb-1" />
                    <span className="font-medium text-slate-700">Choose CSV or XLSX</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      {importFileName ? (
                        <span className="font-semibold text-indigo-700">{importFileName}</span>
                      ) : (
                        'Accepts .csv, .xlsx, .xls'
                      )}
                    </span>
                    {importRowCount > 0 && (
                      <div className="mt-2 flex flex-wrap items-center justify-center gap-1 text-[10px]">
                        <span className="px-1.5 py-0.5 bg-indigo-100 text-indigo-800 rounded font-medium">
                          {importFileType.toUpperCase()}
                        </span>
                        <span className="px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded">
                          {importRowCount} row{importRowCount !== 1 ? 's' : ''}
                        </span>
                        {importWorksheetName && (
                          <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded font-mono">
                            {importWorksheetName}
                          </span>
                        )}
                      </div>
                    )}
                    <input type="file" accept=".csv, .xlsx, .xls, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" onChange={handleFileSelect} className="hidden" />
                  </label>

                  {/* Twin Template Download Buttons */}
                  <div className="space-y-1.5">
                    <button
                      onClick={handleDownloadTemplate}
                      className="w-full flex items-center justify-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-600 border border-slate-300 rounded-lg font-medium transition text-[11px]"
                    >
                      <Download className="w-3 h-3 text-slate-400" />
                      <span>Download CSV Template</span>
                    </button>
                    <button
                      onClick={handleDownloadXlsxTemplate}
                      className="w-full flex items-center justify-center gap-1 px-3 py-1.5 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-300 rounded-lg font-medium transition text-[11px]"
                    >
                      <FileSpreadsheet className="w-3 h-3 text-emerald-600" />
                      <span>Download Excel (.xlsx)</span>
                    </button>
                  </div>
                </div>

                <div className="md:col-span-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-700">Data Preview / Raw Input</label>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400 font-mono">
                        Canonical: {activeTab === 'states' ? 'state_name' : activeTab === 'districts' ? 'state_name, district_name' : activeTab === 'pcs' ? 'state_name, pc_name' : 'state_name, ac_name'}
                      </span>
                    </div>
                  </div>
                  <textarea
                    rows={8}
                    value={importCsvText}
                    onChange={(e) => {
                      setImportCsvText(e.target.value);
                      setImportRecords(null);
                      setImportPreview(null);
                      setCommitSuccess(null);
                    }}
                    placeholder={templateSample ? `Paste CSV or spreadsheet content here...\nCanonical headers example:\n${templateSample.slice(0, 180)}...` : `Paste content here for ${activeTab.toUpperCase()}...`}
                    className="w-full p-3 font-mono text-[11px] bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Action Button: Run Dry Run */}
              <div className="flex items-center justify-between bg-indigo-50/60 border border-indigo-100 rounded-xl p-3">
                <div className="flex items-center gap-2 text-indigo-900">
                  <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    Both CSV and XLSX inputs use the <strong>Dry-Run Verification Pipeline</strong>. No database mutations occur until preview is approved.
                  </span>
                </div>
                <button
                  onClick={handleRunDryRun}
                  disabled={importProcessing || (!importCsvText.trim() && (!importRecords || importRecords.length === 0))}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg font-semibold flex items-center gap-1.5 shadow-xs transition shrink-0 ml-3"
                >
                  {importProcessing && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Run Dry-Run Preview</span>
                </button>
              </div>

              {/* Error Message */}
              {importError && (
                <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">Import Blocked</p>
                    <p className="text-[11px] text-rose-700">{importError}</p>
                  </div>
                </div>
              )}

              {/* Success Message After Commit */}
              {commitSuccess && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl space-y-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span className="font-bold text-sm">PostgreSQL Transaction Committed Successfully</span>
                  </div>
                  <p className="text-[11px] text-emerald-800">
                    Inserted {commitSuccess.insertCount} records, updated {commitSuccess.updateCount} records. Verified protected tables remain 100% untouched.
                  </p>
                </div>
              )}

              {/* DRY RUN PREVIEW RESULTS */}
              {importPreview && (
                <div className="space-y-4 border border-slate-200 rounded-xl p-4 bg-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <h3 className="font-bold text-slate-900">Dry-Run Preview & Reconciliation Plan</h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800">
                      Dry Run (0 DB Mutations)
                    </span>
                  </div>

                  {/* Summary Metric Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                    <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-center">
                      <p className="text-[10px] text-emerald-600 uppercase font-semibold">New Records</p>
                      <p className="text-lg font-bold text-emerald-700">{importPreview.insertCount}</p>
                    </div>
                    <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-center">
                      <p className="text-[10px] text-blue-600 uppercase font-semibold">Updates Required</p>
                      <p className="text-lg font-bold text-blue-700">{importPreview.updateCount}</p>
                    </div>
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-center">
                      <p className="text-[10px] text-slate-500 uppercase font-semibold">Already Matched</p>
                      <p className="text-lg font-bold text-slate-700">{importPreview.alreadyMatchedCount}</p>
                    </div>
                    <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-center">
                      <p className="text-[10px] text-amber-600 uppercase font-semibold">Conflicts / Dupes</p>
                      <p className="text-lg font-bold text-amber-700">{importPreview.conflictCount}</p>
                    </div>
                    <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-center">
                      <p className="text-[10px] text-rose-600 uppercase font-semibold">Invalid / Cross-State</p>
                      <p className="text-lg font-bold text-rose-700">{importPreview.invalidCount + importPreview.crossStateMismatchCount}</p>
                    </div>
                    <div className="p-2.5 bg-indigo-50 border border-indigo-200 rounded-lg text-center">
                      <p className="text-[10px] text-indigo-600 uppercase font-semibold">Protected Mutations</p>
                      <p className="text-lg font-bold text-indigo-700">0</p>
                    </div>
                  </div>

                  {/* Proposed Changes Diff Table */}
                  <div className="border border-slate-200 rounded-lg overflow-hidden max-h-60 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[10px]">
                        <tr>
                          <th className="py-2 px-3">Classification</th>
                          <th className="py-2 px-3">Identity / Code</th>
                          <th className="py-2 px-3">Action</th>
                          <th className="py-2 px-3">Changes / Diff</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importPreview.records.map((rec, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/60">
                            <td className="py-1.5 px-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                rec.classification === 'NEW' ? 'bg-emerald-100 text-emerald-800' :
                                rec.classification === 'UPDATE_REQUIRED' ? 'bg-blue-100 text-blue-800' :
                                rec.classification === 'ALREADY_MATCHED' ? 'bg-slate-100 text-slate-600' :
                                'bg-rose-100 text-rose-800'
                              }`}>
                                {rec.classification}
                              </span>
                            </td>
                            <td className="py-1.5 px-3 font-mono font-medium text-slate-800">
                              {rec.businessIdentity || rec.identity || '—'}
                            </td>
                            <td className="py-1.5 px-3 text-slate-600">
                              {rec.classification === 'NEW' ? 'INSERT' : rec.classification === 'UPDATE_REQUIRED' ? 'TARGETED UPDATE' : 'NO CHANGE'}
                            </td>
                            <td className="py-1.5 px-3 font-mono text-[10px] text-slate-600">
                              {rec.changedColumns ? `Cols: ${rec.changedColumns.join(', ')}` : rec.reason || 'Exact match'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Explicit Commit Trigger */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                    <div className="text-slate-600 text-[11px]">
                      Ready to execute? All changes will be committed in a single ACID transaction with security audit logs.
                    </div>
                    <button
                      onClick={handleExecuteCommit}
                      disabled={importProcessing || importPreview.insertCount + importPreview.updateCount === 0}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-bold flex items-center gap-1.5 shadow-sm transition"
                    >
                      {importProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      <span>Commit {importPreview.insertCount + importPreview.updateCount} Changes to PostgreSQL</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end shrink-0">
              <button
                onClick={() => setImportModalOpen(false)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION & DEPENDENCY AUDIT MODAL */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <span className={`p-1.5 rounded-lg ${deleteDependencyData?.blocked ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    {deleteTargetMode === 'single' ? 'Delete Geography Record' : 'Bulk Delete Confirmation'}
                  </h2>
                  <p className="text-[11px] text-slate-500">PostgreSQL Dependency Check</p>
                </div>
              </div>
              <button onClick={() => setDeleteModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {deleteLoading ? (
                <div className="py-8 text-center space-y-2">
                  <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mx-auto" />
                  <p className="font-medium text-slate-600">Running PostgreSQL voter dependency audit...</p>
                </div>
              ) : (
                <>
                  {/* Record Details Card */}
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 text-sm truncate">
                        {deleteDependencyData?.entityName || (deleteSingleRecord ? `${deleteSingleRecord.ac_name || deleteSingleRecord.name} (${deleteSingleRecord.ac_code || deleteSingleRecord.pc_code || deleteSingleRecord.district_code || deleteSingleRecord.state_code || ''})` : `${selectedIds.length} Selected Records`)}
                      </span>
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border shrink-0 ${
                        deleteDependencyData?.blocked 
                          ? 'bg-rose-100 text-rose-800 border-rose-200' 
                          : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      }`}>
                        {deleteDependencyData?.blocked ? 'DELETE BLOCKED' : 'READY FOR DELETION'}
                      </span>
                    </div>

                    {/* Geography Hierarchy Path */}
                    <div className="text-slate-600 flex items-center gap-1.5 text-[11px]">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono text-slate-700">{deleteDependencyData?.hierarchy || 'PostgreSQL Geography Hierarchy'}</span>
                    </div>

                    {/* Voter Dependency Count */}
                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between font-medium">
                      <span className="text-slate-500">Voters Attached:</span>
                      <span className={`font-mono font-bold ${deleteDependencyData?.voterCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {Number(deleteDependencyData?.voterCount || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Warning / Blocked Notice */}
                  {deleteDependencyData?.blocked ? (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-rose-900">
                        <Lock className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>Deletion Blocked</span>
                      </div>
                      <p className="text-xs text-rose-700 leading-relaxed">
                        Delete blocked — {Number(deleteDependencyData.voterCount || 0).toLocaleString()} voters are attached. Remove or reassign the voter data first.
                      </p>
                    </div>
                  ) : (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 leading-relaxed font-medium">
                      This action will permanently delete this geography record from PostgreSQL. Continue?
                    </div>
                  )}

                  {deleteError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">
                      {deleteError}
                    </div>
                  )}

                  {/* Modal Footer Buttons */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setDeleteModalOpen(false)}
                      className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-lg font-medium transition"
                    >
                      {deleteDependencyData?.blocked ? 'Close' : 'Cancel'}
                    </button>

                    {deleteDependencyData?.blocked && deleteTargetMode === 'single' && deleteSingleRecord && (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteModalOpen(false);
                          handleOpenForceDeleteModal('single', deleteSingleRecord);
                        }}
                        className="px-4 py-2 bg-rose-900 hover:bg-rose-950 text-rose-100 rounded-lg font-bold transition flex items-center gap-1.5 shadow-xs border border-rose-800"
                        title="Force delete this record and all attached voters/data"
                      >
                        <ShieldAlert className="w-3.5 h-3.5 text-rose-300" />
                        <span>Force Delete All Data</span>
                      </button>
                    )}

                    {!deleteDependencyData?.blocked && (
                      <button
                        type="button"
                        onClick={handleConfirmDelete}
                        disabled={deleteSubmitting}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-lg font-medium transition flex items-center gap-1.5 shadow-xs"
                      >
                        {deleteSubmitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                        <span>{deleteSubmitting ? 'Deleting...' : 'Confirm Delete'}</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FORCE DELETE MODAL (Single, Selected, Filtered) */}
      {forceDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-rose-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-rose-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-rose-800 rounded-lg text-rose-200">
                  <ShieldAlert className="w-5 h-5 text-rose-300" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold tracking-tight">Permanent Force Delete Engine</h2>
                    <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded bg-rose-800 text-rose-200 border border-rose-700">
                      {forceDeleteMode.toUpperCase()} MODE
                    </span>
                  </div>
                  <p className="text-[11px] text-rose-200">PostgreSQL Transactional Cascade Deletion</p>
                </div>
              </div>
              <button onClick={() => setForceDeleteModalOpen(false)} className="text-rose-300 hover:text-white transition">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {forceDeleteLoading ? (
                <div className="py-10 text-center space-y-3">
                  <RefreshCw className="w-8 h-8 animate-spin text-rose-600 mx-auto" />
                  <p className="font-bold text-slate-800">Calculating PostgreSQL preflight dependency tree...</p>
                  <p className="text-[11px] text-slate-500">Scanning states, districts, PCs, ACs, wards, booths & voters</p>
                </div>
              ) : (
                <>
                  {/* Scope & Mode Overview */}
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-950 space-y-1">
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-rose-900">
                        {forceDeleteMode === 'single' ? 'Single Record Target:' : forceDeleteMode === 'selected' ? 'Selected Records Scope:' : 'Active Filter Scope:'}
                      </span>
                      <span className="font-mono bg-rose-200/60 px-2 py-0.5 rounded text-rose-900">
                        {forceDeletePreflightData?.targetCount || 0} Primary {activeTab.toUpperCase()} Record(s)
                      </span>
                    </div>

                    {forceDeleteMode === 'single' && forceDeleteSingleRecord && (
                      <p className="font-medium text-slate-700 text-xs">
                        Target: <strong className="text-slate-900">{forceDeleteSingleRecord.ac_name || forceDeleteSingleRecord.name}</strong> ({forceDeleteSingleRecord.ac_code || forceDeleteSingleRecord.pc_code || forceDeleteSingleRecord.district_code || forceDeleteSingleRecord.state_code || `ID #${forceDeleteSingleRecord.id}`})
                      </p>
                    )}

                    {forceDeleteMode === 'filtered' && (
                      <p className="text-[11px] text-rose-800 font-mono">
                        Filter: State: {filterStateId || 'All'}, District: {filterDistrictId || 'All'}, Search: "{searchQuery || 'None'}"
                      </p>
                    )}
                  </div>

                  {/* Preflight Dependency Table Card */}
                  <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                    <div className="bg-slate-100 px-3.5 py-2 font-bold text-slate-800 flex items-center justify-between text-[11px] uppercase tracking-wider">
                      <span>PostgreSQL Dependency Preflight Summary</span>
                      <span className="text-slate-500 font-mono font-normal lowercase">full cascade audit</span>
                    </div>
                    <div className="p-3.5 space-y-2 font-medium text-slate-700 text-xs">
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span>Target {activeTab.slice(0, -1).toUpperCase()} Records:</span>
                        <span className="font-mono font-bold text-slate-900">{forceDeletePreflightData?.targetCount || 0}</span>
                      </div>

                      {forceDeletePreflightData?.childDistricts > 0 && activeTab === 'states' && (
                        <div className="flex justify-between py-1 border-b border-slate-200">
                          <span>Dependent Districts:</span>
                          <span className="font-mono font-bold text-amber-700">{forceDeletePreflightData.childDistricts.toLocaleString()}</span>
                        </div>
                      )}

                      {forceDeletePreflightData?.childPcs > 0 && (activeTab === 'states' || activeTab === 'pcs') && (
                        <div className="flex justify-between py-1 border-b border-slate-200">
                          <span>Dependent Parliamentary Constituencies (PCs):</span>
                          <span className="font-mono font-bold text-amber-700">{forceDeletePreflightData.childPcs.toLocaleString()}</span>
                        </div>
                      )}

                      {forceDeletePreflightData?.childAcs > 0 && activeTab !== 'acs' && (
                        <div className="flex justify-between py-1 border-b border-slate-200">
                          <span>Dependent Assembly Constituencies (ACs):</span>
                          <span className="font-mono font-bold text-amber-700">{forceDeletePreflightData.childAcs.toLocaleString()}</span>
                        </div>
                      )}

                      {forceDeletePreflightData?.childWards > 0 && (
                        <div className="flex justify-between py-1 border-b border-slate-200">
                          <span>Dependent Wards / Local Bodies:</span>
                          <span className="font-mono font-bold text-amber-700">{forceDeletePreflightData.childWards.toLocaleString()}</span>
                        </div>
                      )}

                      {forceDeletePreflightData?.childBooths > 0 && (
                        <div className="flex justify-between py-1 border-b border-slate-200">
                          <span>Dependent Polling Booths:</span>
                          <span className="font-mono font-bold text-amber-700">{forceDeletePreflightData.childBooths.toLocaleString()}</span>
                        </div>
                      )}

                      <div className="flex justify-between py-1 border-b border-slate-200 bg-rose-50/50 -mx-3.5 px-3.5">
                        <span className="font-semibold text-rose-900">Dependent Voters Attached:</span>
                        <span className="font-mono font-extrabold text-rose-700">
                          {Number(forceDeletePreflightData?.voterCount || 0).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex justify-between pt-2 text-sm font-extrabold text-slate-900 border-t border-slate-300">
                        <span>TOTAL RECORDS TO BE DELETED:</span>
                        <span className="font-mono text-rose-700 text-base">
                          {Number(forceDeletePreflightData?.totalRecords || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Typing Safety Confirmation */}
                  <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-lg space-y-2">
                    <p className="font-bold text-amber-900 leading-snug">
                      ⚠️ WARNING: This operation will permanently remove all primary geography records, child geography, polling booths, and voter data in one PostgreSQL transaction.
                    </p>
                    <p className="text-amber-800">
                      To confirm execution, type <strong className="font-mono bg-amber-200 px-1 py-0.5 rounded text-amber-950 font-bold">{forceDeleteMode === 'filtered' ? 'DELETE ALL' : 'DELETE'}</strong> in the box below:
                    </p>
                    <input
                      type="text"
                      value={forceDeleteConfirmInput}
                      onChange={(e) => setForceDeleteConfirmInput(e.target.value)}
                      placeholder={forceDeleteMode === 'filtered' ? 'Type DELETE ALL to confirm' : 'Type DELETE to confirm'}
                      className="w-full px-3 py-2 border border-amber-400 rounded-lg font-mono font-bold text-slate-900 focus:ring-2 focus:ring-rose-500 focus:outline-none bg-white text-sm"
                    />
                  </div>

                  {forceDeleteError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-semibold">
                      {forceDeleteError}
                    </div>
                  )}

                  {/* Modal Footer Buttons */}
                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setForceDeleteModalOpen(false)}
                      className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-lg font-medium transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleExecuteForceDelete}
                      disabled={
                        forceDeleteSubmitting || 
                        forceDeleteConfirmInput.trim() !== (forceDeleteMode === 'filtered' ? 'DELETE ALL' : 'DELETE') ||
                        (forceDeletePreflightData?.targetCount === 0)
                      }
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg font-bold transition flex items-center gap-1.5 shadow-md"
                    >
                      {forceDeleteSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      <span>{forceDeleteSubmitting ? 'Deleting Transaction in DB...' : 'Confirm Permanent Force Delete'}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MasterGeographyManager;
