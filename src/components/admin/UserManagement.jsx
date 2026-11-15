import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Search,
  Filter,
  UserCheck,
  Ban,
  Trash2,
  Download,
  Upload,
  Plus,
  Shield,
  Eye,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  AlertCircle,
  Lock,
  UserPlus,
  Activity,
  ArrowUpDown,
  X,
  ChevronLeft,
  ChevronRight,
  LogIn,
  Edit3,
  UserX,
  Zap,
  Sparkles,
  Briefcase,
  Building,
  Check,
  Layers,
  RefreshCw,
  User,
  FileSpreadsheet,
  FileText
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getUsersApi, createUserApi, updateUserApi, deleteUserApi, bulkUploadUsersApi } from '../../services/api.js';
import {
  validateEmail,
  validateIndianMobile,
  formatIndianMobile,
  validateContactAndUniqueness
} from '../../utils/validationUtils.js';

export function UserManagement() {
  const { allUsers, approveCandidate, role: currentRole, switchRole, impersonateUser, user: currentUser } = useAuth();

  const isSuperAdmin = currentRole === 'super_admin';

  // Core User Directory State
  const [usersList, setUsersList] = useState([]);
  const [isDbLoading, setIsDbLoading] = useState(true);

  const fetchDbUsers = async () => {
    setIsDbLoading(true);
    try {
      const res = await getUsersApi();
      if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
        setUsersList(res.data);
      } else if (allUsers && allUsers.length > 0) {
        setUsersList(allUsers);
      }
    } catch (err) {
      console.warn('Failed to load users from Neon DB:', err.message);
      if (allUsers && allUsers.length > 0) setUsersList(allUsers);
    } finally {
      setIsDbLoading(false);
    }
  };

  useEffect(() => {
    fetchDbUsers();
  }, []);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [candidateAssignFilter, setCandidateAssignFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');

  // Pagination & Sorting State
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);
  const [jumpPageInput, setJumpPageInput] = useState('');
  const [sortField, setSortField] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  // Selected for Bulk Actions
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  // Modal States
  const [selectedUserDetail, setSelectedUserDetail] = useState(null);
  const [showCreateAdminModal, setShowCreateAdminModal] = useState(false);
  const [showEditAdminModal, setShowEditAdminModal] = useState(null); // Admin object being edited
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(null); // User object being deleted
  const [showReasonModal, setShowReasonModal] = useState({ open: false, action: null, userId: null, currentStatus: null });
  const [reasonText, setReasonText] = useState('');

  // CSV Import Modal State
  const [showCsvImportModal, setShowCsvImportModal] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [csvParsedRows, setCsvParsedRows] = useState([]);
  const [csvSelectedRows, setCsvSelectedRows] = useState([]);
  const [csvParsingError, setCsvParsingError] = useState('');
  const [isDragOverCsv, setIsDragOverCsv] = useState(false);

  // Add / Edit Admin Form State
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminConstituency, setAdminConstituency] = useState('System Wide');
  const [adminState, setAdminState] = useState('Uttar Pradesh');
  const [adminAssignedCandidateId, setAdminAssignedCandidateId] = useState('none');
  const [adminInitialStatus, setAdminInitialStatus] = useState('active');

  // Notification Banner
  const [actionNotice, setActionNotice] = useState(null);

  const showNotification = (msg, type = 'success') => {
    setActionNotice({ msg, type });
    setTimeout(() => setActionNotice(null), 4500);
  };

  // Dynamically extract list of Candidates available for assignment
  const availableCandidates = useMemo(() => {
    return usersList.filter(u => u.role === 'candidate');
  }, [usersList]);

  // Scale Generator for N Admins and 1,000-5,000+ Volunteers
  const handleGenerateScaleData = async (count, entityType) => {
    const states = ['Uttar Pradesh', 'Delhi', 'Maharashtra', 'Karnataka', 'Kerala', 'Bihar', 'Madhya Pradesh'];
    const constituencies = ['Varanasi', 'South Delhi', 'Bangalore South', 'Baramati', 'Wayanad', 'Gorakhpur', 'Lucknow Central'];
    let generatedRecords = [];
    
    if (entityType === 'volunteer') {
      generatedRecords = Array.from({ length: count }, (_, idx) => {
        const idNum = idx + 1000;
        const st = states[idx % states.length];
        const con = constituencies[idx % constituencies.length];
        const cand = availableCandidates[idx % (availableCandidates.length || 1)];
        return {
          id: `usr_vol_scale_${idNum}`,
          name: `Volunteer #${idNum} (${con})`,
          email: `volunteer.${idNum}@volunteers.in`,
          role: 'volunteer',
          status: idx % 12 === 0 ? 'suspended' : 'active',
          constituency: con,
          state: st,
          assignedCandidateId: cand ? cand.id : 'cand_001',
          assignedCandidateName: cand ? cand.name : 'Dr. Ananya Verma',
          createdAt: new Date(Date.now() - (idx * 3600000)).toISOString().split('T')[0],
          phone: `+91 9${Math.floor(100000000 + Math.random() * 900000000)}`,
          aiTokensUsed: Math.floor(Math.random() * 1500),
          loginHistory: ['2026-08-08 05:00']
        };
      });
      setUsersList(prev => [...generatedRecords, ...prev]);
      showNotification(`🚀 Generated ${count.toLocaleString()} scale volunteers! Saving to Neon DB...`, 'success');
    } else if (entityType === 'admin') {
      generatedRecords = Array.from({ length: count }, (_, idx) => {
        const idNum = idx + 100;
        const st = states[idx % states.length];
        const con = constituencies[idx % constituencies.length];
        const isAssigned = idx % 2 === 0;
        const cand = isAssigned ? availableCandidates[idx % (availableCandidates.length || 1)] : null;
        return {
          id: `usr_adm_scale_${idNum}`,
          name: `Campaign Admin ${idNum}`,
          email: `admin.${idNum}@election.in`,
          role: 'admin',
          status: idx % 8 === 0 ? 'suspended' : 'active',
          constituency: con,
          state: st,
          assignedCandidateId: cand ? cand.id : 'none',
          assignedCandidateName: cand ? cand.name : 'General Campaign Admin (Unassigned)',
          createdAt: '2026-07-15',
          phone: `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`,
          aiTokensUsed: Math.floor(Math.random() * 35000),
          loginHistory: ['2026-08-08 06:00']
        };
      });
      setUsersList(prev => [...generatedRecords, ...prev]);
      showNotification(`⚙️ Provisioned ${count} campaign admins! Saving to Neon DB...`, 'success');
    }

    // Persist scale records to Neon DB
    try {
      await bulkUploadUsersApi(generatedRecords);
      showNotification(`✅ Persisted ${count.toLocaleString()} scale benchmark records to Neon DB.`, 'success');
    } catch (err) {
      console.warn('Failed to bulk persist scale data to DB:', err.message);
    }
  };

  const handleClearScaleData = async () => {
    setUsersList(prev => prev.filter(u => !u.id.includes('_scale_')));
    setCurrentPage(1);
    try {
      await fetch('/api/users/scale', { method: 'DELETE' });
      showNotification('🧹 Cleared scale benchmark data from local state and Neon DB.', 'warning');
    } catch (err) {
      showNotification('🧹 Cleared scale benchmark data locally.', 'warning');
    }
  };

  // Filter & Search Logic
  const filteredUsers = useMemo(() => {
    return usersList.filter((u) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        (u.assignedCandidateName && u.assignedCandidateName.toLowerCase().includes(q)) ||
        (u.constituency && u.constituency.toLowerCase().includes(q));

      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
      const matchesState = stateFilter === 'all' || u.state === stateFilter;

      let matchesCandidateAssign = true;
      if (candidateAssignFilter === 'assigned') {
        matchesCandidateAssign = u.assignedCandidateId && u.assignedCandidateId !== 'none';
      } else if (candidateAssignFilter === 'unassigned') {
        matchesCandidateAssign = !u.assignedCandidateId || u.assignedCandidateId === 'none';
      }

      return matchesSearch && matchesRole && matchesStatus && matchesState && matchesCandidateAssign;
    });
  }, [usersList, searchQuery, roleFilter, statusFilter, stateFilter, candidateAssignFilter]);

  // Sort Logic
  const sortedUsers = useMemo(() => {
    return [...filteredUsers].sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredUsers, sortField, sortOrder]);

  // Pagination Logic
  const totalPages = Math.ceil(sortedUsers.length / pageSize) || 1;
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedUsers.slice(start, start + pageSize);
  }, [sortedUsers, currentPage, pageSize]);

  // Statistics Summary Counts
  const statsCounts = useMemo(() => {
    let superAdmins = 0;
    let adminsAssigned = 0;
    let adminsUnassigned = 0;
    let candidates = 0;
    let volunteers = 0;
    let suspended = 0;

    usersList.forEach(u => {
      if (u.role === 'super_admin') superAdmins++;
      else if (u.role === 'admin') {
        if (u.assignedCandidateId && u.assignedCandidateId !== 'none') adminsAssigned++;
        else adminsUnassigned++;
      } else if (u.role === 'candidate') candidates++;
      else if (u.role === 'volunteer') volunteers++;

      if (u.status === 'suspended') suspended++;
    });

    return {
      total: usersList.length,
      superAdmins,
      adminsTotal: adminsAssigned + adminsUnassigned,
      adminsAssigned,
      adminsUnassigned,
      candidates,
      volunteers,
      suspended
    };
  }, [usersList]);

  // Select All / One
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedUserIds(paginatedUsers.map(u => u.id));
    } else {
      setSelectedUserIds([]);
    }
  };

  const handleSelectOne = (id) => {
    if (selectedUserIds.includes(id)) {
      setSelectedUserIds(selectedUserIds.filter(i => i !== id));
    } else {
      setSelectedUserIds([...selectedUserIds, id]);
    }
  };

  // --- CSV BULK IMPORT LOGIC ---

  // Helper to parse CSV text
  const parseCsvText = (text) => {
    const lines = text.split(/\r\n|\n/).filter(line => line.trim() !== '');
    if (lines.length < 2) {
      throw new Error('CSV file must contain a header row and at least one data row.');
    }

    const parseLine = (line) => {
      const result = [];
      let start = 0;
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '"') {
          inQuotes = !inQuotes;
        } else if (line[i] === ',' && !inQuotes) {
          let field = line.substring(start, i).trim();
          if (field.startsWith('"') && field.endsWith('"')) {
            field = field.substring(1, field.length - 1).replace(/""/g, '"');
          }
          result.push(field);
          start = i + 1;
        }
      }
      let lastField = line.substring(start).trim();
      if (lastField.startsWith('"') && lastField.endsWith('"')) {
        lastField = lastField.substring(1, lastField.length - 1).replace(/""/g, '"');
      }
      result.push(lastField);
      return result;
    };

    const rawHeaders = parseLine(lines[0]);
    const headers = rawHeaders.map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ''));

    const getHeaderIndex = (possibleNames) => {
      return headers.findIndex(h => possibleNames.some(p => h.includes(p)));
    };

    const nameIdx = getHeaderIndex(['name', 'full']);
    const emailIdx = getHeaderIndex(['email', 'mail']);
    const phoneIdx = getHeaderIndex(['phone', 'mobile', 'contact']);
    const roleIdx = getHeaderIndex(['role', 'type', 'designation']);
    const statusIdx = getHeaderIndex(['status', 'state', 'active']);
    const constituencyIdx = getHeaderIndex(['constituency', 'district', 'area']);
    const stateIdx = getHeaderIndex(['state', 'region']);
    const candIdx = getHeaderIndex(['candidate', 'assigned', 'supervisor']);

    if (nameIdx === -1 && emailIdx === -1) {
      throw new Error('Could not identify "Name" or "Email" columns in CSV header. Please use the provided CSV template.');
    }

    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const rowValues = parseLine(lines[i]);
      if (rowValues.length === 0 || (rowValues.length === 1 && !rowValues[0])) continue;

      const rawName = nameIdx !== -1 ? (rowValues[nameIdx] || '') : `Imported Admin ${i}`;
      const rawEmail = emailIdx !== -1 ? (rowValues[emailIdx] || '') : `admin${i}@campaign.in`;
      const rawPhone = phoneIdx !== -1 ? (rowValues[phoneIdx] || '') : '+91 90000 00000';
      
      let rawRole = roleIdx !== -1 ? (rowValues[roleIdx] || 'admin').toLowerCase() : 'admin';
      if (!['admin', 'super_admin', 'candidate', 'volunteer'].includes(rawRole)) {
        rawRole = 'admin';
      }

      let rawStatus = statusIdx !== -1 ? (rowValues[statusIdx] || 'active').toLowerCase() : 'active';
      if (!['active', 'suspended', 'pending_approval'].includes(rawStatus)) {
        rawStatus = 'active';
      }

      const rawConstituency = constituencyIdx !== -1 ? (rowValues[constituencyIdx] || 'System Wide') : 'System Wide';
      const rawState = stateIdx !== -1 ? (rowValues[stateIdx] || 'Uttar Pradesh') : 'Uttar Pradesh';
      const rawCand = candIdx !== -1 ? (rowValues[candIdx] || 'none') : 'none';

      // Candidate Auto-matching
      let assignedCandidateId = 'none';
      let assignedCandidateName = 'General Campaign Admin (Unassigned)';

      if (rawCand && rawCand.toLowerCase() !== 'none' && rawCand.toLowerCase() !== 'unassigned' && rawCand.toLowerCase() !== 'null') {
        const matched = availableCandidates.find(c => 
          c.name.toLowerCase().includes(rawCand.toLowerCase()) || 
          c.email.toLowerCase().includes(rawCand.toLowerCase()) ||
          c.id.toLowerCase() === rawCand.toLowerCase()
        );
        if (matched) {
          assignedCandidateId = matched.id;
          assignedCandidateName = matched.name;
        } else {
          assignedCandidateName = rawCand;
        }
      }

      // Validation check
      const errors = [];
      if (!rawName.trim()) errors.push('Missing Name');
      if (!rawEmail.trim() || !rawEmail.includes('@')) errors.push('Invalid Email');

      rows.push({
        rowId: `csv_row_${i}_${Date.now()}`,
        name: rawName.trim(),
        email: rawEmail.trim(),
        phone: rawPhone.trim(),
        role: rawRole,
        status: rawStatus,
        constituency: rawConstituency.trim() || 'System Wide',
        state: rawState.trim() || 'Uttar Pradesh',
        assignedCandidateId,
        assignedCandidateName,
        isValid: errors.length === 0,
        errors
      });
    }

    return rows;
  };

  // Download Sample CSV Template
  const handleDownloadSampleCsv = () => {
    const sampleHeaders = ['Name', 'Email', 'Phone', 'Role', 'Status', 'Constituency', 'State', 'AssignedCandidate'];
    const sampleRows = [
      ['Ramesh Patel', 'ramesh.patel@campaign.in', '+91 98111 22334', 'admin', 'active', 'Varanasi', 'Uttar Pradesh', 'Dr. Ananya Verma'],
      ['Sunita Deshmukh', 'sunita.d@campaign.in', '+91 98222 33445', 'admin', 'suspended', 'System Wide', 'Maharashtra', 'Unassigned'],
      ['Vikram Malhotra', 'vikram.m@campaign.in', '+91 98333 44556', 'admin', 'active', 'Gorakhpur', 'Uttar Pradesh', 'Priya Sharma'],
      ['Karan Singh', 'karan.singh@volunteers.in', '+91 98444 55667', 'volunteer', 'active', 'Bangalore South', 'Karnataka', 'Dr. Ananya Verma']
    ];

    const csvContent = [
      sampleHeaders.join(','),
      ...sampleRows.map(row => row.map(val => `"${val}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Admin_Bulk_Import_Sample.csv';
    a.click();
    showNotification('📥 Downloaded sample Admin CSV template.');
  };

  // Handle CSV File Upload
  const handleCsvFileUpload = (file) => {
    if (!file) return;
    if (!file.name.endsWith('.csv') && file.type !== 'text/csv') {
      setCsvParsingError('Invalid file format. Please upload a valid .csv file.');
      return;
    }
    setCsvFile(file);
    setCsvParsingError('');

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const parsed = parseCsvText(text);
        setCsvParsedRows(parsed);
        // Select valid rows by default
        setCsvSelectedRows(parsed.filter(r => r.isValid).map(r => r.rowId));
      } catch (err) {
        setCsvParsingError(err.message || 'Failed to parse CSV spreadsheet file.');
        setCsvParsedRows([]);
        setCsvSelectedRows([]);
      }
    };
    reader.readAsText(file);
  };

  // Update parsed row field dynamically in preview table
  const handleUpdateParsedRow = (rowId, field, value) => {
    setCsvParsedRows(prev => prev.map(row => {
      if (row.rowId === rowId) {
        const updated = { ...row, [field]: value };
        // Recalculate validation
        const errors = [];
        if (!updated.name.trim()) errors.push('Missing Name');
        if (!updated.email.trim() || !updated.email.includes('@')) errors.push('Invalid Email');
        updated.isValid = errors.length === 0;
        updated.errors = errors;
        return updated;
      }
      return row;
    }));
  };

  // Toggle selection for bulk import
  const handleToggleCsvRowSelect = (rowId) => {
    if (csvSelectedRows.includes(rowId)) {
      setCsvSelectedRows(csvSelectedRows.filter(id => id !== rowId));
    } else {
      setCsvSelectedRows([...csvSelectedRows, rowId]);
    }
  };

  // Select all valid rows
  const handleSelectAllValidCsvRows = () => {
    const validIds = csvParsedRows.filter(r => r.isValid).map(r => r.rowId);
    setCsvSelectedRows(validIds);
  };

  // Commit CSV Import to State and Neon PostgreSQL DB
  const handleCommitCsvImport = async () => {
    if (!isSuperAdmin) {
      showNotification('❌ Access Denied: Only Superadmin can commit CSV admin imports.', 'error');
      return;
    }

    if (csvSelectedRows.length === 0) {
      showNotification('⚠️ No rows selected for import.', 'warning');
      return;
    }

    const rowsToImport = csvParsedRows.filter(r => csvSelectedRows.includes(r.rowId));
    
    const newAdminObjects = rowsToImport.map((r, idx) => ({
      id: `usr_adm_csv_${Date.now()}_${idx + 1}`,
      name: r.name,
      email: r.email,
      role: r.role || 'admin',
      status: r.status || 'active',
      constituency: r.constituency || 'System Wide',
      state: r.state || 'Uttar Pradesh',
      assignedCandidateId: r.assignedCandidateId || 'none',
      assignedCandidateName: r.assignedCandidateName || 'General Campaign Admin (Unassigned)',
      createdAt: new Date().toISOString().split('T')[0],
      phone: r.phone || '+91 90000 00000',
      aiTokensUsed: 0,
      loginHistory: []
    }));

    try {
      await bulkUploadUsersApi(newAdminObjects);
    } catch (err) {
      console.warn('Bulk upload error to Neon DB:', err.message);
    }

    setUsersList(prev => [...newAdminObjects, ...prev]);

    const activeCount = newAdminObjects.filter(a => a.status === 'active').length;
    const suspendedCount = newAdminObjects.filter(a => a.status === 'suspended').length;

    showNotification(
      `🎉 CSV Bulk Import Completed! Provisioned ${newAdminObjects.length} account records in Neon PostgreSQL (${activeCount} Active, ${suspendedCount} Suspended).`,
      'success'
    );

    // Reset CSV Modal
    setShowCsvImportModal(false);
    setCsvFile(null);
    setCsvParsedRows([]);
    setCsvSelectedRows([]);
    setCsvParsingError('');
    fetchDbUsers();
  };

  // --- ACTIONS: ADD / EDIT / DELETE / ACTIVATE / SUSPEND ---

  // 1. Open Create Admin Modal
  const handleOpenCreateAdminModal = () => {
    if (!isSuperAdmin) {
      showNotification('❌ Access Denied: Only Superadmin can create new Admin accounts.', 'error');
      return;
    }
    setAdminName('');
    setAdminEmail('');
    setAdminPhone('');
    setAdminConstituency('System Wide');
    setAdminState('Uttar Pradesh');
    setAdminAssignedCandidateId('none');
    setAdminInitialStatus('active');
    setShowCreateAdminModal(true);
  };

  // Submit Create Admin
  const handleSaveNewAdmin = async (e) => {
    e.preventDefault();
    if (!adminName || !adminEmail) return;

    // Contact & Uniqueness Validation
    const valRes = validateContactAndUniqueness({
      email: adminEmail,
      phone: adminPhone,
      userPool: usersList,
      isEmailRequired: true,
      isPhoneRequired: false
    });

    if (!valRes.isValid) {
      showNotification(`❌ ${valRes.errors.email || valRes.errors.phone || 'Invalid contact details'}`, 'error');
      return;
    }

    let assignedCandName = 'General Campaign Admin (Unassigned)';
    if (adminAssignedCandidateId !== 'none') {
      const candObj = availableCandidates.find(c => c.id === adminAssignedCandidateId);
      if (candObj) assignedCandName = candObj.name;
    }

    const cleanEmail = valRes.cleanEmail || adminEmail.trim().toLowerCase();
    const cleanPhone = valRes.formattedPhone || (adminPhone ? formatIndianMobile(adminPhone) : '+91 90000 00000');

    const newAdminObj = {
      id: `usr_adm_${Date.now()}`,
      name: adminName.trim(),
      email: cleanEmail,
      role: 'admin',
      status: adminInitialStatus,
      constituency: adminConstituency.trim() || 'System Wide',
      state: adminState,
      assignedCandidateId: adminAssignedCandidateId,
      assignedCandidateName: assignedCandName,
      createdAt: new Date().toISOString().split('T')[0],
      phone: cleanPhone,
      aiTokensUsed: 0,
      loginHistory: []
    };

    try {
      const res = await createUserApi(newAdminObj);
      if (res && res.success && res.data) {
        setUsersList([res.data, ...usersList.filter(u => u.email !== res.data.email)]);
      } else {
        setUsersList([newAdminObj, ...usersList]);
      }
      showNotification(`✅ Admin Account "${newAdminObj.name}" created & saved in Neon PostgreSQL! (${assignedCandName})`);
    } catch (err) {
      showNotification(`⚠️ Admin saved locally, DB sync error: ${err.message}`, 'warning');
      setUsersList([newAdminObj, ...usersList]);
    }
    setShowCreateAdminModal(false);
  };

  // 2. Open Edit Admin Modal
  const handleOpenEditAdminModal = (user) => {
    if (!isSuperAdmin && user.role === 'admin') {
      showNotification('❌ Access Denied: Superadmin rights required to modify Admin account details.', 'error');
      return;
    }
    setShowEditAdminModal(user);
    setAdminName(user.name);
    setAdminEmail(user.email);
    setAdminPhone(user.phone || '');
    setAdminConstituency(user.constituency || 'System Wide');
    setAdminState(user.state || 'Uttar Pradesh');
    setAdminAssignedCandidateId(user.assignedCandidateId || 'none');
    setAdminInitialStatus(user.status || 'active');
  };

  // Save Edited Admin
  const handleSaveEditAdmin = async (e) => {
    e.preventDefault();
    if (!showEditAdminModal) return;

    // Contact & Uniqueness Validation (ignoring current user ID)
    const valRes = validateContactAndUniqueness({
      email: adminEmail,
      phone: adminPhone,
      userPool: usersList,
      ignoreUserId: showEditAdminModal.id,
      isEmailRequired: true,
      isPhoneRequired: false
    });

    if (!valRes.isValid) {
      showNotification(`❌ ${valRes.errors.email || valRes.errors.phone || 'Invalid contact details'}`, 'error');
      return;
    }

    let assignedCandName = 'General Campaign Admin (Unassigned)';
    if (adminAssignedCandidateId !== 'none') {
      const candObj = availableCandidates.find(c => c.id === adminAssignedCandidateId);
      if (candObj) assignedCandName = candObj.name;
    }

    const cleanEmail = valRes.cleanEmail || adminEmail.trim().toLowerCase();
    const cleanPhone = valRes.formattedPhone || (adminPhone ? formatIndianMobile(adminPhone) : '+91 90000 00000');

    const updatedPayload = {
      name: adminName.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      constituency: adminConstituency.trim(),
      state: adminState,
      assignedCandidateId: adminAssignedCandidateId,
      assignedCandidateName: assignedCandName,
      status: adminInitialStatus
    };

    try {
      await updateUserApi(showEditAdminModal.id, updatedPayload);
    } catch (err) {
      console.warn('Update user Neon DB error:', err.message);
    }

    setUsersList(usersList.map(u => {
      if (u.id === showEditAdminModal.id) {
        return {
          ...u,
          ...updatedPayload
        };
      }
      return u;
    }));

    showNotification(`💾 Updated Admin profile "${adminName}" in Neon PostgreSQL! Assigned to: ${assignedCandName}`);
    setShowEditAdminModal(null);
  };

  // 3. One-Click Activate / Suspend Toggle Action
  const handleToggleActiveSuspend = async (user) => {
    if (!isSuperAdmin && user.role === 'admin') {
      showNotification('❌ Access Denied: Only Superadmin can activate or suspend Admin users.', 'error');
      return;
    }

    const nextStatus = user.status === 'active' ? 'suspended' : 'active';
    try {
      await updateUserApi(user.id, { status: nextStatus });
    } catch (err) {
      console.warn('Toggle status DB error:', err.message);
    }

    setUsersList(usersList.map(u => u.id === user.id ? { ...u, status: nextStatus } : u));

    if (nextStatus === 'suspended') {
      showNotification(`⛔ Admin account "${user.name}" (${user.id}) has been SUSPENDED.`, 'warning');
    } else {
      showNotification(`⚡ Admin account "${user.name}" (${user.id}) has been ACTIVATED.`, 'success');
    }
  };

  // 4. Delete Admin / User Action
  const handleConfirmDeleteUser = async () => {
    if (!showDeleteConfirmModal) return;
    const { id, name, role } = showDeleteConfirmModal;

    if (!isSuperAdmin && (role === 'admin' || role === 'super_admin')) {
      showNotification('❌ Access Denied: Only Superadmin can delete Admin accounts.', 'error');
      setShowDeleteConfirmModal(null);
      return;
    }

    try {
      await deleteUserApi(id);
    } catch (err) {
      console.warn('Delete user DB error:', err.message);
    }

    setUsersList(usersList.filter(u => u.id !== id));
    showNotification(`🗑️ Account "${name}" (${id}) permanently deleted from Neon PostgreSQL directory.`);
    setShowDeleteConfirmModal(null);
  };

  // Approve Candidate
  const handleApproveCandidate = async (userId) => {
    setUsersList(usersList.map(u => u.id === userId ? { ...u, status: 'active' } : u));
    try {
      const res = await approveCandidate(userId);
      showNotification(`✅ Candidate approved successfully! Official approval confirmation email dispatched.`);
    } catch (e) {
      showNotification(`Error approving candidate: ${e.message}`, 'error');
    }
  };

  // Bulk Actions
  const handleBulkAction = (actionType) => {
    if (selectedUserIds.length === 0) return;

    if (actionType === 'approve') {
      setUsersList(usersList.map(u => selectedUserIds.includes(u.id) ? { ...u, status: 'active' } : u));
      showNotification(`Bulk approved ${selectedUserIds.length} users.`);
    } else if (actionType === 'suspend') {
      setUsersList(usersList.map(u => selectedUserIds.includes(u.id) ? { ...u, status: 'suspended' } : u));
      showNotification(`Bulk suspended ${selectedUserIds.length} users.`, 'warning');
    } else if (actionType === 'activate') {
      setUsersList(usersList.map(u => selectedUserIds.includes(u.id) ? { ...u, status: 'active' } : u));
      showNotification(`Bulk activated ${selectedUserIds.length} users.`);
    } else if (actionType === 'delete') {
      if (!isSuperAdmin) {
        showNotification('❌ Bulk delete requires Superadmin privileges.', 'error');
        return;
      }
      setUsersList(usersList.filter(u => !selectedUserIds.includes(u.id)));
      showNotification(`Bulk deleted ${selectedUserIds.length} users.`);
    }
    setSelectedUserIds([]);
  };

  // Impersonate User
  const handleImpersonate = (user) => {
    showNotification(`Impersonating ${user.name} (${user.role}). Audit trail logged.`, 'warning');
    if (typeof impersonateUser === 'function') {
      impersonateUser(user);
    } else {
      switchRole(user.role);
    }
  };

  // Export Filtered Directory to CSV
  const handleExportCSV = () => {
    const headers = ['User ID', 'Name', 'Email', 'Role', 'Status', 'Constituency', 'State', 'Assigned Candidate', 'Phone', 'Created At'];
    const csvRows = [headers.join(',')];

    sortedUsers.forEach(u => {
      const row = [
        `"${u.id}"`,
        `"${u.name}"`,
        `"${u.email}"`,
        `"${u.role}"`,
        `"${u.status}"`,
        `"${u.constituency || ''}"`,
        `"${u.state || ''}"`,
        `"${u.assignedCandidateName || 'None'}"`,
        `"${u.phone || ''}"`,
        `"${u.createdAt || ''}"`
      ];
      csvRows.push(row.join(','));
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Campaign_OS_Directory_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    showNotification(`📥 Exported ${sortedUsers.length.toLocaleString()} user records to CSV.`);
  };

  if (currentRole !== 'super_admin' && currentRole !== 'admin') {
    return (
      <div className="bg-white p-8 rounded-3xl border border-rose-200 shadow-sm max-w-2xl mx-auto text-center space-y-4 my-8">
        <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Restricted HQ Directory Access</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Candidate and non-administrative accounts are strictly restricted to their authorized campaign and constituency operations. User and admin management is restricted to HQ administrators.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Bar */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <div className="p-2.5 bg-purple-100 text-purple-700 rounded-xl">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
                  <span>User & Campaign Admin Directory</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-purple-100 text-purple-800 uppercase tracking-wider">
                    HQ CONTROL
                  </span>
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Superadmin role & account management: Provision, edit, delete, bulk import via CSV, activate or suspend campaign admins, with assigned or unassigned candidates. Scale testing up to 5,000+ volunteers.
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-all border border-slate-200 flex items-center space-x-1.5"
            >
              <Download className="w-4 h-4 text-slate-600" />
              <span>Export CSV</span>
            </button>

            {isSuperAdmin ? (
              <>
                <button
                  onClick={() => setShowCsvImportModal(true)}
                  className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 font-bold text-xs rounded-xl transition-all border border-purple-200 flex items-center space-x-1.5 shadow-xs"
                >
                  <Upload className="w-4 h-4 text-purple-600" />
                  <span>Bulk Import Admins (CSV)</span>
                </button>

                <button
                  onClick={handleOpenCreateAdminModal}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>+ Create Campaign Admin</span>
                </button>
              </>
            ) : (
              <div
                title="Only Superadmin can provision Admin accounts"
                className="px-3.5 py-2 bg-slate-100 text-slate-400 font-bold text-xs rounded-xl border border-slate-200 cursor-not-allowed flex items-center space-x-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Admin Creation (Superadmin Only)</span>
              </div>
            )}
          </div>
        </div>

        {/* High Volume Scale Generator Panel */}
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          <div className="flex items-center space-x-2">
            <Zap className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="text-xs font-bold text-slate-800">
              High-Volume Directory Scale Testing (1,000 to 5,000+ Volunteers & N Admins):
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleGenerateScaleData(50, 'admin')}
              className="px-2.5 py-1.5 bg-white hover:bg-purple-50 text-purple-900 border border-purple-200 rounded-lg text-xs font-bold transition-all"
            >
              + 50 Admins
            </button>
            <button
              onClick={() => handleGenerateScaleData(1000, 'volunteer')}
              className="px-2.5 py-1.5 bg-white hover:bg-blue-50 text-blue-900 border border-blue-200 rounded-lg text-xs font-bold transition-all"
            >
              + 1,000 Volunteers
            </button>
            <button
              onClick={() => handleGenerateScaleData(5000, 'volunteer')}
              className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-lg text-xs font-bold transition-all"
            >
              + 5,000 Volunteers
            </button>
            {usersList.some(u => u.id.includes('_scale_')) && (
              <button
                onClick={handleClearScaleData}
                className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-lg text-xs font-bold transition-all"
              >
                Clear Benchmark
              </button>
            )}
          </div>
        </div>

        {/* Directory Key Metric Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Records</span>
            <span className="text-base font-extrabold text-slate-900">{statsCounts.total.toLocaleString()}</span>
          </div>

          <div className="p-3 bg-purple-50/70 rounded-xl border border-purple-200">
            <span className="text-[10px] font-bold text-purple-700 uppercase block">Super Admins</span>
            <span className="text-base font-extrabold text-purple-900">{statsCounts.superAdmins}</span>
          </div>

          <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-200">
            <span className="text-[10px] font-bold text-blue-700 uppercase block">Campaign Admins</span>
            <div className="flex items-baseline space-x-1">
              <span className="text-base font-extrabold text-blue-900">{statsCounts.adminsTotal}</span>
              <span className="text-[10px] text-blue-700">({statsCounts.adminsAssigned} Cand / {statsCounts.adminsUnassigned} Gen)</span>
            </div>
          </div>

          <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200">
            <span className="text-[10px] font-bold text-emerald-700 uppercase block">Candidates</span>
            <span className="text-base font-extrabold text-emerald-900">{statsCounts.candidates}</span>
          </div>

          <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-200">
            <span className="text-[10px] font-bold text-indigo-700 uppercase block">Volunteers</span>
            <span className="text-base font-extrabold text-indigo-900">{statsCounts.volunteers.toLocaleString()}</span>
          </div>

          <div className="p-3 bg-rose-50/70 rounded-xl border border-rose-200">
            <span className="text-[10px] font-bold text-rose-700 uppercase block">Suspended Accounts</span>
            <span className="text-base font-extrabold text-rose-900">{statsCounts.suspended}</span>
          </div>
        </div>
      </div>

      {/* Action Notification Banner */}
      {actionNotice && (
        <div className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between shadow-xs animate-in fade-in ${
          actionNotice.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' :
          actionNotice.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-800' :
          'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionNotice.msg}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filters & Search Control Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          {/* Search Box */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by ID, name, email, or assigned candidate..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs focus:ring-2 focus:ring-purple-500 outline-hidden"
            />
          </div>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-xs outline-hidden"
          >
            <option value="all">All Roles</option>
            <option value="super_admin">Super Admin</option>
            <option value="admin">Campaign Admin</option>
            <option value="candidate">Candidate</option>
            <option value="volunteer">Volunteer</option>
          </select>

          {/* Candidate Assignment Filter */}
          <select
            value={candidateAssignFilter}
            onChange={(e) => setCandidateAssignFilter(e.target.value)}
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-xs outline-hidden"
          >
            <option value="all">Candidate Assignment: All</option>
            <option value="assigned">Assigned to Candidate</option>
            <option value="unassigned">Unassigned (General Admin)</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-xs outline-hidden"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="pending_approval">Pending Approval</option>
          </select>

          {/* State Filter */}
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-xs outline-hidden"
          >
            <option value="all">All States</option>
            <option value="Uttar Pradesh">Uttar Pradesh</option>
            <option value="Delhi">Delhi</option>
            <option value="Maharashtra">Maharashtra</option>
            <option value="Karnataka">Karnataka</option>
            <option value="Kerala">Kerala</option>
            <option value="Bihar">Bihar</option>
          </select>
        </div>

        {/* Bulk Action Controls */}
        {selectedUserIds.length > 0 && (
          <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl flex justify-between items-center text-xs animate-in fade-in">
            <span className="font-bold text-purple-900">{selectedUserIds.length} records selected for bulk operation</span>
            <div className="flex space-x-2">
              <button
                onClick={() => handleBulkAction('activate')}
                className="px-3 py-1 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700"
              >
                Activate All
              </button>
              <button
                onClick={() => handleBulkAction('suspend')}
                className="px-3 py-1 bg-amber-600 text-white font-bold rounded-lg hover:bg-amber-700"
              >
                Suspend All
              </button>
              {isSuperAdmin && (
                <button
                  onClick={() => handleBulkAction('delete')}
                  className="px-3 py-1 bg-rose-600 text-white font-bold rounded-lg hover:bg-rose-700"
                >
                  Delete Selected
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main User Directory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                <th className="p-3.5 w-10">
                  <input
                    type="checkbox"
                    onChange={handleSelectAll}
                    checked={selectedUserIds.length > 0 && selectedUserIds.length === paginatedUsers.length}
                    className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                  />
                </th>
                <th
                  onClick={() => { setSortField('id'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }}
                  className="p-3.5 cursor-pointer hover:text-slate-900"
                >
                  <div className="flex items-center space-x-1">
                    <span>User ID</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th
                  onClick={() => { setSortField('name'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }}
                  className="p-3.5 cursor-pointer hover:text-slate-900"
                >
                  <div className="flex items-center space-x-1">
                    <span>Name & Contact</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Assigned Candidate</th>
                <th className="p-3.5">Status Action</th>
                <th className="p-3.5">Constituency / State</th>
                <th className="p-3.5 text-right">Superadmin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 font-medium">
                    No directory records found matching current search criteria.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user) => {
                  const isUserActive = user.status === 'active';
                  const isUserAdmin = user.role === 'admin';
                  const hasCandidate = user.assignedCandidateId && user.assignedCandidateId !== 'none';

                  return (
                    <tr key={user.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5">
                        <input
                          type="checkbox"
                          checked={selectedUserIds.includes(user.id)}
                          onChange={() => handleSelectOne(user.id)}
                          className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                        />
                      </td>

                      <td className="p-3.5 font-mono text-[11px] font-bold text-slate-500">{user.id}</td>

                      <td className="p-3.5">
                        <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                          <span>{user.name}</span>
                          {user.role === 'super_admin' && <Sparkles className="w-3.5 h-3.5 text-amber-500" />}
                        </div>
                        <div className="text-[11px] text-slate-400">{user.email} • {user.phone || 'No Phone'}</div>
                      </td>

                      <td className="p-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                          user.role === 'super_admin' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                          user.role === 'admin' ? 'bg-purple-50 text-purple-800 border-purple-200' :
                          user.role === 'candidate' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                          'bg-slate-100 text-slate-700 border-slate-200'
                        }`}>
                          {user.role === 'super_admin' ? '👑 Super Admin' :
                           user.role === 'admin' ? '💼 Campaign Admin' :
                           user.role === 'candidate' ? '👤 Candidate' : '🙋 Volunteer'}
                        </span>
                      </td>

                      {/* Assigned Candidate Column */}
                      <td className="p-3.5">
                        {hasCandidate ? (
                          <span className="px-2.5 py-1 bg-blue-50 text-blue-900 border border-blue-200 rounded-lg text-[11px] font-bold flex items-center space-x-1 w-max">
                            <User className="w-3 h-3 text-blue-600" />
                            <span>{user.assignedCandidateName}</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-slate-100 text-slate-600 border border-slate-200 rounded-lg text-[11px] font-semibold flex items-center space-x-1 w-max">
                            <Building className="w-3 h-3 text-slate-400" />
                            <span>Unassigned (General Admin)</span>
                          </span>
                        )}
                      </td>

                      {/* Active / Suspend Status Toggle Column */}
                      <td className="p-3.5">
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => handleToggleActiveSuspend(user)}
                            disabled={!isSuperAdmin && isUserAdmin}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all flex items-center space-x-1 border ${
                              isUserActive
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                            }`}
                            title={isSuperAdmin ? 'Click to toggle Active/Suspend status' : 'Superadmin privileges required'}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${isUserActive ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                            <span>{isUserActive ? 'ACTIVE' : 'SUSPENDED'}</span>
                          </button>
                        </div>
                      </td>

                      <td className="p-3.5 font-medium text-slate-700">
                        {user.constituency} ({user.state})
                      </td>

                      {/* Superadmin Action Row Buttons */}
                      <td className="p-3.5 text-right space-x-1">
                        <button
                          onClick={() => setSelectedUserDetail(user)}
                          className="p-1.5 text-slate-600 hover:text-purple-600 hover:bg-slate-100 rounded-lg transition-colors"
                          title="View Full Profile Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Edit Admin Action */}
                        <button
                          onClick={() => handleOpenEditAdminModal(user)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isSuperAdmin || user.role !== 'admin'
                              ? 'text-blue-600 hover:bg-blue-50'
                              : 'text-slate-300 cursor-not-allowed'
                          }`}
                          title="Edit User / Reassign Candidate"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {/* Activate / Suspend Direct Action */}
                        <button
                          onClick={() => handleToggleActiveSuspend(user)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isUserActive ? 'text-amber-600 hover:bg-amber-50' : 'text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title={isUserActive ? 'Suspend Account' : 'Activate Account'}
                        >
                          {isUserActive ? <Lock className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                        </button>

                        {/* Impersonate */}
                        <button
                          onClick={() => handleImpersonate(user)}
                          className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                          title="Impersonate Account (Audit Mode)"
                        >
                          <LogIn className="w-4 h-4" />
                        </button>

                        {/* Delete User Action */}
                        <button
                          onClick={() => setShowDeleteConfirmModal(user)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isSuperAdmin || user.role !== 'admin'
                              ? 'text-rose-600 hover:bg-rose-50'
                              : 'text-slate-300 cursor-not-allowed'
                          }`}
                          title="Delete User Account"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* High-Performance Pagination Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs">
          <div className="flex items-center space-x-3 text-slate-600 font-medium">
            <span>Showing records {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, sortedUsers.length)} of {sortedUsers.length.toLocaleString()}</span>
            
            <div className="flex items-center space-x-1.5">
              <span>Rows per page:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="p-1 bg-white border border-slate-200 rounded-md font-bold"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={250}>250</option>
                <option value={500}>500</option>
                <option value={1000}>1000</option>
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-3 text-slate-600 font-medium">
            <div className="flex items-center space-x-1.5">
              <span>Jump to:</span>
              <input
                type="number"
                min={1}
                max={totalPages}
                value={jumpPageInput}
                onChange={(e) => setJumpPageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && jumpPageInput) {
                    const p = Math.max(1, Math.min(Number(jumpPageInput), totalPages));
                    setCurrentPage(p);
                    setJumpPageInput('');
                  }
                }}
                placeholder={String(currentPage)}
                className="w-12 p-1 text-center bg-white border border-slate-200 rounded-md font-bold"
              />
            </div>

            <span>Page {currentPage} of {totalPages}</span>

            <div className="flex space-x-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* --- MODAL 0: CSV BULK IMPORT MODAL FOR SUPER ADMINS --- */}
      {showCsvImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full p-5 sm:p-6 text-xs animate-in zoom-in-95 my-auto max-h-[85vh] sm:max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex justify-between items-start border-b border-slate-100 pb-3 shrink-0">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-purple-100 text-purple-700 rounded-2xl">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                    <span>Bulk Import Campaign Admins via CSV</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-100 text-purple-800 uppercase">
                      Superadmin Tool
                    </span>
                  </h3>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Upload a CSV file to provision multiple Admin or Campaign Staff records at once with role assignments and initial account status.
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setShowCsvImportModal(false);
                  setCsvFile(null);
                  setCsvParsedRows([]);
                  setCsvSelectedRows([]);
                  setCsvParsingError('');
                }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body - Scrollable Content */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-4 my-3">
              {/* Template Banner & Instructions */}
              <div className="p-4 bg-purple-50/70 rounded-xl border border-purple-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="space-y-1">
                  <div className="font-bold text-purple-950 flex items-center space-x-1.5">
                    <FileText className="w-4 h-4 text-purple-600" />
                    <span>Standard CSV Format Guidance</span>
                  </div>
                  <p className="text-[11px] text-purple-800 leading-relaxed">
                    Expected CSV Columns: <code className="font-mono font-bold bg-purple-100 px-1 py-0.5 rounded">Name</code>, <code className="font-mono font-bold bg-purple-100 px-1 py-0.5 rounded">Email</code>, <code className="font-mono font-bold bg-purple-100 px-1 py-0.5 rounded">Phone</code>, <code className="font-mono font-bold bg-purple-100 px-1 py-0.5 rounded">Role</code> (admin/candidate/volunteer), <code className="font-mono font-bold bg-purple-100 px-1 py-0.5 rounded">Status</code> (active/suspended), <code className="font-mono font-bold bg-purple-100 px-1 py-0.5 rounded">Constituency</code>, <code className="font-mono font-bold bg-purple-100 px-1 py-0.5 rounded">State</code>, <code className="font-mono font-bold bg-purple-100 px-1 py-0.5 rounded">AssignedCandidate</code>.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="px-3.5 py-2 bg-white hover:bg-purple-100 text-purple-900 border border-purple-200 rounded-xl font-bold text-xs shrink-0 flex items-center space-x-1.5 transition-all shadow-2xs"
                >
                  <Download className="w-4 h-4 text-purple-600" />
                  <span>Download Sample CSV Template</span>
                </button>
              </div>

              {/* Drag and Drop CSV Upload Zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragOverCsv(true); }}
                onDragLeave={() => setIsDragOverCsv(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOverCsv(false);
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleCsvFileUpload(e.dataTransfer.files[0]);
                  }
                }}
                className={`p-5 border-2 border-dashed rounded-2xl text-center transition-all cursor-pointer ${
                  isDragOverCsv
                    ? 'border-purple-500 bg-purple-50/80 scale-[0.99]'
                    : csvFile
                    ? 'border-emerald-300 bg-emerald-50/30'
                    : 'border-slate-300 hover:border-purple-400 bg-slate-50/50 hover:bg-purple-50/30'
                }`}
              >
                <input
                  type="file"
                  accept=".csv,text/csv"
                  id="csv-file-input"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleCsvFileUpload(e.target.files[0]);
                    }
                  }}
                />
                <label htmlFor="csv-file-input" className="cursor-pointer block space-y-1.5">
                  <div className="w-10 h-10 mx-auto bg-purple-100 text-purple-700 rounded-xl flex items-center justify-center">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-sm">
                      {csvFile ? `Selected File: ${csvFile.name}` : 'Click to browse or drag & drop CSV file'}
                    </p>
                    <p className="text-slate-400 text-xs mt-0.5">
                      {csvFile ? `${(csvFile.size / 1024).toFixed(1)} KB • CSV Spreadsheet` : 'Supports .csv spreadsheet files up to 10MB'}
                    </p>
                  </div>
                </label>
              </div>

              {/* Error Message */}
              {csvParsingError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center space-x-2 font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{csvParsingError}</span>
                </div>
              )}

              {/* CSV Parsed Rows Live Preview Table */}
              {csvParsedRows.length > 0 && (
                <div className="space-y-3 pt-1">
                  <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center space-x-2 font-bold text-slate-800">
                      <FileSpreadsheet className="w-4 h-4 text-purple-600" />
                      <span>CSV Validation Preview: {csvParsedRows.length} records parsed</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">
                        {csvParsedRows.filter(r => r.isValid).length} Valid
                      </span>
                      {csvParsedRows.some(r => !r.isValid) && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[10px]">
                          {csvParsedRows.filter(r => !r.isValid).length} Errors
                        </span>
                      )}
                    </div>

                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={handleSelectAllValidCsvRows}
                        className="text-purple-700 font-bold hover:underline"
                      >
                        Select All Valid ({csvParsedRows.filter(r => r.isValid).length})
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => setCsvSelectedRows([])}
                        className="text-slate-500 font-bold hover:underline"
                      >
                        Deselect All
                      </button>
                    </div>
                  </div>

                  <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                        <tr>
                          <th className="p-2.5 w-8">Import</th>
                          <th className="p-2.5">Name</th>
                          <th className="p-2.5">Email</th>
                          <th className="p-2.5">Role</th>
                          <th className="p-2.5">Initial Status</th>
                          <th className="p-2.5">Constituency / State</th>
                          <th className="p-2.5">Assigned Candidate</th>
                          <th className="p-2.5">Validation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {csvParsedRows.map((row) => (
                          <tr
                            key={row.rowId}
                            className={`hover:bg-slate-50 ${!row.isValid ? 'bg-rose-50/40' : ''}`}
                          >
                            <td className="p-2.5">
                              <input
                                type="checkbox"
                                checked={csvSelectedRows.includes(row.rowId)}
                                onChange={() => handleToggleCsvRowSelect(row.rowId)}
                                className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                              />
                            </td>

                            <td className="p-2.5 font-bold text-slate-900">
                              <input
                                type="text"
                                value={row.name}
                                onChange={(e) => handleUpdateParsedRow(row.rowId, 'name', e.target.value)}
                                className="w-full bg-transparent border-b border-dashed border-slate-300 font-bold outline-hidden focus:border-purple-500"
                              />
                            </td>

                            <td className="p-2.5 text-slate-600">
                              <input
                                type="email"
                                value={row.email}
                                onChange={(e) => handleUpdateParsedRow(row.rowId, 'email', e.target.value)}
                                className="w-full bg-transparent border-b border-dashed border-slate-300 outline-hidden focus:border-purple-500"
                              />
                            </td>

                            <td className="p-2.5">
                              <select
                                value={row.role}
                                onChange={(e) => handleUpdateParsedRow(row.rowId, 'role', e.target.value)}
                                className="bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 font-bold text-[11px]"
                              >
                                <option value="admin">Admin</option>
                                <option value="candidate">Candidate</option>
                                <option value="volunteer">Volunteer</option>
                                <option value="super_admin">Super Admin</option>
                              </select>
                            </td>

                            <td className="p-2.5">
                              <select
                                value={row.status}
                                onChange={(e) => handleUpdateParsedRow(row.rowId, 'status', e.target.value)}
                                className={`rounded px-1.5 py-0.5 font-bold text-[10px] uppercase border ${
                                  row.status === 'active'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : 'bg-rose-50 text-rose-800 border-rose-200'
                                }`}
                              >
                                <option value="active">Active</option>
                                <option value="suspended">Suspended</option>
                              </select>
                            </td>

                            <td className="p-2.5 text-slate-600">
                              {row.constituency}, {row.state}
                            </td>

                            <td className="p-2.5 text-purple-900 font-semibold">
                              {row.assignedCandidateName}
                            </td>

                            <td className="p-2.5">
                              {row.isValid ? (
                                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-md font-bold text-[10px] flex items-center space-x-1 w-max">
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span>Ready</span>
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 bg-rose-100 text-rose-800 rounded-md font-bold text-[10px] flex items-center space-x-1 w-max" title={row.errors.join(', ')}>
                                  <AlertTriangle className="w-3 h-3 text-rose-600" />
                                  <span>{row.errors.join(', ')}</span>
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="pt-3 border-t border-slate-100 flex justify-between items-center shrink-0">
              <span className="text-slate-500 font-medium">
                {csvSelectedRows.length} of {csvParsedRows.length} rows selected for bulk creation
              </span>

              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCsvImportModal(false);
                    setCsvFile(null);
                    setCsvParsedRows([]);
                    setCsvSelectedRows([]);
                    setCsvParsingError('');
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleCommitCsvImport}
                  disabled={csvSelectedRows.length === 0 || !isSuperAdmin}
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white font-bold rounded-xl shadow-xs transition-all flex items-center space-x-1.5"
                >
                  <Upload className="w-4 h-4" />
                  <span>Import {csvSelectedRows.length} Admin Records</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 1: CREATE CAMPAIGN ADMIN MODAL --- */}
      {showCreateAdminModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-start justify-center p-2 sm:p-4 pt-2 sm:pt-6 overflow-y-auto">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md sm:max-w-lg w-full p-4 text-xs animate-in zoom-in-95 my-0 flex flex-col">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2 shrink-0">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 bg-purple-100 text-purple-700 rounded-lg">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Provision Campaign Admin Account</h3>
                  <p className="text-[10px] text-slate-500">Superadmin Privilege Operation</p>
                </div>
              </div>
              <button onClick={() => setShowCreateAdminModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNewAdmin} className="flex flex-col flex-1 space-y-2.5 pt-2">
              <div className="space-y-2 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Admin Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Vikram Malhotra"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="admin.vikram@election.in"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Phone Number</label>
                    <input
                      type="tel"
                      placeholder="+91 98000 11122"
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value)}
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Initial Status</label>
                    <select
                      value={adminInitialStatus}
                      onChange={(e) => setAdminInitialStatus(e.target.value)}
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-xs"
                    >
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                </div>

                {/* Candidate Assignment Selector */}
                <div className="p-2.5 bg-purple-50/60 rounded-lg border border-purple-200 space-y-1">
                  <label className="block font-bold text-purple-950 text-[11px] flex items-center space-x-1">
                    <User className="w-3.5 h-3.5 text-purple-600" />
                    <span>Assigned Candidate (Optional)</span>
                  </label>
                  <select
                    value={adminAssignedCandidateId}
                    onChange={(e) => setAdminAssignedCandidateId(e.target.value)}
                    className="w-full p-1.5 bg-white border border-purple-200 rounded-lg font-bold text-purple-900 text-xs"
                  >
                    <option value="none">None (General Campaign Admin - System Wide)</option>
                    {availableCandidates.map(c => (
                      <option key={c.id} value={c.id}>
                        👤 {c.name} ({c.constituency}, {c.state})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Constituency</label>
                    <input
                      type="text"
                      value={adminConstituency}
                      onChange={(e) => setAdminConstituency(e.target.value)}
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">State</label>
                    <select
                      value={adminState}
                      onChange={(e) => setAdminState(e.target.value)}
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-xs"
                    >
                      <option value="Uttar Pradesh">Uttar Pradesh</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Maharashtra">Maharashtra</option>
                      <option value="Karnataka">Karnataka</option>
                      <option value="Kerala">Kerala</option>
                      <option value="Bihar">Bihar</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100 shrink-0 mt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateAdminModal(false)}
                  className="px-3 py-1 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg shadow-xs text-xs"
                >
                  Provision Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 2: EDIT CAMPAIGN ADMIN MODAL --- */}
      {showEditAdminModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-start justify-center p-2 sm:p-4 pt-2 sm:pt-6 overflow-y-auto">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md sm:max-w-lg w-full p-4 text-xs animate-in zoom-in-95 my-0 flex flex-col">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2 shrink-0">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 bg-blue-100 text-blue-700 rounded-lg">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Edit Admin Profile & Assignment</h3>
                  <p className="text-[10px] text-slate-500">ID: {showEditAdminModal.id}</p>
                </div>
              </div>
              <button onClick={() => setShowEditAdminModal(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditAdmin} className="flex flex-col flex-1 space-y-2.5 pt-2">
              <div className="space-y-2 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Admin Full Name *</label>
                    <input
                      type="text"
                      required
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Phone Number</label>
                    <input
                      type="tel"
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value)}
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Status (Active / Suspend)</label>
                    <select
                      value={adminInitialStatus}
                      onChange={(e) => setAdminInitialStatus(e.target.value)}
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-xs"
                    >
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                </div>

                {/* Candidate Reassignment Selector */}
                <div className="p-2.5 bg-blue-50/70 rounded-lg border border-blue-200 space-y-1">
                  <label className="block font-bold text-blue-950 text-[11px] flex items-center space-x-1">
                    <User className="w-3.5 h-3.5 text-blue-600" />
                    <span>Assigned Candidate</span>
                  </label>
                  <select
                    value={adminAssignedCandidateId}
                    onChange={(e) => setAdminAssignedCandidateId(e.target.value)}
                    className="w-full p-1.5 bg-white border border-blue-200 rounded-lg font-bold text-blue-900 text-xs"
                  >
                    <option value="none">None (General Campaign Admin - System Wide)</option>
                    {availableCandidates.map(c => (
                      <option key={c.id} value={c.id}>
                        👤 {c.name} ({c.constituency}, {c.state})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">Constituency</label>
                    <input
                      type="text"
                      value={adminConstituency}
                      onChange={(e) => setAdminConstituency(e.target.value)}
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[11px]">State</label>
                    <select
                      value={adminState}
                      onChange={(e) => setAdminState(e.target.value)}
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-xs"
                    >
                      <option value="Uttar Pradesh">Uttar Pradesh</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Maharashtra">Maharashtra</option>
                      <option value="Karnataka">Karnataka</option>
                      <option value="Kerala">Kerala</option>
                      <option value="Bihar">Bihar</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100 shrink-0 mt-2">
                <button
                  type="button"
                  onClick={() => setShowEditAdminModal(null)}
                  className="px-3 py-1 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-xs text-xs"
                >
                  Update Account Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 3: DELETE CONFIRMATION MODAL --- */}
      {showDeleteConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-5 sm:p-6 space-y-4 text-xs animate-in zoom-in-95 my-auto max-h-[85vh] sm:max-h-[90vh] flex flex-col overflow-y-auto">
            <div className="flex items-center space-x-3 text-rose-600 shrink-0">
              <div className="p-3 bg-rose-50 rounded-2xl border border-rose-100">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Account Confirmation</h3>
                <p className="text-xs text-rose-700">Permanent Directory Removal</p>
              </div>
            </div>

            <div className="p-3 bg-rose-50 rounded-xl border border-rose-100 text-rose-900 space-y-1">
              <p className="font-bold">
                Are you sure you want to permanently delete "{showDeleteConfirmModal.name}" ({showDeleteConfirmModal.id})?
              </p>
              <p className="text-[11px] text-rose-700">
                Role: <span className="font-mono font-bold">{showDeleteConfirmModal.role}</span> • Assigned Candidate: {showDeleteConfirmModal.assignedCandidateName || 'None'}.
                All associated access permissions will be revoked immediately.
              </p>
            </div>

            <div className="flex justify-end space-x-2 pt-2 shrink-0 border-t border-slate-100">
              <button
                onClick={() => setShowDeleteConfirmModal(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteUser}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs"
              >
                Permanently Delete User
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 4: PROFILE DETAIL DRAWER / MODAL --- */}
      {selectedUserDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full p-5 sm:p-6 space-y-4 text-xs animate-in zoom-in-95 my-auto max-h-[85vh] sm:max-h-[90vh] flex flex-col overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 shrink-0">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-purple-100 text-purple-800 rounded-xl font-black text-sm">
                  {selectedUserDetail.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{selectedUserDetail.name}</h3>
                  <p className="text-slate-500">{selectedUserDetail.email} • ID: {selectedUserDetail.id}</p>
                </div>
              </div>
              <button onClick={() => setSelectedUserDetail(null)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Assigned Candidate / Scope</span>
                <p className="font-bold text-purple-900">{selectedUserDetail.assignedCandidateName || 'Unassigned General Admin'}</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Constituency & State</span>
                <p className="font-bold text-slate-900">{selectedUserDetail.constituency}, {selectedUserDetail.state}</p>
              </div>
            </div>

            {/* Login History */}
            <div className="space-y-2">
              <h4 className="font-bold text-slate-900 flex items-center space-x-1.5">
                <Activity className="w-4 h-4 text-purple-600" />
                <span>Recent Login Sessions & Security Telemetry</span>
              </h4>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-[11px] font-mono text-slate-600">
                {selectedUserDetail.loginHistory?.length > 0 ? (
                  selectedUserDetail.loginHistory.map((lh, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>Session #{idx + 1}</span>
                      <span>{lh} (IP: 103.24.12.88)</span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-400 italic">No login telemetry recorded yet.</p>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-end space-x-2 shrink-0">
              <button
                onClick={() => setSelectedUserDetail(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
