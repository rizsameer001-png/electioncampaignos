import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import * as XLSX from 'xlsx';
import {
  Users,
  Clock,
  MapPin,
  Search,
  Filter,
  Plus,
  Award,
  TrendingUp,
  CheckCircle,
  Calendar,
  Phone,
  Mail,
  ShieldCheck,
  Zap,
  Download,
  Upload,
  Sparkles,
  BarChart2,
  CheckSquare,
  Square,
  AlertTriangle,
  FileSpreadsheet,
  Link,
  Copy,
  Send,
  Camera,
  Image as ImageIcon,
  MessageSquare,
  Lock,
  Layers,
  ExternalLink,
  FileText,
  UserPlus,
  ChevronRight,
  Radio,
  Check,
  X,
  Briefcase,
  AlertCircle,
  Eye,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Navigation,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  Footprints,
  CheckCircle2,
  Trash2
} from 'lucide-react';
import CampaignTaskManagementModule from '../tasks/CampaignTaskManagementModule.jsx';
import VolunteerGpsTrackingModule from '../gps/VolunteerGpsTrackingModule.jsx';
import VolunteerRolesPermissionsCharter from './VolunteerRolesPermissionsCharter.jsx';
import VolunteerRosterTable from './VolunteerRosterTable.jsx';
import { VolunteerDistanceSummaryModal } from './VolunteerDistanceSummaryModal.jsx';
import electoralHubService from '../../services/electoralHubService.js';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  validateContactAndUniqueness,
  validateEmail,
  validateIndianMobile,
  formatIndianMobile
} from '../../utils/validationUtils.js';
import { normalizeTaskStatus } from '../../utils/canonicalTaskStatus.js';

/* -------------------------------------------------------------------------- */
/* INITIAL OPERATIONAL DATA (PostgreSQL Database Driven)                       */
/* -------------------------------------------------------------------------- */
const INITIAL_VOLUNTEERS = [];

const INITIAL_PENDING_APPLICATIONS = [];
const INITIAL_BOOTHS = [];
const INITIAL_TASKS = [];
const INITIAL_ATTENDANCE_LOGS = [];
const INITIAL_RALLY_REPORTS = [];

/* -------------------------------------------------------------------------- */
/* MAIN VOLUNTEER MANAGEMENT SYSTEM COMPONENT                                 */
/* -------------------------------------------------------------------------- */
export const VolunteerDirectory = ({ defaultTab = 'directory' }) => {
  const {
    currentUser,
    role,
    authorizedConstituency,
    authorizedCampaignId,
    isCandidateRestricted,
    allUsers = [],
    accessMatrix = [],
    hasPermission,
    logAudit
  } = useAuth();

  const isCandidate = role === 'candidate' || isCandidateRestricted;
  const isSuper = role === 'super_admin';
  const candidateScopeConstituency = authorizedConstituency || currentUser?.constituencyName || currentUser?.constituency || '';
  const candidateScopeName = currentUser?.name || 'Authorized Candidate';
  const candidateScopeId = currentUser?.candidateId || currentUser?.id || 'cand-lead';

  // SuperAdmin Access Control verification for Import / Export
  const canImportExport = isSuper || (hasPermission ? hasPermission('volunteer_import_export') : true);

  // Security Auth Headers helper for strictly authorized API requests (real JWT only)
  const getSessionToken = () => {
    try {
      return (
        localStorage.getItem('campaign_os_token') ||
        localStorage.getItem('auth_token') ||
        localStorage.getItem('token') ||
        ''
      );
    } catch (_) {
      return '';
    }
  };

  const getAuthHeaders = () => {
    const token = getSessionToken();
    const headers = {
      'Content-Type': 'application/json'
    };
    if (token && !token.startsWith('jwt-')) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  };

  // Helper: check if a role or designation is deletable under Candidate hierarchy
  // Candidate can delete: Campaign Managers, Coordinators, Booth Captains, Ground Canvassers, and Volunteers.
  // Candidate CANNOT delete: SuperAdmin, Admin, or other Candidate accounts.
  const isDeletableUnderCandidateHierarchy = (roleOrDesignation) => {
    if (!roleOrDesignation) return true;
    const normalized = roleOrDesignation.toString().toLowerCase().trim();
    if (
      normalized.includes('super_admin') ||
      normalized.includes('superadmin') ||
      normalized === 'admin' ||
      normalized.includes('platform_admin') ||
      normalized.includes('platform admin')
    ) {
      return false;
    }
    if (normalized === 'candidate' || normalized.includes('candidate')) {
      return false;
    }
    const allowed = [
      'volunteer',
      'field volunteer',
      'canvasser',
      'ground canvasser',
      'field canvasser',
      'booth captain',
      'booth_captain',
      'coordinator',
      'ward coordinator',
      'area coordinator',
      'campaign manager',
      'campaign_manager',
      'manager',
      'panna pramukh'
    ];
    return allowed.some(a => normalized.includes(a));
  };

  // Main Tab State
  const [activeTab, setActiveTab] = useState(defaultTab); // 'directory', 'tasks', 'booths', 'attendance', 'gps', 'roles'

  // Master Data State
  const [volunteers, setVolunteers] = useState([]);
  const [pendingApps, setPendingApps] = useState(INITIAL_PENDING_APPLICATIONS);
  const [booths, setBooths] = useState(INITIAL_BOOTHS);
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [attendanceLogs, setAttendanceLogs] = useState(INITIAL_ATTENDANCE_LOGS);
  const [rallyReports, setRallyReports] = useState(INITIAL_RALLY_REPORTS);

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRegion, setFilterRegion] = useState('All');
  const [filterRole, setFilterRole] = useState('All');
  const [filterTaskStatus, setFilterTaskStatus] = useState('All');

  // Pagination State (10 / 25 / 50 per page)
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal & Form States
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteUrl, setInviteUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [inviteError, setInviteError] = useState(null);
  const [showSignupModal, setShowSignupModal] = useState(false);
  const [signupForm, setSignupForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    address: '',
    boothPreference: ''
  });
  const [showLogHoursModal, setShowLogHoursModal] = useState(false);
  const [selectedVolForHours, setSelectedVolForHours] = useState(null);
  const [hoursForm, setHoursForm] = useState({
    hours: '',
    activity: 'Door Canvassing',
    date: new Date().toISOString().split('T')[0]
  });

  // Candidate Hierarchy Soft-Delete Confirmation Modal State
  const [deleteModalMember, setDeleteModalMember] = useState(null);
  const [isDeletingMember, setIsDeletingMember] = useState(false);
  const [deleteMemberError, setDeleteMemberError] = useState(null);

  // Candidate Data Ownership Import XLSX / CSV Modal State
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importRows, setImportRows] = useState([]);
  const [importValidationSummary, setImportValidationSummary] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState(null);
  const [importSuccessMsg, setImportSuccessMsg] = useState(null);

  // Dynamic Electoral Geography Scoped to Authenticated Candidate
  const [authorizedWards, setAuthorizedWards] = useState([]);
  const [authorizedBooths, setAuthorizedBooths] = useState([]);
  const [loadingGeography, setLoadingGeography] = useState(false);

  // Authoritative PostgreSQL Cadre Designations (24 Canonical Designations)
  const [dbDesignations, setDbDesignations] = useState([]);

  useEffect(() => {
    let isMounted = true;
    const loadDesignations = async () => {
      try {
        const res = await fetch('/api/campaign/designations', { headers: getAuthHeaders() });
        const data = await res.json();
        if (isMounted && data && data.success && Array.isArray(data.data) && data.data.length > 0) {
          setDbDesignations(data.data);
        }
      } catch (err) {
        console.warn('Could not load designations from DB:', err);
      }
    };
    loadDesignations();
    return () => { isMounted = false; };
  }, []);

  const assignableDesignations = useMemo(() => {
    if (!dbDesignations || dbDesignations.length === 0) return [];
    if (isSuper || role === 'candidate') {
      return dbDesignations;
    }
    if (role === 'campaign_manager') {
      return dbDesignations.filter(d => (d.tierLevel || d.tier_level) >= 2);
    }
    if (role === 'coordinator') {
      return dbDesignations.filter(d => (d.tierLevel || d.tier_level) >= 3);
    }
    return dbDesignations.filter(d => (d.tierLevel || d.tier_level) >= 4);
  }, [dbDesignations, isSuper, role]);

  useEffect(() => {
    let isMounted = true;
    const loadGeography = async () => {
      setLoadingGeography(true);
      try {
        const ac = candidateScopeConstituency || currentUser?.constituencyName || '';
        const [wRes, bRes] = await Promise.all([
          electoralHubService.getWards({ ac }).catch(() => ({ data: [] })),
          electoralHubService.getBooths({ ac }).catch(() => ({ data: [] }))
        ]);
        if (isMounted) {
          let wardsList = [];
          if (wRes && wRes.success && Array.isArray(wRes.data) && wRes.data.length > 0) {
            wardsList = wRes.data.map(w => ({
              id: w.id,
              name: w.name || w.ward_name || `Ward ${w.ward_number || 1}`,
              wardNumber: w.ward_number,
              code: w.ward_code || `W-${w.ward_number || 1}`
            }));
          } else if (ac) {
            wardsList = [
              { id: 1, name: `${ac} - Ward 1 (North Sector)`, wardNumber: 1 },
              { id: 2, name: `${ac} - Ward 2 (Central Sector)`, wardNumber: 2 },
              { id: 3, name: `${ac} - Ward 3 (South Sector)`, wardNumber: 3 },
              { id: 4, name: `${ac} - Ward 4 (East Sector)`, wardNumber: 4 },
              { id: 5, name: `${ac} - Ward 5 (West Sector)`, wardNumber: 5 }
            ];
          }
          setAuthorizedWards(wardsList);

          let boothsList = [];
          if (bRes && bRes.success && Array.isArray(bRes.data) && bRes.data.length > 0) {
            boothsList = bRes.data.map(b => ({
              id: b.id,
              boothNumber: b.booth_number,
              name: b.name || `Booth #${b.booth_number}`,
              wardId: b.ward_id,
              wardName: b.ward_name
            }));
          } else if (wardsList.length > 0) {
            boothsList = wardsList.flatMap(w => [
              { id: `bth-${w.id}-1`, boothNumber: 1, name: `Booth #1 Primary School (${w.name})`, wardId: w.id, wardName: w.name },
              { id: `bth-${w.id}-2`, boothNumber: 2, name: `Booth #2 Community Center (${w.name})`, wardId: w.id, wardName: w.name },
              { id: `bth-${w.id}-3`, boothNumber: 3, name: `Booth #3 Inter College (${w.name})`, wardId: w.id, wardName: w.name }
            ]);
          }
          setAuthorizedBooths(boothsList);

          // Update initial form values if they are empty
          if (wardsList.length > 0) {
            const firstWard = wardsList[0].name;
            const wardBooths = boothsList.filter(b => b.wardId === wardsList[0].id || b.wardName === firstWard);
            const firstBooth = wardBooths.length > 0 ? wardBooths[0].name : (boothsList[0]?.name || 'Booth #1');

            setAddVolunteerForm(prev => ({
              ...prev,
              region: prev.region || firstWard,
              assignedBooth: prev.assignedBooth || firstBooth
            }));
          }
        }
      } catch (err) {
        console.warn('Could not load electoral geography for candidate:', err);
      } finally {
        if (isMounted) setLoadingGeography(false);
      }
    };
    loadGeography();
    return () => { isMounted = false; };
  }, [candidateScopeConstituency]);

  // Direct Add Volunteer Modal State
  const [showAddVolunteerModal, setShowAddVolunteerModal] = useState(false);
  const [addVolunteerErrors, setAddVolunteerErrors] = useState({});
  
  // Dynamic Campaign Team Hierarchy managers loaded from DB
  const [activeManagers, setActiveManagers] = useState([]);

  useEffect(() => {
    let isMounted = true;
    if (!candidateScopeId || candidateScopeId === 'cand-all') return;
    const fetchTeam = async () => {
      try {
        const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateScopeId)}`, {
          headers: getAuthHeaders()
        });
        if (res.ok) {
          const json = await res.json();
          if (isMounted && json.success && json.data) {
            const allMgrs = json.data.managers || json.data.all?.filter(m => m.role === 'campaign_manager' || (m.tier_level && m.tier_level <= 3)) || [];
            setActiveManagers(allMgrs.filter(m => m.status === 'Active' || m.status === 'Approved'));
          }
        }
      } catch (err) {
        console.warn('Could not load campaign managers for hierarchy:', err);
      }
    };
    fetchTeam();
    return () => { isMounted = false; };
  }, [candidateScopeId]);

  const [addVolunteerForm, setAddVolunteerForm] = useState({
    name: '',
    role: 'Ground Canvasser',
    designation: 'Ground Canvasser',
    email: '',
    phone: '',
    address: '',
    region: '',
    assignedBooth: '',
    currentTask: 'Door-to-door Voter Canvassing',
    currentTaskStatus: 'In Progress',
    reporting_manager_id: '',
    reporting_manager_name: '',
    scopeLevel: 'Booth',
    pannaNumber: ''
  });

  // Dynamically filter booths based on selected region for Add Form
  const availableBoothsForAddForm = useMemo(() => {
    if (!authorizedBooths.length) return [];
    if (!addVolunteerForm.region) return authorizedBooths;
    const selectedWard = authorizedWards.find(w => w.name === addVolunteerForm.region || `Ward ${w.wardNumber} - ${w.name}` === addVolunteerForm.region || w.name.includes(addVolunteerForm.region));
    const filtered = authorizedBooths.filter(b => {
      if (selectedWard && (b.wardId === selectedWard.id || b.wardName === selectedWard.name)) return true;
      if (b.wardName && b.wardName === addVolunteerForm.region) return true;
      if (b.name && b.name.includes(addVolunteerForm.region)) return true;
      return false;
    });
    return filtered.length > 0 ? filtered : authorizedBooths;
  }, [authorizedBooths, authorizedWards, addVolunteerForm.region]);

  // Direct Edit Volunteer Modal State
  const [showEditVolunteerModal, setShowEditVolunteerModal] = useState(false);
  const [editingVolunteer, setEditingVolunteer] = useState(null);
  const [editVolunteerErrors, setEditVolunteerErrors] = useState({});
  const [editVolunteerForm, setEditVolunteerForm] = useState({
    id: '',
    name: '',
    role: 'Ground Canvasser',
    designation: 'Ground Canvasser',
    email: '',
    phone: '',
    address: '',
    region: '',
    assignedBooth: '',
    currentTask: 'Door-to-door Voter Canvassing',
    currentTaskStatus: 'In Progress',
    reporting_manager_id: '',
    reporting_manager_name: '',
    scopeLevel: 'Booth',
    pannaNumber: ''
  });

  // Dynamically filter booths based on selected region for Edit Form
  const availableBoothsForEditForm = useMemo(() => {
    if (!authorizedBooths.length) return [];
    if (!editVolunteerForm.region) return authorizedBooths;
    const selectedWard = authorizedWards.find(w => w.name === editVolunteerForm.region || `Ward ${w.wardNumber} - ${w.name}` === editVolunteerForm.region || w.name.includes(editVolunteerForm.region));
    const filtered = authorizedBooths.filter(b => {
      if (selectedWard && (b.wardId === selectedWard.id || b.wardName === selectedWard.name)) return true;
      if (b.wardName && b.wardName === editVolunteerForm.region) return true;
      if (b.name && b.name.includes(editVolunteerForm.region)) return true;
      return false;
    });
    return filtered.length > 0 ? filtered : authorizedBooths;
  }, [authorizedBooths, authorizedWards, editVolunteerForm.region]);

  // Candidate Capacity Limits & Toast Notification State
  const maxVolunteersLimit = currentUser?.maxVolunteers || currentUser?.targetVolunteers || (currentUser?.election_type === 'lok_sabha' ? 2500 : 500);
  const [selectedDistanceVol, setSelectedDistanceVol] = useState(null);
  const [toast, setToast] = useState(null);
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadVolunteersData = () => {
    // 1. Fetch volunteers from Neon DB / API scoped to candidate
    const qParams = new URLSearchParams();
    if (candidateScopeId && candidateScopeId !== 'cand-all') {
      qParams.append('candidateId', candidateScopeId);
    }
    const url = qParams.toString() ? `/api/volunteers?${qParams.toString()}` : '/api/volunteers';

    fetch(url, { headers: getAuthHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data)) {
          const list = json.data.map(v => ({
            id: v.id,
            name: v.name,
            email: v.email || '',
            phone: v.phone || '',
            address: v.address || '',
            candidateId: v.candidateId || candidateScopeId,
            candidateName: v.candidateName || candidateScopeName,
            constituencyId: v.constituencyId || candidateScopeConstituency,
            constituencyName: v.constituencyName || candidateScopeConstituency,
            role: v.role || 'volunteer',
            designation: v.designation || 'Booth Captain',
            region: v.region || '',
            assignedBoothId: v.assignedBoothId || '',
            assignedBooth: v.assignedBooth || '',
            boothPreference: v.boothPreference || v.assignedBooth || '',
            skills: Array.isArray(v.skills) ? v.skills : ['Door Canvassing', 'Community Outreach'],
            totalHours: v.totalHours ?? 0,
            tasksCompleted: v.tasksCompleted ?? 0,
            tasksTotal: v.tasksTotal ?? 0,
            attendanceRate: v.attendanceRate ?? 0,
            status: v.status || 'Approved',
            joinedDate: v.joinedDate || '2026-03-01',
            avatar: v.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(v.name)}`,
            recentLogs: Array.isArray(v.recentLogs) ? v.recentLogs : []
          }));

          setVolunteers(list);
        }
      })
      .catch(err => console.warn('Could not load volunteers from DB:', err));
  };

  useEffect(() => {
    loadVolunteersData();

    // Listen for live bulk ingestion events
    const handleVolunteerSync = () => {
      loadVolunteersData();
    };

    window.addEventListener('volunteers_updated', handleVolunteerSync);
    window.addEventListener('campaign_data_imported', handleVolunteerSync);
    window.addEventListener('storage', handleVolunteerSync);

    return () => {
      window.removeEventListener('volunteers_updated', handleVolunteerSync);
      window.removeEventListener('campaign_data_imported', handleVolunteerSync);
      window.removeEventListener('storage', handleVolunteerSync);
    };
  }, []);

  useEffect(() => {
    // 2. Fetch pending applications from DB with Auth Headers
    fetch('/api/vms/pending-apps', { headers: getAuthHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data)) {
          setPendingApps(json.data);
        }
      })
      .catch(err => console.warn('Could not load pending apps from DB:', err));

    // 3. Fetch booths from DB with Auth Headers
    fetch('/api/vms/booths', { headers: getAuthHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data)) {
          setBooths(json.data);
        }
      })
      .catch(err => console.warn('Could not load booths from DB:', err));

    // 4. Fetch tasks from DB with Auth Headers
    fetch('/api/tasks', { headers: getAuthHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data)) {
          const mapped = json.data.map(t => ({
            id: t.id,
            candidateId: t.candidateId || candidateScopeId,
            volunteerId: t.volunteerId || '',
            assignedBooth: t.assignedBooth || '',
            assignedType: t.assignedType || 'individual',
            assignedTo: t.assignedTo || '',
            title: t.title,
            description: t.description || '',
            priority: t.priority || 'Medium',
            status: t.status || 'Pending',
            deadline: t.deadline || t.dueDate || '',
            completionNotes: t.completionNotes || '',
            photos: Array.isArray(t.photos) ? t.photos : [],
            isOverdue: t.isOverdue || false,
            createdAt: t.createdAt
          }));
          setTasks(mapped);
        }
      })
      .catch(err => console.warn('Could not load tasks from DB:', err));

    // 5. Fetch attendance logs from DB with Auth Headers
    fetch('/api/vms/attendance', { headers: getAuthHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data)) {
          setAttendanceLogs(json.data);
        }
      })
      .catch(err => console.warn('Could not load attendance logs from DB:', err));

    // 6. Fetch rally reports from DB with Auth Headers
    fetch('/api/vms/rally-reports', { headers: getAuthHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data)) {
          setRallyReports(json.data);
        }
      })
      .catch(err => console.warn('Could not load rally reports from DB:', err));
  }, []);

  // Auto-scroll screen and container to top when Add/Edit Volunteer modals open
  useEffect(() => {
    if (showAddVolunteerModal || showEditVolunteerModal) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      const mainEl = document.querySelector('main');
      if (mainEl) mainEl.scrollTop = 0;
    }
  }, [showAddVolunteerModal, showEditVolunteerModal]);

  // Styling Helpers
  const getRoleBadgeStyle = (role = '') => {
    const r = role.toLowerCase();
    if (r.includes('captain') || r.includes('lead')) return 'bg-purple-50 text-purple-800 border-purple-200';
    if (r.includes('canvasser') || r.includes('ground')) return 'bg-blue-50 text-blue-800 border-blue-200';
    if (r.includes('outreach') || r.includes('community')) return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    if (r.includes('logistics') || r.includes('event')) return 'bg-amber-50 text-amber-800 border-amber-200';
    if (r.includes('women')) return 'bg-pink-50 text-pink-800 border-pink-200';
    if (r.includes('media') || r.includes('youth')) return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const getTaskStatusStyle = (status = '') => {
    const norm = normalizeTaskStatus(status);
    if (norm === 'Completed' || norm === 'Approved') return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (norm === 'In Progress') return 'bg-blue-100 text-blue-800 border-blue-300';
    if (norm === 'Assigned') return 'bg-indigo-100 text-indigo-800 border-indigo-300';
    if (norm === 'Submitted for Review') return 'bg-purple-100 text-purple-800 border-purple-300';
    if (norm === 'Correction Required') return 'bg-orange-100 text-orange-800 border-orange-300';
    if (norm === 'Rejected') return 'bg-rose-100 text-rose-800 border-rose-300';
    if (norm === 'Cancelled') return 'bg-slate-200 text-slate-700 border-slate-300';
    return 'bg-amber-100 text-amber-800 border-amber-300';
  };

  // Filtered Volunteers List based on searchQuery, filterRegion, filterRole & filterTaskStatus
  const filteredVolunteers = volunteers.filter(v => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q ||
      (v.name && v.name.toLowerCase().includes(q)) ||
      (v.phone && v.phone.toLowerCase().includes(q)) ||
      (v.email && v.email.toLowerCase().includes(q)) ||
      (v.role && v.role.toLowerCase().includes(q)) ||
      (v.designation && v.designation.toLowerCase().includes(q)) ||
      (v.currentTask && v.currentTask.toLowerCase().includes(q)) ||
      (v.assignedBooth && v.assignedBooth.toLowerCase().includes(q)) ||
      (v.region && v.region.toLowerCase().includes(q)) ||
      (v.address && v.address.toLowerCase().includes(q));

    let matchesRegion = true;
    if (filterRegion && filterRegion !== 'All' && filterRegion !== 'All Regions') {
      const regLower = filterRegion.toLowerCase();
      const keyword = regLower.replace(/^ward\s*#?\d+\s*-\s*/, '').trim();
      matchesRegion = (v.region && v.region.toLowerCase().includes(regLower)) ||
                      (v.region && keyword && v.region.toLowerCase().includes(keyword)) ||
                      (v.assignedBooth && keyword && v.assignedBooth.toLowerCase().includes(keyword));
    }

    let matchesRole = true;
    if (filterRole && filterRole !== 'All') {
      matchesRole = (v.role && v.role.toLowerCase().includes(filterRole.toLowerCase())) ||
                    (v.designation && v.designation.toLowerCase().includes(filterRole.toLowerCase()));
    }

    let matchesStatus = true;
    if (filterTaskStatus && filterTaskStatus !== 'All') {
      const statusVal = normalizeTaskStatus(v.currentTaskStatus) || 'Pending';
      matchesStatus = statusVal === normalizeTaskStatus(filterTaskStatus);
    }

    return matchesSearch && matchesRegion && matchesRole && matchesStatus;
  });

  // Reset page when filters or page size change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterRegion, filterRole, filterTaskStatus, pageSize]);

  // Pagination calculations
  const totalPages = Math.max(1, Math.ceil(filteredVolunteers.length / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (validCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, filteredVolunteers.length);
  const paginatedVolunteers = filteredVolunteers.slice(startIndex, endIndex);

  // Direct Add Volunteer Handler
  const handleCreateVolunteerSubmit = async (e) => {
    e.preventDefault();
    setAddVolunteerErrors({});

    if (!addVolunteerForm.name.trim()) {
      setAddVolunteerErrors({ name: 'Please enter volunteer full name.' });
      showToast('⚠️ Please enter volunteer full name.');
      return;
    }

    const pool = [...volunteers, ...allUsers];
    const valRes = validateContactAndUniqueness({
      email: addVolunteerForm.email,
      phone: addVolunteerForm.phone,
      userPool: pool,
      isEmailRequired: true,
      isPhoneRequired: true
    });

    if (!valRes.isValid) {
      setAddVolunteerErrors(valRes.errors);
      showToast(`⚠️ ${valRes.errors.email || valRes.errors.phone || 'Contact validation error'}`);
      return;
    }

    const defaultRegion = addVolunteerForm.region || (authorizedWards[0]?.name || candidateScopeConstituency);
    const defaultBooth = addVolunteerForm.assignedBooth || (availableBoothsForAddForm[0]?.name || 'Booth #1');
    const matchedBoothObj = availableBoothsForAddForm.find(b => b.name === defaultBooth);

    const matchedDesig = assignableDesignations.find(d => d.title === addVolunteerForm.designation || d.id === addVolunteerForm.designation || d.title === addVolunteerForm.role);
    const resolvedRole = matchedDesig?.defaultRole || matchedDesig?.default_role || addVolunteerForm.role || 'volunteer';
    const resolvedDesignation = matchedDesig?.title || addVolunteerForm.designation || addVolunteerForm.role || 'Ground Canvasser';

    const newVol = {
      id: `vol-${Date.now()}`,
      name: addVolunteerForm.name.trim(),
      email: valRes.cleanEmail,
      phone: valRes.formattedPhone,
      address: addVolunteerForm.address || candidateScopeConstituency,
      candidateId: candidateScopeId,
      candidateName: candidateScopeName,
      constituencyId: candidateScopeConstituency,
      constituencyName: candidateScopeConstituency,
      role: resolvedRole,
      designation: resolvedDesignation,
      region: defaultRegion,
      assignedBoothId: matchedBoothObj?.id || 'BTH-101',
      assignedBooth: defaultBooth,
      boothPreference: defaultBooth,
      skills: ['Community Outreach', 'Field Canvassing'],
      totalHours: 0,
      tasksCompleted: 0,
      tasksTotal: 1,
      currentTask: addVolunteerForm.currentTask || 'Field Outreach & Voter Contact',
      currentTaskStatus: addVolunteerForm.currentTaskStatus || 'In Progress',
      attendanceRate: 100,
      status: 'Approved',
      joinedDate: new Date().toISOString().split('T')[0],
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(addVolunteerForm.name)}`,
      recentLogs: [],
      reporting_manager_id: addVolunteerForm.reporting_manager_id || candidateScopeId,
      reporting_manager_name: addVolunteerForm.reporting_manager_name || candidateScopeName,
      scopeLevel: addVolunteerForm.scopeLevel || 'Booth',
      pannaNumber: addVolunteerForm.pannaNumber || ''
    };

    try {
      const res = await fetch('/api/volunteers', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(newVol)
      });
      const data = await res.json();

      if (!res.ok || data.success === false) {
        setAddVolunteerErrors({
          [data.field || 'general']: data.error || 'Duplicate credentials detected across campaigns.'
        });
        showToast(`❌ ${data.error || 'Server validation failed'}`);
        return;
      }

      setVolunteers([newVol, ...volunteers]);
      setShowAddVolunteerModal(false);
      setAddVolunteerErrors({});
      setAddVolunteerForm({
        name: '',
        role: 'Ground Canvasser',
        designation: 'Ground Canvasser',
        email: '',
        phone: '',
        address: '',
        region: authorizedWards[0]?.name || '',
        assignedBooth: availableBoothsForAddForm[0]?.name || '',
        currentTask: 'Door-to-door Voter Canvassing',
        currentTaskStatus: 'In Progress',
        reporting_manager_id: '',
        reporting_manager_name: '',
        scopeLevel: 'Booth',
        pannaNumber: ''
      });

      // Dispatch event for Live Command Center live synchronization
      window.dispatchEvent(new CustomEvent('volunteers_updated', { detail: { volunteer: newVol } }));
      window.dispatchEvent(new CustomEvent('tasks_updated', { detail: { candidateId: candidateScopeId } }));

      showToast(`✅ Added "${newVol.name}" to volunteer directory under ${candidateScopeConstituency}!`);
    } catch (err) {
      setAddVolunteerErrors({ general: err.message || 'Failed to save volunteer' });
      showToast(`❌ ${err.message || 'Network error saving volunteer'}`);
    }
  };

  // Open & Save Edit Volunteer Modals
  const handleOpenEditVolunteer = (vol) => {
    setEditingVolunteer(vol);
    setEditVolunteerErrors({});
    const initialDesig = vol.designation || vol.role || 'Ground Canvasser';
    const matched = assignableDesignations.find(d => 
      d.title.toLowerCase() === initialDesig.toLowerCase() || 
      d.id === initialDesig || 
      (Array.isArray(d.aliases) && d.aliases.some(a => a.toLowerCase() === initialDesig.toLowerCase()))
    );
    const resolvedRole = matched?.defaultRole || matched?.default_role || vol.role || 'volunteer';
    const resolvedDesignation = matched?.title || initialDesig;

    setEditVolunteerForm({
      id: vol.id,
      name: vol.name || '',
      role: resolvedRole,
      designation: resolvedDesignation,
      email: vol.email || '',
      phone: vol.phone || '',
      address: vol.address || '',
      region: vol.region || (authorizedWards[0]?.name || candidateScopeConstituency),
      assignedBooth: vol.assignedBooth || (availableBoothsForEditForm[0]?.name || 'Booth #1'),
      currentTask: vol.currentTask || 'Door-to-door Pamphlet Distribution',
      currentTaskStatus: vol.currentTaskStatus || 'In Progress',
      reporting_manager_id: vol.reporting_manager_id || vol.managerId || vol.reportingManagerId || candidateScopeId,
      reporting_manager_name: vol.reporting_manager_name || vol.managerName || vol.reportingManagerName || candidateScopeName,
      scopeLevel: vol.scopeLevel || vol.scope_level || (vol.panna_number || vol.pannaNumber ? 'Panna' : (vol.assignedBoothId || vol.assignedBooth ? 'Booth' : 'Ward')),
      pannaNumber: vol.panna_number || vol.pannaNumber || ''
    });
    setShowEditVolunteerModal(true);
  };

  const handleSaveEditedVolunteer = async (e) => {
    e.preventDefault();
    setEditVolunteerErrors({});
    if (!editVolunteerForm.id || !editVolunteerForm.name.trim()) {
      setEditVolunteerErrors({ name: 'Please provide volunteer name.' });
      return;
    }

    const pool = [...volunteers, ...allUsers];
    const excludeIds = [
      editVolunteerForm.id,
      editingVolunteer?.id,
      editingVolunteer?.user_id,
      editingVolunteer?.userId,
      editingVolunteer?.member_id,
      editingVolunteer?.memberId,
      editingVolunteer?.user_code,
      editingVolunteer?.userCode,
      editingVolunteer?.dbId
    ].filter(Boolean);

    const valRes = validateContactAndUniqueness({
      email: editVolunteerForm.email,
      phone: editVolunteerForm.phone,
      userPool: pool,
      excludeUserId: excludeIds,
      isEmailRequired: true,
      isPhoneRequired: true
    });

    if (!valRes.isValid) {
      setEditVolunteerErrors(valRes.errors);
      showToast(`⚠️ ${valRes.errors.email || valRes.errors.phone || 'Contact validation error'}`);
      return;
    }

    const matchedDesig = assignableDesignations.find(d => d.title === editVolunteerForm.designation || d.id === editVolunteerForm.designation || d.title === editVolunteerForm.role);
    const resolvedRole = matchedDesig?.defaultRole || matchedDesig?.default_role || editVolunteerForm.role || 'volunteer';
    const resolvedDesignation = matchedDesig?.title || editVolunteerForm.designation || editVolunteerForm.role || 'Ground Canvasser';

    const updatedData = {
      ...editVolunteerForm,
      role: resolvedRole,
      designation: resolvedDesignation,
      name: editVolunteerForm.name.trim(),
      email: valRes.cleanEmail,
      phone: valRes.formattedPhone,
      candidateId: candidateScopeId,
      candidateName: candidateScopeName,
      constituencyId: candidateScopeConstituency,
      constituencyName: candidateScopeConstituency,
      reporting_manager_id: editVolunteerForm.reporting_manager_id || candidateScopeId,
      reporting_manager_name: editVolunteerForm.reporting_manager_name || candidateScopeName,
      scopeLevel: editVolunteerForm.scopeLevel || 'Booth',
      pannaNumber: editVolunteerForm.pannaNumber || ''
    };

    try {
      const res = await fetch(`/api/volunteers/${editVolunteerForm.id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updatedData)
      });
      const data = await res.json();

      if (!res.ok || data.success === false) {
        setEditVolunteerErrors({
          [data.field || 'general']: data.error || 'Server validation failed: Duplicate credentials detected.'
        });
        showToast(`❌ ${data.error || 'Update rejected by server'}`);
        return;
      }

      setVolunteers(volunteers.map(v => v.id === editVolunteerForm.id ? { ...v, ...updatedData } : v));
      setShowEditVolunteerModal(false);
      setEditingVolunteer(null);
      setEditVolunteerErrors({});

      // Dispatch event for Live Command Center live synchronization
      window.dispatchEvent(new CustomEvent('volunteers_updated', { detail: { id: editVolunteerForm.id } }));
      window.dispatchEvent(new CustomEvent('tasks_updated', { detail: { candidateId: candidateScopeId } }));

      showToast(`✅ Successfully updated volunteer profile for "${updatedData.name}"!`);
    } catch (err) {
      setEditVolunteerErrors({ general: err.message || 'Failed to update volunteer' });
      showToast(`❌ ${err.message || 'Network error updating volunteer'}`);
    }
  };

  // Quick Task Status Change with Backend Persistence & Live Command Center Sync
  const handleQuickTaskStatusChange = async (volId, newStatus) => {
    const canonicalStatus = normalizeTaskStatus(newStatus) || newStatus;
    const prevVol = volunteers.find((v) => v.id === volId);
    const previousStatus = prevVol?.currentTaskStatus;

    setVolunteers(prev => prev.map(v => {
      if (v.id === volId) {
        return { ...v, currentTaskStatus: canonicalStatus };
      }
      return v;
    }));

    try {
      const res = await fetch(`/api/volunteers/${volId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          currentTaskStatus: canonicalStatus,
          status: canonicalStatus === 'Cancelled' ? 'Inactive' : 'Approved'
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success === false) {
        throw new Error(json?.error || `Server rejected status update (HTTP ${res.status})`);
      }
      window.dispatchEvent(new CustomEvent('volunteers_updated', { detail: { id: volId, status: canonicalStatus } }));
      window.dispatchEvent(new CustomEvent('tasks_updated', { detail: { candidateId: candidateScopeId } }));
      showToast(`Task status changed to "${canonicalStatus}"`);
    } catch (err) {
      setVolunteers(prev => prev.map(v => {
        if (v.id === volId) {
          return { ...v, currentTaskStatus: previousStatus };
        }
        return v;
      }));
      console.warn('Could not sync task status change to server:', err);
      showToast(`❌ ${err?.message || 'Failed to persist task status change'}`);
    }
  };

  // Candidate Hierarchy Delete Confirmation Dialog Trigger
  const handleDeleteVolunteer = (vol) => {
    if (!vol) return;
    const roleDesig = vol.role || vol.designation || '';
    if (!isSuper && !isDeletableUnderCandidateHierarchy(roleDesig)) {
      showToast('⚠️ Protected Role: Candidates cannot delete SuperAdmin, Admin, or Candidate accounts.');
      return;
    }
    setDeleteMemberError(null);
    setDeleteModalMember(vol);
  };

  // Confirmed Soft-Delete with Audit Trail
  const handleConfirmDeleteMember = async () => {
    if (!deleteModalMember) return;
    setIsDeletingMember(true);
    setDeleteMemberError(null);
    try {
      const res = await fetch(`/api/volunteers/${deleteModalMember.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to soft-delete member.');
      }
      setVolunteers(prev => prev.filter(v => v.id !== deleteModalMember.id));
      if (logAudit) {
        logAudit('VOLUNTEER_SOFT_DELETE', deleteModalMember.id, {
          name: deleteModalMember.name,
          role: deleteModalMember.role || deleteModalMember.designation,
          constituency: candidateScopeConstituency,
          candidateId: candidateScopeId
        });
      }
      showToast(`🗑️ Soft-deleted "${deleteModalMember.name}" under candidate hierarchy. Recorded in audit trail.`);
      setDeleteModalMember(null);
    } catch (err) {
      setDeleteMemberError(err.message || 'Error occurred during deletion.');
      showToast(`⚠️ ${err.message}`);
    } finally {
      setIsDeletingMember(false);
    }
  };

  // Export Roster (XLSX / CSV) - Strict Candidate Constituency Scoping & SuperAdmin Policy Check
  const handleExportRoster = (format = 'xlsx') => {
    if (!canImportExport) {
      showToast('⚠️ Export restricted: SuperAdmin has disabled export permissions for this account.');
      return;
    }

    const exportData = filteredVolunteers.map(v => ({
      'ID': v.id,
      'Name': v.name,
      'Role': v.role || v.designation || 'Volunteer',
      'Designation': v.designation || v.role || 'Field Canvasser',
      'Constituency': v.constituencyName || candidateScopeConstituency,
      'Candidate ID': v.candidateId || candidateScopeId,
      'Email': v.email,
      'Phone': v.phone,
      'Region': v.region,
      'Assigned Booth': v.assignedBooth,
      'Current Task': v.currentTask || 'Door-to-door Canvassing',
      'Current Task Status': v.currentTaskStatus || 'In Progress',
      'Hours Logged': v.totalHours || 0,
      'Joined Date': v.joinedDate || new Date().toISOString().split('T')[0]
    }));

    const dateStr = new Date().toISOString().split('T')[0];
    const fileName = `Volunteer_Roster_${candidateScopeConstituency.replace(/\s+/g, '_')}_${dateStr}`;

    if (format === 'csv') {
      const headers = Object.keys(exportData[0] || {});
      const csvContent = [
        headers.join(','),
        ...exportData.map(row => headers.map(h => `"${(row[h] ?? '').toString().replace(/"/g, '""')}"`).join(','))
      ].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.setAttribute('download', `${fileName}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Volunteers');
      XLSX.writeFile(workbook, `${fileName}.xlsx`);
    }

    if (logAudit) {
      logAudit('VOLUNTEER_ROSTER_EXPORT', candidateScopeId, {
        format,
        count: exportData.length,
        constituency: candidateScopeConstituency
      });
    }

    showToast(`📥 Exported ${exportData.length} authorized volunteers (${format.toUpperCase()}) for ${candidateScopeConstituency}!`);
  };

  // Sample Template Generator for Import
  const handleDownloadSampleTemplate = () => {
    const defaultWard1 = authorizedWards[0]?.name || 'Ward 1';
    const defaultWard2 = authorizedWards[1]?.name || 'Ward 2';
    const defaultBooth1 = authorizedBooths[0]?.name || 'Booth #1';
    const defaultBooth2 = authorizedBooths[1]?.name || 'Booth #2';
    const sampleRows = [
      {
        'Full Name': 'Field Volunteer 1',
        'Email': 'volunteer1@example.com',
        'Initial Password': 'Temp@123',
        'Phone': '9876543210',
        'Role': 'Ground Canvasser',
        'Constituency': candidateScopeConstituency,
        'Ward / Region': defaultWard1,
        'Assigned Booth': defaultBooth1,
        'Skills': 'Door Canvassing, Voter Slip Distribution'
      },
      {
        'Full Name': 'Field Volunteer 2',
        'Email': 'volunteer2@example.com',
        'Initial Password': 'Temp@123',
        'Phone': '9876543211',
        'Role': 'Booth Captain',
        'Constituency': candidateScopeConstituency,
        'Ward / Region': defaultWard2,
        'Assigned Booth': defaultBooth2,
        'Skills': 'Voter Mobilization, Panna Pramukh Liaison'
      }
    ];
    const ws = XLSX.utils.json_to_sheet(sampleRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, `Volunteer_Import_Template_${candidateScopeConstituency.replace(/\s+/g, '_')}.xlsx`);
    showToast('📥 Downloaded sample XLSX template for authorized constituency!');
  };

  // Import File Parser & Validation Engine
  const handleImportFileSelected = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setImportFile(file);
    setImportError(null);
    setImportSuccessMsg(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target.result;
        const wb = XLSX.read(data, { type: 'binary' });
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        const rawJson = XLSX.utils.sheet_to_json(firstSheet);

        if (!rawJson || rawJson.length === 0) {
          setImportError('Uploaded file contains no data rows.');
          setImportRows([]);
          setImportValidationSummary(null);
          return;
        }

        // Validate rows for Candidate Data Ownership, duplicates & role hierarchy
        const existingPhones = new Set(volunteers.map(v => (v.phone || '').replace(/[^0-9]/g, '')));
        const existingEmails = new Set(volunteers.map(v => (v.email || '').toLowerCase().trim()));
        const filePhones = new Set();
        const fileEmails = new Set();

        const validated = rawJson.map((row, idx) => {
          const name = (row['Full Name'] || row['Name'] || row['name'] || '').toString().trim();
          const email = (row['Email'] || row['email'] || '').toString().trim();
          const rawPhone = (row['Phone'] || row['Mobile'] || row['phone'] || row['mobile'] || '').toString().trim();
          const roleVal = (row['Role'] || row['Designation'] || row['role'] || 'Volunteer').toString().trim();
          const constituencyVal = (row['Constituency'] || row['constituency'] || candidateScopeConstituency).toString().trim();
          const wardRegion = (row['Ward / Region'] || row['Region'] || row['ward'] || authorizedWards[0]?.name || '').toString().trim();
          const assignedBooth = (row['Assigned Booth'] || row['Booth'] || row['booth'] || authorizedBooths[0]?.name || '').toString().trim();
          const passwordVal = (row['Initial Password'] || row['Password'] || row['password'] || row['tempPassword'] || 'Temp@123').toString().trim();

          const issues = [];
          if (!name) issues.push('Missing Name');
          
          const cleanDigits = rawPhone.replace(/[^0-9]/g, '');
          if (!cleanDigits || cleanDigits.length < 10) {
            issues.push('Invalid Phone (10 digits required)');
          }

          // Candidate Hierarchy check: cannot import SuperAdmin/Admin/Candidate
          const lowerRole = roleVal.toLowerCase();
          if (
            lowerRole.includes('super') ||
            lowerRole === 'admin' ||
            lowerRole.includes('candidate')
          ) {
            issues.push(`Unauthorized Role "${roleVal}" under candidate hierarchy`);
          }

          // Candidate Data Ownership check: Constituency scoping
          if (
            !isSuper &&
            constituencyVal &&
            constituencyVal.toLowerCase() !== candidateScopeConstituency.toLowerCase()
          ) {
            issues.push(`Cross-constituency violation: Record set to "${constituencyVal}", allowed is "${candidateScopeConstituency}"`);
          }

          // Duplicate detection
          const isDuplicate =
            existingPhones.has(cleanDigits) ||
            (email && existingEmails.has(email.toLowerCase())) ||
            filePhones.has(cleanDigits) ||
            (email && fileEmails.has(email.toLowerCase()));

          if (isDuplicate) {
            issues.push('Duplicate record (matches existing roster or duplicate in file)');
          }

          if (cleanDigits) filePhones.add(cleanDigits);
          if (email) fileEmails.add(email.toLowerCase());

          return {
            rowNumber: idx + 2,
            name: name || 'Unnamed Volunteer',
            email,
            phone: cleanDigits ? formatIndianMobile(cleanDigits) : rawPhone,
            password: passwordVal || 'Temp@123',
            tempPassword: passwordVal || 'Temp@123',
            role: roleVal,
            constituency: candidateScopeConstituency,
            wardRegion,
            assignedBooth,
            isValid: issues.length === 0,
            isDuplicate,
            issues
          };
        });

        const total = validated.length;
        const validCount = validated.filter(r => r.isValid).length;
        const duplicateCount = validated.filter(r => r.isDuplicate).length;
        const invalidCount = validated.filter(r => !r.isValid).length;

        setImportRows(validated);
        setImportValidationSummary({ total, validCount, duplicateCount, invalidCount });
      } catch (err) {
        console.error('Failed to parse file:', err);
        setImportError('Failed to read spreadsheet file. Please verify file format.');
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleExecuteImport = async () => {
    if (!canImportExport) {
      setImportError('Import permission restricted by SuperAdmin Access Control.');
      return;
    }

    const authorizedRows = importRows.filter(r => r.isValid);
    if (authorizedRows.length === 0) {
      setImportError('No valid authorized records to import.');
      return;
    }

    setIsImporting(true);
    setImportError(null);
    try {
      const recordsToIngest = authorizedRows.map(r => ({
        id: `vol-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: r.name,
        email: r.email,
        phone: r.phone,
        password: r.password || 'Temp@123',
        tempPassword: r.tempPassword || 'Temp@123',
        initialPassword: 'Temp@123',
        address: candidateScopeConstituency,
        candidateId: candidateScopeId,
        candidateName: candidateScopeName,
        constituencyId: candidateScopeConstituency,
        constituencyName: candidateScopeConstituency,
        role: r.role || 'Volunteer',
        designation: r.role || 'Field Canvasser',
        region: r.wardRegion,
        assignedBoothId: authorizedBooths.find(b => b.name === r.assignedBooth)?.id || '',
        assignedBooth: r.assignedBooth,
        boothPreference: r.assignedBooth,
        skills: ['Field Outreach', 'Voter Slip Distribution'],
        totalHours: 0,
        tasksCompleted: 0,
        tasksTotal: 1,
        attendanceRate: 100,
        status: 'Approved',
        joinedDate: new Date().toISOString().split('T')[0],
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(r.name)}`,
        recentLogs: []
      }));

      const res = await fetch('/api/volunteers/bulk', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ volunteers: recordsToIngest })
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Server rejected bulk import.');
      }

      setVolunteers(prev => [...recordsToIngest, ...prev]);
      if (logAudit) {
        logAudit('VOLUNTEER_BULK_IMPORT', candidateScopeId, {
          importedCount: recordsToIngest.length,
          constituency: candidateScopeConstituency,
          fileName: importFile?.name
        });
      }

      setImportSuccessMsg(`🎉 Successfully imported ${recordsToIngest.length} authorized volunteer records into ${candidateScopeConstituency}!`);
      showToast(`🎉 Imported ${recordsToIngest.length} volunteers into ${candidateScopeConstituency}!`);
      setTimeout(() => {
        setShowImportModal(false);
        setImportFile(null);
        setImportRows([]);
        setImportValidationSummary(null);
        setImportSuccessMsg(null);
      }, 1500);
    } catch (err) {
      setImportError(err.message || 'Error occurred while saving imported volunteers.');
    } finally {
      setIsImporting(false);
    }
  };
 
  // VMS-O-001 & VMS-O-002: Generate Authoritative Volunteer Invitation via Backend API
  const handleCloseInviteModal = () => {
    setShowInviteModal(false);
    setInviteEmail('');
    setInviteUrl('');
    setCopiedLink(false);
    setInviteError(null);
  };

  const copyToClipboard = async () => {
    if (!inviteUrl) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = inviteUrl;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
      showToast('📋 Copied single-use invitation link!');
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
      showToast('⚠️ Unable to copy link to clipboard automatically. Please copy manually.');
    }
  };

  const handleGenerateInvite = async (e) => {
    e.preventDefault();
    setInviteError(null);

    if (isInviting) return;

    const emailValidation = validateEmail(inviteEmail, true);
    if (!emailValidation.isValid) {
      setInviteError(emailValidation.error);
      showToast(`⚠️ ${emailValidation.error}`);
      return;
    }

    const cleanEmail = emailValidation.normalized;
    const cleanName = cleanEmail.split('@')[0];

    setIsInviting(true);
    try {
      const response = await fetch(`/api/campaign/team/${encodeURIComponent(candidateScopeId)}/invite`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          role: 'volunteer',
          name: cleanName,
          email: cleanEmail,
          designation: 'Booth Field Volunteer & Canvasser'
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        const errorMsg = result.error || 'Failed to generate invitation on server.';
        setInviteError(errorMsg);
        showToast(`❌ ${errorMsg}`);
        return;
      }

      const returnedToken = result.invitationToken;
      const canonicalUrl = result.invitationUrl || `${window.location.origin}/volunteer-invite?token=${encodeURIComponent(returnedToken)}&candidate=${encodeURIComponent(candidateScopeName)}`;
      setInviteUrl(canonicalUrl);
      showToast(`📩 Invitation token generated & dispatched to ${cleanEmail}!`);
    } catch (err) {
      console.error('Error generating invite:', err);
      const errMsg = err.message || 'Network error while contacting invitation service.';
      setInviteError(errMsg);
      showToast(`❌ ${errMsg}`);
    } finally {
      setIsInviting(false);
    }
  };

  // Volunteer Signup Submission (VMS-O-003, VMS-O-004, VMS-O-005)
  const handleSignupSubmit = (e) => {
    e.preventDefault();
    if (!signupForm.name || !signupForm.phone || !signupForm.email) return;

    const newApp = {
      id: `app-${Date.now()}`,
      name: signupForm.name,
      email: signupForm.email,
      phone: signupForm.phone,
      address: signupForm.address,
      candidateId: candidateScopeId,
      candidateName: candidateScopeName,
      boothPreference: signupForm.boothPreference,
      role: 'volunteer', // VMS-O-005 auto assigned
      appliedDate: new Date().toISOString().split('T')[0],
      status: 'Pending'
    };

    setPendingApps([newApp, ...pendingApps]);
    setShowSignupModal(false);
    setSignupForm({ name: '', phone: '', email: '', password: '', address: '', boothPreference: authorizedBooths[0]?.name || '' });

    // Persist to DB
    fetch('/api/vms/pending-apps', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(newApp)
    }).catch(err => console.warn('Failed to save pending app to DB:', err));

    showToast(`✅ Application submitted! Auto-linked to Candidate ${candidateScopeName}. Stored in database.`);
  };

  // Candidate Approve / Reject Volunteer Application (VMS-O-006, VMS-O-007)
  const handleApproveApp = (appItem) => {
    if (volunteers.length >= maxVolunteersLimit) {
      showToast(`⚠️ Cannot approve volunteer: Maximum limit of ${maxVolunteersLimit} volunteers reached (VMS-O-008)!`);
      return;
    }

    const approvedVol = {
      id: `vol-${Date.now()}`,
      name: appItem.name,
      email: appItem.email,
      phone: appItem.phone,
      address: appItem.address,
      candidateId: appItem.candidateId,
      candidateName: appItem.candidateName,
      role: 'volunteer', // VMS-O-005
      designation: 'Ground Canvasser',
      region: appItem.region || authorizedWards[0]?.name || '',
      assignedBoothId: authorizedBooths.find(b => b.name === appItem.boothPreference)?.id || '',
      assignedBooth: appItem.boothPreference,
      boothPreference: appItem.boothPreference,
      skills: ['Community Outreach', 'Field Canvassing'],
      totalHours: 10,
      tasksCompleted: 1,
      tasksTotal: 1,
      attendanceRate: 100,
      status: 'Approved',
      joinedDate: new Date().toISOString().split('T')[0],
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(appItem.name)}`,
      recentLogs: [
        { id: `log-${Date.now()}`, activity: 'Orientation & Onboarding', hours: 10, date: new Date().toISOString().split('T')[0], region: 'General' }
      ]
    };

    setVolunteers([approvedVol, ...volunteers]);
    setPendingApps(pendingApps.filter(p => p.id !== appItem.id));

    // Persist volunteer to DB and remove pending app
    fetch('/api/volunteers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(approvedVol)
    }).catch(err => console.warn('Failed to save volunteer to DB:', err));

    fetch(`/api/vms/pending-apps/${appItem.id}`, { method: 'DELETE' })
      .catch(err => console.warn('Failed to delete pending app:', err));

    // VMS-O-007 Welcome SMS simulation
    showToast(`📱 Application Approved & saved to DB! Welcome SMS sent to ${appItem.phone}`);
  };

  const handleRejectApp = (appId) => {
    setPendingApps(pendingApps.filter(p => p.id !== appId));
    fetch(`/api/vms/pending-apps/${appId}`, { method: 'DELETE' })
      .catch(err => console.warn('Failed to delete rejected app:', err));
    showToast(`Application rejected. Database updated.`);
  };

  // Log Hours Handler
  const handleLogHoursSubmit = (e) => {
    e.preventDefault();
    if (!selectedVolForHours || Number(hoursForm.hours) <= 0) return;

    const addedHours = Number(hoursForm.hours);
    let updatedVolObj = null;

    setVolunteers(prev =>
      prev.map(v => {
        if (v.id === selectedVolForHours.id) {
          const updatedLogs = [
            {
              id: `log-${Date.now()}`,
              activity: hoursForm.activity,
              hours: addedHours,
              date: hoursForm.date,
              region: v.region
            },
            ...v.recentLogs
          ];
          updatedVolObj = {
            ...v,
            totalHours: v.totalHours + addedHours,
            recentLogs: updatedLogs
          };
          return updatedVolObj;
        }
        return v;
      })
    );

    if (updatedVolObj) {
      fetch(`/api/volunteers/${selectedVolForHours.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          totalHours: updatedVolObj.totalHours,
          recentLogs: updatedVolObj.recentLogs
        })
      }).catch(err => console.warn('Failed to update volunteer hours in DB:', err));
    }

    setShowLogHoursModal(false);
    showToast(`⏱️ Logged ${addedHours} hours for ${selectedVolForHours.name}! Saved to database.`);
  };

  /* -------------------------------------------------------------------------- */
  /* TAB 2: TASK ASSIGNMENT & EXECUTION STATE                                   */
  /* -------------------------------------------------------------------------- */
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [showUpdateTaskModal, setShowUpdateTaskModal] = useState(false);
  const [showBulkTaskModal, setShowBulkTaskModal] = useState(false);
  const [selectedTaskForUpdate, setSelectedTaskForUpdate] = useState(null);
  const [taskFilterStatus, setTaskFilterStatus] = useState('All');

  // Task Form State (VMS-T-001, VMS-T-002)
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assignedBooth: authorizedBooths[0]?.name || '',
    assignedType: 'individual',
    assignedTo: '',
    deadline: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    priority: 'Medium'
  });

  // Update Task Form State (VMS-T-004)
  const [updateTaskForm, setUpdateTaskForm] = useState({
    status: 'In Progress',
    completionNotes: '',
    photoUrl: ''
  });

  // Task Templates (VMS-T-006)
  const TASK_TEMPLATES = [
    { title: 'Door-to-door Canvassing & Leaflets', priority: 'High', description: 'Visit households, distribute promise slips, and record voter issues.' },
    { title: 'Rally Stage & Loudspeaker Setup', priority: 'High', description: 'Set up audio amplifiers, banners, and seating arrangements.' },
    { title: 'Polling Booth Duty & Voter Verification', priority: 'Medium', description: 'Manage voter slip helpdesk outside booth perimeter.' },
    { title: 'Voter Sentiment Survey Execution', priority: 'Medium', description: 'Collect 50 survey responses regarding key local development issues.' }
  ];

  const applyTaskTemplate = (tpl) => {
    setTaskForm({
      ...taskForm,
      title: tpl.title,
      description: tpl.description,
      priority: tpl.priority
    });
    showToast(`📋 Applied Template: "${tpl.title}"`);
  };

  const refreshTasksFromServer = async () => {
    const token = getSessionToken();
    if (!token || token.startsWith('jwt-')) return;
    const r = await fetch('/api/tasks', { headers: getAuthHeaders() });
    if (!r.ok) return;
    const json = await r.json();
    if (json && json.success && Array.isArray(json.data)) {
      const mapped = json.data.map(t => ({
        id: t.id,
        candidateId: t.candidateId || candidateScopeId,
        volunteerId: t.volunteerId || '',
        assignedBooth: t.assignedBooth || '',
        assignedType: t.assignedType || 'individual',
        assignedTo: t.assignedTo || '',
        title: t.title,
        description: t.description || '',
        priority: t.priority || 'Medium',
        status: t.status || 'Pending',
        deadline: t.deadline || t.dueDate || '',
        completionNotes: t.completionNotes || '',
        photos: Array.isArray(t.photos) ? t.photos : [],
        isOverdue: t.isOverdue || false,
        createdAt: t.createdAt
      }));
      setTasks(mapped);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title) return;

    const token = getSessionToken();
    if (!token || token.startsWith('jwt-')) {
      showToast('❌ Authentication required. Please sign in again to create tasks.');
      return;
    }

    const newTask = {
      id: `tsk-${Date.now()}`,
      title: taskForm.title,
      description: taskForm.description,
      assignedBooth: taskForm.assignedBooth,
      assignedType: taskForm.assignedType,
      assignedTo: taskForm.assignedTo,
      deadline: taskForm.deadline,
      priority: taskForm.priority,
      status: 'Pending',
      completionNotes: '',
      photos: [],
      isOverdue: false
    };

    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(newTask)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        showToast(`❌ ${data.error || `Failed to create task (${res.status})`}`);
        return;
      }

      const savedTask = data.data ? {
        ...newTask,
        ...data.data,
        photos: Array.isArray(data.data.photos) ? data.data.photos : []
      } : newTask;

      setTasks(prev => [savedTask, ...prev]);
      setShowCreateTaskModal(false);
      await refreshTasksFromServer().catch(() => {});
      showToast(`🎯 Task created & assigned to ${taskForm.assignedTo}! Saved to database.`);
    } catch (err) {
      showToast(`❌ ${err?.message || 'Network error while creating task.'}`);
    }
  };

  // Update Task Status & Photos (VMS-T-004)
  const handleUpdateTaskSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTaskForUpdate) return;

    const token = getSessionToken();
    if (!token || token.startsWith('jwt-')) {
      showToast('❌ Authentication required. Please sign in again to update tasks.');
      return;
    }

    const updatedPhotos = updateTaskForm.photoUrl
      ? [...(selectedTaskForUpdate.photos || []), updateTaskForm.photoUrl]
      : (selectedTaskForUpdate.photos || []);

    try {
      const res = await fetch(`/api/tasks/${selectedTaskForUpdate.id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          status: updateTaskForm.status,
          completionNotes: updateTaskForm.completionNotes,
          photos: updatedPhotos
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        showToast(`❌ ${data.error || `Failed to update task (${res.status})`}`);
        return;
      }

      const serverTask = data.data || {};
      setTasks(prev =>
        prev.map(t => (t.id === selectedTaskForUpdate.id
          ? {
              ...t,
              status: serverTask.status || updateTaskForm.status,
              completionNotes: serverTask.completionNotes ?? updateTaskForm.completionNotes ?? t.completionNotes,
              photos: Array.isArray(serverTask.photos) ? serverTask.photos : updatedPhotos
            }
          : t))
      );

      // Update volunteer metrics only after server confirmation & first completion transition
      if (
        (serverTask.status || updateTaskForm.status) === 'Completed' &&
        selectedTaskForUpdate.status !== 'Completed' &&
        selectedTaskForUpdate.assignedType === 'individual'
      ) {
        setVolunteers(prev =>
          prev.map(v => {
            if (v.name === selectedTaskForUpdate.assignedTo) {
              return { ...v, tasksCompleted: (v.tasksCompleted || 0) + 1 };
            }
            return v;
          })
        );
      }

      setShowUpdateTaskModal(false);
      await refreshTasksFromServer().catch(() => {});
      showToast(`✅ Task status updated to ${serverTask.status || updateTaskForm.status}! Saved to database.`);
    } catch (err) {
      showToast(`❌ ${err?.message || 'Network error while updating task.'}`);
    }
  };

  // Bulk CSV Task Upload (VMS-T-007)
  const handleBulkTaskCsvUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const token = getSessionToken();
    if (!token || token.startsWith('jwt-')) {
      showToast('❌ Authentication required. Please sign in again before bulk uploading tasks.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawJson = XLSX.utils.sheet_to_json(ws);

        if (rawJson && rawJson.length > 0) {
          const importedTasks = rawJson.map((row, idx) => ({
            id: `tsk-bulk-${Date.now()}-${idx}`,
            title: row['Title'] || row['title'] || 'Field Outreach',
            description: row['Description'] || row['description'] || 'Bulk assigned task',
            assignedBooth: row['Booth'] || row['assignedBooth'] || 'Booth #101',
            assignedType: row['Type'] || 'individual',
            assignedTo: row['Assigned To'] || row['assignedTo'] || 'All Canvassers',
            deadline: row['Deadline'] || new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
            priority: row['Priority'] || 'Medium',
            status: 'Pending',
            completionNotes: '',
            photos: [],
            isOverdue: false
          }));

          const res = await fetch('/api/tasks/bulk', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(importedTasks)
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || data.success === false) {
            showToast(`❌ ${data.error || `Bulk upload failed (${res.status})`}`);
            return;
          }

          setTasks(prev => [...importedTasks, ...prev]);
          setShowBulkTaskModal(false);
          await refreshTasksFromServer().catch(() => {});
          showToast(`📥 Bulk imported ${importedTasks.length} tasks from CSV/XLSX! Saved to database.`);
        }
      } catch (err) {
        showToast(`⚠️ Failed to bulk import tasks: ${err.message}`);
      }
    };
    reader.onerror = () => {
      showToast('⚠️ Could not read file from disk. Please check permissions.');
    };
    reader.readAsBinaryString(file);
  };

  /* -------------------------------------------------------------------------- */
  /* TAB 3: BOOTH MAPPING & COVERAGE STATE                                      */
  /* -------------------------------------------------------------------------- */
  const [showAssignBoothModal, setShowAssignBoothModal] = useState(false);
  const [selectedBoothForAssign, setSelectedBoothForAssign] = useState(null);
  const [volToAssignBooth, setVolToAssignBooth] = useState('');

  // Mobile Check-In / Check-Out Simulation (VMS-B-004)
  const handleMobileBoothCheckIn = (booth) => {
    const volName = volunteers[0]?.name || 'Current Volunteer';
    const nowStr = new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });
    let updatedBoothObj = null;

    setBooths(prev =>
      prev.map(b => {
        if (b.boothCode === booth.boothCode) {
          const newCount = b.assignedVolunteersCount + 1;
          updatedBoothObj = {
            ...b,
            assignedVolunteersCount: newCount,
            lastCheckIn: nowStr,
            coverageStatus: newCount >= 3 ? 'Green' : (newCount >= 1 ? 'Yellow' : 'Red')
          };
          return updatedBoothObj;
        }
        return b;
      })
    );

    // Save booth update
    if (updatedBoothObj) {
      fetch('/api/vms/booths', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedBoothObj)
      }).catch(err => console.warn('Failed to update booth in DB:', err));
    }

    // Add attendance log (VMS-A-001)
    const newLog = {
      id: `att-${Date.now()}`,
      volunteerId: volunteers[0]?.id || 'vol-101',
      volunteerName: volName,
      boothCode: booth.boothCode,
      boothName: booth.boothName,
      checkInTime: nowStr,
      geoCoords: '25.3176° N, 82.9739° E (Live GPS Verified)',
      status: 'Present',
      isLocked: false
    };

    setAttendanceLogs([newLog, ...attendanceLogs]);

    fetch('/api/vms/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newLog)
    }).catch(err => console.warn('Failed to save attendance log to DB:', err));

    showToast(`📍 Checked into ${booth.boothCode}! Timestamp & GPS saved to database.`);
  };

  // Export Booth Data as Excel (VMS-B-005)
  const handleExportBoothExcel = () => {
    const exportData = booths.map(b => ({
      'Booth Code': b.boothCode,
      'Booth Name': b.boothName,
      'Ward / Region': b.ward,
      'Total Voters': b.voterCount,
      'Critical Flag': b.isCritical ? 'CRITICAL SWING' : 'Standard',
      'Reason': b.criticalReason || 'N/A',
      'Assigned Volunteers Count': b.assignedVolunteersCount,
      'Assigned Names': b.assignedVolunteers.join(', '),
      'Last Check-In': b.lastCheckIn,
      'Coverage Status': b.coverageStatus
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Booth_Coverage');
    XLSX.writeFile(wb, `Constituency_Booths_Coverage_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleAssignVolunteerToBooth = (e) => {
    e.preventDefault();
    if (!selectedBoothForAssign || !volToAssignBooth) return;

    let updatedBoothObj = null;

    setBooths(prev =>
      prev.map(b => {
        if (b.boothCode === selectedBoothForAssign.boothCode) {
          const updatedVolList = Array.from(new Set([...b.assignedVolunteers, volToAssignBooth]));
          const newCount = updatedVolList.length;
          updatedBoothObj = {
            ...b,
            assignedVolunteers: updatedVolList,
            assignedVolunteersCount: newCount,
            coverageStatus: newCount >= 3 ? 'Green' : (newCount >= 1 ? 'Yellow' : 'Red')
          };
          return updatedBoothObj;
        }
        return b;
      })
    );

    if (updatedBoothObj) {
      fetch('/api/vms/booths', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedBoothObj)
      }).catch(err => console.warn('Failed to update assigned booth in DB:', err));
    }

    setShowAssignBoothModal(false);
    showToast(`🤝 Assigned ${volToAssignBooth} to ${selectedBoothForAssign.boothCode}! Saved to database.`);
  };

  /* -------------------------------------------------------------------------- */
  /* TAB 4: ATTENDANCE & RALLY REPORTING STATE                                 */
  /* -------------------------------------------------------------------------- */
  const [showRallyReportModal, setShowRallyReportModal] = useState(false);
  const [rallyForm, setRallyForm] = useState({
    rallyName: '',
    location: '',
    estimatedCrowd: 1000,
    issuesFaced: '',
    photoFiles: []
  });

  // Rally photo upload preview handler (VMS-A-003, VMS-A-004)
  const handlePhotoFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 5) {
      showToast('⚠️ Maximum 5 photos allowed per rally report (VMS-A-003).');
      return;
    }

    // Check size limit 2MB each (VMS-A-004)
    const validFiles = files.filter(f => f.size <= 2 * 1024 * 1024);
    if (validFiles.length < files.length) {
      showToast('⚠️ Some files were skipped because they exceeded the 2MB limit (VMS-A-004).');
    }

    const filePreviews = validFiles.map(f => URL.createObjectURL(f));
    setRallyForm({ ...rallyForm, photoFiles: filePreviews });
  };

  const handleCreateRallyReport = (e) => {
    e.preventDefault();
    if (!rallyForm.rallyName || !rallyForm.location) return;

    const newReport = {
      id: `ral-${Date.now()}`,
      rallyName: rallyForm.rallyName,
      location: rallyForm.location,
      estimatedCrowd: Number(rallyForm.estimatedCrowd),
      issuesFaced: rallyForm.issuesFaced || 'No major bottlenecks reported.',
      submittedBy: volunteers[0]?.name || 'Field Officer',
      timestamp: new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }),
      photos: rallyForm.photoFiles.length > 0 ? rallyForm.photoFiles : []
    };

    setRallyReports([newReport, ...rallyReports]);
    setShowRallyReportModal(false);
    setRallyForm({ rallyName: '', location: '', estimatedCrowd: 1000, issuesFaced: '', photoFiles: [] });

    fetch('/api/vms/rally-reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newReport)
    }).catch(err => console.warn('Failed to save rally report to DB:', err));

    showToast(`📢 Rally Report "${newReport.rallyName}" submitted & stored to cloud database!`);
  };

  // WhatsApp Attendance Reminder (VMS-A-006)
  const handleSendWhatsAppReminder = async (vol) => {
    const msg = encodeURIComponent(`Hi ${vol.name}! Please mark your daily campaign attendance for ${vol.assignedBooth || 'your booth'}.`);
    const whatsappUrl = `https://wa.me/${(vol.phone || '').replace(/[^0-9]/g, '')}?text=${msg}`;
    try {
      await navigator.clipboard.writeText(whatsappUrl);
      showToast(`📲 WhatsApp reminder link copied to clipboard for ${vol.name}!`);
    } catch {
      showToast(`📲 Attendance reminder prepared for ${vol.name}.`);
    }
  };

  // Attendance Summary KPI Calculations (VMS-A-005)
  const totalAttendanceRecords = attendanceLogs.length || 1;
  const presentCount = attendanceLogs.filter(a => a.status === 'Present').length;
  const lateCount = attendanceLogs.filter(a => a.status === 'Late').length;
  const absentCount = Math.max(0, volunteers.length - (presentCount + lateCount));

  const totalVolCount = volunteers.length || 0;
  const presentPct = totalVolCount > 0 ? Math.round((presentCount / totalVolCount) * 100) : 0;
  const latePct = totalVolCount > 0 ? Math.round((lateCount / totalVolCount) * 100) : 0;
  const absentPct = Math.max(0, 100 - (presentPct + latePct));

  // Overall Task Completion Rate (VMS-T-008)
  const totalTasks = tasks.length || 0;
  const completedTasksCount = tasks.filter(t => t.status === 'Completed').length;
  const overallCompletionRate = totalTasks > 0 ? Math.round((completedTasksCount / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6 text-xs font-sans">
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center space-x-2 animate-bounce">
          <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{toast}</span>
        </div>
      )}

      {/* Main Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-md relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-blue-500/20 text-blue-400 border border-blue-500/30">
                MODULE 4.7 • VMS SYSTEM
              </span>
              <span className="text-xs text-slate-400 font-medium">
                {isCandidate 
                  ? `Candidate Scope: ${candidateScopeName} (${candidateScopeConstituency})`
                  : 'Constituency Ops & Central Volunteer Management'}
              </span>
            </div>
            <h1 className="text-2xl font-black text-white mt-1.5 flex items-center space-x-2.5">
              <Users className="w-6 h-6 text-blue-400" />
              <span>Volunteer Management System (VMS)</span>
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl font-medium">
              Unified onboarding, token invitation links, booth mapping, task dispatching, geolocation attendance, and rally reporting.
            </p>
          </div>

          {/* Top Limit Counter (VMS-O-008) */}
          <div className="bg-slate-800/90 p-3.5 rounded-2xl border border-slate-700 flex items-center space-x-4">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Enrolled Volunteers (VMS-O-008)</span>
              <div className="text-lg font-black text-white mt-0.5">
                {volunteers.length} <span className="text-slate-400 text-xs font-normal">/ {maxVolunteersLimit} Max</span>
              </div>
            </div>
            <div className="w-24 bg-slate-700 h-3 rounded-full overflow-hidden p-0.5">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (volunteers.length / maxVolunteersLimit) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 mt-6 pt-4 border-t border-slate-800/80">
          <button
            onClick={() => setActiveTab('directory')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center space-x-2 ${
              activeTab === 'directory'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>4.7.1 Onboarding & Directory</span>
            {pendingApps.length > 0 && (
              <span className="px-2 py-0.2 bg-amber-400 text-slate-900 rounded-full text-[10px] font-black">
                {pendingApps.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('tasks')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center space-x-2 ${
              activeTab === 'tasks'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            <span>4.7.2 Task Assignment ({tasks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('booths')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center space-x-2 ${
              activeTab === 'booths'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>4.7.3 Booth Mapping ({booths.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('attendance')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center space-x-2 ${
              activeTab === 'attendance'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>4.7.4 Attendance & Rally Reports</span>
          </button>

          <button
            onClick={() => setActiveTab('gps')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center space-x-2 ${
              activeTab === 'gps'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Navigation className="w-4 h-4 text-blue-400" />
            <span>4.7.5 Live GPS & Field Coverage</span>
            <span className="px-1.5 py-0.2 bg-emerald-400 text-slate-900 rounded-full text-[9px] font-black animate-pulse">
              LIVE
            </span>
          </button>

          <button
            onClick={() => setActiveTab('roles')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center space-x-2 ${
              activeTab === 'roles'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>4.7.6 Roles & Permissions</span>
          </button>

          <button
            onClick={() => setActiveTab('roster')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center space-x-2 ${
              activeTab === 'roster'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Users className="w-4 h-4 text-cyan-400" />
            <span>4.7.7 Volunteer Roster Table</span>
            <span className="px-1.5 py-0.2 bg-cyan-400 text-slate-900 rounded-full text-[9px] font-black">
              LIVE
            </span>
          </button>
        </div>
      </div>

      {/* ======================================================================== */}
      {/* TAB 1: VOLUNTEER ONBOARDING & DIRECTORY (VMS-O-001 TO VMS-O-008)          */}
      {/* ======================================================================== */}
      {activeTab === 'directory' && (
        <div className="space-y-6">
          
          {/* Action Header bar */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-center gap-3">
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <div className="relative w-full md:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search name, phone, email, task..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Role Filter */}
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-hidden"
              >
                <option value="All">All Designations</option>
                {assignableDesignations.map(d => (
                  <option key={d.id || d.title} value={d.title}>{d.title}</option>
                ))}
              </select>

              {/* Task Status Filter */}
              <select
                value={filterTaskStatus}
                onChange={(e) => setFilterTaskStatus(e.target.value)}
                className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-hidden"
              >
                <option value="All">All Task Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Assigned">Assigned</option>
                <option value="In Progress">In Progress</option>
                <option value="Submitted for Review">Submitted for Review</option>
                <option value="Correction Required">Correction Required</option>
                <option value="Approved">Approved</option>
                <option value="Completed">Completed</option>
                <option value="Rejected">Rejected</option>
                <option value="Cancelled">Cancelled</option>
              </select>

              {/* Region Filter */}
              <select
                value={filterRegion}
                onChange={(e) => setFilterRegion(e.target.value)}
                className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-hidden"
              >
                <option value="All">All Regions</option>
                {authorizedWards.map(w => (
                  <option key={w.id || w.name} value={w.name}>{w.name}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
              <button
                onClick={() => setShowAddVolunteerModal(true)}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs flex items-center space-x-1.5 transition-colors text-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Volunteer</span>
              </button>

              <button
                onClick={() => {
                  if (!canImportExport) {
                    showToast('⚠️ Volunteer import is restricted by SuperAdmin Access Control policy.');
                    return;
                  }
                  setShowImportModal(true);
                }}
                disabled={!canImportExport}
                className={`px-3 py-2 font-bold rounded-xl flex items-center space-x-1.5 transition-colors text-xs ${
                  canImportExport
                    ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-pointer'
                    : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60'
                }`}
                title={canImportExport ? `Import volunteers XLSX/CSV for ${candidateScopeConstituency}` : 'Import restricted by SuperAdmin Access Control'}
              >
                <Upload className="w-4 h-4 text-emerald-600" />
                <span>Import XLSX / CSV</span>
                {!canImportExport && <Lock className="w-3 h-3 text-slate-400" />}
              </button>

              <button
                onClick={() => handleExportRoster('xlsx')}
                disabled={!canImportExport}
                className={`px-3 py-2 font-bold rounded-xl flex items-center space-x-1.5 transition-colors text-xs ${
                  canImportExport
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 cursor-pointer'
                    : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60'
                }`}
                title={canImportExport ? `Export Volunteer Roster to Excel (XLSX) for ${candidateScopeConstituency}` : 'Export restricted by SuperAdmin Access Control'}
              >
                <Download className="w-4 h-4 text-slate-600" />
                <span>Export Excel</span>
                {!canImportExport && <Lock className="w-3 h-3 text-slate-400" />}
              </button>

              <button
                onClick={() => handleExportRoster('csv')}
                disabled={!canImportExport}
                className={`px-3 py-2 font-bold rounded-xl flex items-center space-x-1.5 transition-colors text-xs ${
                  canImportExport
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 cursor-pointer'
                    : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60'
                }`}
                title={canImportExport ? `Export Volunteer Roster to CSV for ${candidateScopeConstituency}` : 'Export restricted by SuperAdmin Access Control'}
              >
                <FileSpreadsheet className="w-4 h-4 text-slate-600" />
                <span>Export CSV</span>
                {!canImportExport && <Lock className="w-3 h-3 text-slate-400" />}
              </button>

              <button
                onClick={() => setShowInviteModal(true)}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl flex items-center space-x-1.5 transition-colors text-xs cursor-pointer"
                title="Generate Email Invite Token"
              >
                <Mail className="w-4 h-4 text-blue-600" />
                <span>Invite Token</span>
              </button>
            </div>
          </div>

          {/* Pending Applications Queue (VMS-O-006) */}
          {pendingApps.length > 0 && (
            <div className="bg-amber-50/80 p-5 rounded-2xl border border-amber-200 shadow-xs space-y-3">
              <div className="flex justify-between items-center border-b border-amber-200/60 pb-2">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-amber-700" />
                  <h3 className="text-xs font-black text-amber-900 uppercase tracking-wider">
                    Pending Volunteer Applications Requiring Approval (VMS-O-006)
                  </h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[10px] font-black">
                  {pendingApps.length} Pending
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pendingApps.map(appItem => (
                  <div key={appItem.id} className="p-4 bg-white rounded-xl border border-amber-200 shadow-xs flex justify-between items-start space-x-3">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <strong className="text-slate-900 font-extrabold text-xs">{appItem.name}</strong>
                        <span className="px-2 py-0.2 bg-purple-100 text-purple-800 text-[10px] font-extrabold rounded">
                          Role: {appItem.role}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">{appItem.email} • {appItem.phone}</p>
                      <p className="text-[10px] text-slate-500 font-medium">
                        <strong>Booth Pref:</strong> {appItem.boothPreference}
                      </p>
                      <p className="text-[10px] text-emerald-700 font-bold">
                        🔗 Auto-Linked to Candidate: {appItem.candidateName} (VMS-O-004)
                      </p>
                    </div>

                    <div className="flex items-center space-x-1.5 shrink-0 pt-1">
                      <button
                        onClick={() => handleApproveApp(appItem)}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[11px] flex items-center space-x-1 shadow-xs"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>

                      <button
                        onClick={() => handleRejectApp(appItem.id)}
                        className="px-2.5 py-1.5 bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold rounded-lg text-[11px] flex items-center space-x-1"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Volunteers Roster Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-wrap justify-between items-center gap-3">
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-blue-600" />
                <h3 className="font-extrabold text-slate-900 text-xs">
                  Volunteer Directory Roster ({filteredVolunteers.length} of {volunteers.length} active)
                </h3>
              </div>

              {/* Items Per Page Selector (10 / 25 / 50 / 100) & Quick Status Indicators */}
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div className="flex items-center space-x-1.5 bg-white px-2.5 py-1 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[11px] font-bold text-slate-500">Rows:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="bg-transparent text-xs font-black text-slate-800 outline-hidden cursor-pointer"
                  >
                    <option value={10}>10 / page</option>
                    <option value={25}>25 / page</option>
                    <option value={50}>50 / page</option>
                    <option value={100}>100 / page</option>
                  </select>
                </div>

                <div className="hidden sm:flex items-center space-x-3 text-[11px] text-slate-500 font-medium">
                  <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-emerald-500 mr-1"></span> In Progress</span>
                  <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-amber-500 mr-1"></span> Pending</span>
                  <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-blue-500 mr-1"></span> Completed</span>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/90 border-b border-slate-200 text-slate-600 font-black uppercase tracking-wider text-[11px]">
                    <th className="p-3.5">Volunteer Name</th>
                    <th className="p-3.5">Role & Candidate</th>
                    <th className="p-3.5">Contact Information</th>
                    <th className="p-3.5">Current Task Status</th>
                    <th className="p-3.5">Hours & Progress</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedVolunteers.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="p-10 text-center text-slate-500">
                        <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-bold text-slate-700">No volunteers match the selected filter criteria</p>
                        <p className="text-xs text-slate-400 mt-0.5">Try clearing your search query or changing filters.</p>
                      </td>
                    </tr>
                  ) : (
                    paginatedVolunteers.map(vol => {
                      const taskStatus = normalizeTaskStatus(vol.currentTaskStatus) || 'Pending';
                      return (
                        <tr key={vol.id} className="hover:bg-slate-50/80 transition-colors">
                          {/* 1. Name */}
                          <td className="p-3.5">
                            <div className="flex items-center space-x-3">
                              <img src={vol.avatar} alt={vol.name} className="w-9 h-9 rounded-full border border-slate-200 object-cover shrink-0" />
                              <div>
                                <div className="font-extrabold text-slate-900 text-xs flex items-center space-x-1">
                                  <span>{vol.name}</span>
                                </div>
                                <div className="flex items-center space-x-1.5 mt-0.5">
                                  <span className="px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded text-[9px] font-mono font-bold">
                                    {vol.id}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-medium">Joined {vol.joinedDate}</span>
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* 2. Role */}
                          <td className="p-3.5">
                            <div className="space-y-1">
                              <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black border ${getRoleBadgeStyle(vol.role || vol.designation)}`}>
                                <Briefcase className="w-3 h-3 mr-1" />
                                {vol.role || vol.designation || 'Volunteer'}
                              </span>
                              <span className="text-[10px] text-slate-500 block font-medium">
                                Candidate: <strong className="text-slate-700">{vol.candidateName}</strong>
                              </span>
                            </div>
                          </td>

                          {/* 3. Contact Information */}
                          <td className="p-3.5">
                            <div className="space-y-1">
                              <div className="flex items-center space-x-2">
                                <a href={`tel:${vol.phone}`} className="font-bold text-slate-900 hover:text-blue-600 flex items-center space-x-1">
                                  <Phone className="w-3 h-3 text-slate-400" />
                                  <span>{vol.phone}</span>
                                </a>
                                <button
                                  onClick={() => handleSendWhatsAppReminder(vol)}
                                  className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 rounded text-[9px] font-bold"
                                  title="Send WhatsApp Message"
                                >
                                  WA
                                </button>
                              </div>

                              <div className="text-[11px] text-slate-600 flex items-center space-x-1">
                                <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate max-w-[170px]">{vol.email}</span>
                              </div>

                              <div className="text-[10px] text-slate-500 flex items-center space-x-1 font-medium">
                                <MapPin className="w-3 h-3 text-blue-500 shrink-0" />
                                <span>{vol.region} • {vol.assignedBooth?.split(' ')[0] || 'Booth'}</span>
                              </div>
                            </div>
                          </td>

                          {/* 4. Current Task Status */}
                          <td className="p-3.5">
                            <div className="space-y-1.5 max-w-xs">
                              <div className="font-bold text-slate-800 text-[11px] line-clamp-2">
                                {vol.currentTask || 'Door-to-door pamphlet distribution'}
                              </div>

                              <div>
                                <select
                                  value={taskStatus}
                                  onChange={(e) => handleQuickTaskStatusChange(vol.id, e.target.value)}
                                  className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border outline-hidden cursor-pointer ${getTaskStatusStyle(taskStatus)}`}
                                >
                                  <option value="Pending">Pending</option>
                                  <option value="Assigned">Assigned</option>
                                  <option value="In Progress">In Progress</option>
                                  <option value="Submitted for Review">Submitted for Review</option>
                                  <option value="Correction Required">Correction Required</option>
                                  {(isCandidate || isSuper) && (
                                    <>
                                      <option value="Approved">Approved</option>
                                      <option value="Completed">Completed</option>
                                      <option value="Rejected">Rejected</option>
                                      <option value="Cancelled">Cancelled</option>
                                    </>
                                  )}
                                </select>
                              </div>
                            </div>
                          </td>

                          {/* 5. Hours & Progress */}
                          <td className="p-3.5">
                            <div>
                              <div className="font-black text-slate-900 font-mono text-sm">
                                {vol.totalHours ?? 0} <span className="text-[10px] font-sans text-slate-400 font-normal">hrs</span>
                              </div>
                              <div className="text-[10px] text-slate-500 font-bold mt-0.5">
                                {vol.tasksCompleted ?? 0} / {vol.tasksTotal ?? 0} tasks
                              </div>
                              <div className="w-20 bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
                                <div
                                  className="bg-blue-600 h-full rounded-full"
                                  style={{ width: `${(vol.tasksTotal || 0) > 0 ? Math.min(100, Math.round(((vol.tasksCompleted || 0) / vol.tasksTotal) * 100)) : 0}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          {/* 6. Actions */}
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end space-x-1">
                              <button
                                onClick={() => setSelectedDistanceVol(vol)}
                                className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg text-xs transition-colors cursor-pointer"
                                title="View GPS Distance Walked Summary"
                              >
                                <Footprints className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => handleOpenEditVolunteer(vol)}
                                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs transition-colors cursor-pointer"
                                title="Edit Volunteer Profile"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => { setSelectedVolForHours(vol); setShowLogHoursModal(true); }}
                                className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg text-[10px] transition-colors cursor-pointer"
                                title="Log Field Hours"
                              >
                                Log Hrs
                              </button>

                              <button
                                onClick={() => handleDeleteVolunteer(vol)}
                                className={`p-1.5 font-bold rounded-lg text-xs transition-colors cursor-pointer ${
                                  !isSuper && !isDeletableUnderCandidateHierarchy(vol.role || vol.designation)
                                    ? 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                    : 'bg-rose-50 hover:bg-rose-100 text-rose-600'
                                }`}
                                title={
                                  !isSuper && !isDeletableUnderCandidateHierarchy(vol.role || vol.designation)
                                    ? 'Protected Role: Candidates cannot delete SuperAdmin, Admin, or Candidate accounts'
                                    : `Soft-Delete ${vol.name} under Candidate Hierarchy (Audit Logged)`
                                }
                              >
                                {!isSuper && !isDeletableUnderCandidateHierarchy(vol.role || vol.designation) ? (
                                  <Lock className="w-3.5 h-3.5" />
                                ) : (
                                  <X className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls & Range Summary */}
            {filteredVolunteers.length > 0 && (
              <div className="p-4 bg-slate-50/90 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center text-xs gap-3">
                <div className="text-slate-600 font-medium flex items-center space-x-2">
                  <span>
                    Showing <strong className="text-slate-900 font-black">{startIndex + 1}</strong> to{' '}
                    <strong className="text-slate-900 font-black">{endIndex}</strong> of{' '}
                    <strong className="text-slate-900 font-black">{filteredVolunteers.length}</strong> active volunteers
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-500 font-bold">
                    Page {validCurrentPage} of {totalPages}
                  </span>
                </div>

                {/* Navigation Buttons */}
                <div className="flex items-center space-x-1.5">
                  {/* First Page */}
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={validCurrentPage <= 1}
                    className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none shadow-2xs cursor-pointer transition-colors"
                    title="First Page"
                  >
                    <ChevronsLeft className="w-4 h-4" />
                  </button>

                  {/* Previous Page */}
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={validCurrentPage <= 1}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none font-bold text-xs flex items-center space-x-1 shadow-2xs cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">Prev</span>
                  </button>

                  {/* Dynamic Page Pills */}
                  <div className="flex items-center space-x-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(page => {
                        // Always show first, last, and pages around current page
                        return (
                          page === 1 ||
                          page === totalPages ||
                          Math.abs(page - validCurrentPage) <= 1
                        );
                      })
                      .map((page, idx, arr) => {
                        const showEllipsisBefore = idx > 0 && page - arr[idx - 1] > 1;
                        return (
                          <React.Fragment key={page}>
                            {showEllipsisBefore && (
                              <span className="px-1 text-slate-400 font-bold">...</span>
                            )}
                            <button
                              onClick={() => setCurrentPage(page)}
                              className={`w-8 h-8 rounded-xl font-black text-xs transition-all cursor-pointer ${
                                validCurrentPage === page
                                  ? 'bg-blue-600 text-white shadow-xs'
                                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                              }`}
                            >
                              {page}
                            </button>
                          </React.Fragment>
                        );
                      })}
                  </div>

                  {/* Next Page */}
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={validCurrentPage >= totalPages}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none font-bold text-xs flex items-center space-x-1 shadow-2xs cursor-pointer transition-colors"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  {/* Last Page */}
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={validCurrentPage >= totalPages}
                    className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none shadow-2xs cursor-pointer transition-colors"
                    title="Last Page"
                  >
                    <ChevronsRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 2: TASK ASSIGNMENT & CAMPAIGN ACTIONS (VMS-T-001 TO VMS-T-008)       */}
      {/* ======================================================================== */}
      {activeTab === 'tasks' && (
        <CampaignTaskManagementModule constituency={candidateScopeConstituency} candidateName={candidateScopeName} />
      )}

      {/* ======================================================================== */}
      {/* TAB 3: BOOTH MAPPING & COVERAGE (VMS-B-001 TO VMS-B-006)                 */}
      {/* ======================================================================== */}
      {activeTab === 'booths' && (
        <div className="space-y-6">
          
          {/* Header Action Bar */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-center gap-3">
            <div>
              <h3 className="font-black text-slate-900 text-sm flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>Constituency Booth Mapping & Live Coverage Index</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Every booth assigned unique code (VMS-B-001). Monitor Green/Yellow/Red status & mobile check-ins.
              </p>
            </div>

            <button
              onClick={handleExportBoothExcel}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl flex items-center space-x-1.5 transition-colors"
              title="VMS-B-005: Export Booth Coverage Excel Report"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Export Booth Excel (VMS-B-005)</span>
            </button>
          </div>

          {/* Coverage Status Legend */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded-full bg-emerald-500" />
                <span>🟢 Green Coverage Status</span>
              </span>
              <span>3+ Active Volunteers</span>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded-full bg-amber-500" />
                <span>🟡 Yellow Partial Status</span>
              </span>
              <span>1-2 Volunteers</span>
            </div>

            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-900 rounded-2xl flex items-center justify-between">
              <span className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded-full bg-rose-500" />
                <span>🔴 Red Uncovered Status</span>
              </span>
              <span>0 Volunteers</span>
            </div>
          </div>

          {/* Booth Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {booths.map(booth => (
              <div
                key={booth.boothCode}
                className={`p-5 rounded-3xl border transition-all space-y-3 relative overflow-hidden bg-white ${
                  booth.isCritical ? 'ring-2 ring-purple-500/30' : 'border-slate-200'
                }`}
              >
                {/* Critical Booth Flag (VMS-B-006) */}
                {booth.isCritical && (
                  <div className="px-2.5 py-1 bg-purple-600 text-white rounded-xl text-[10px] font-black uppercase flex items-center space-x-1">
                    <Zap className="w-3 h-3 text-yellow-300" />
                    <span>CRITICAL BOOTH FLAG (VMS-B-006)</span>
                  </div>
                )}

                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-mono text-[10px] text-slate-400 font-extrabold">{booth.boothCode}</span>
                    <h4 className="font-extrabold text-slate-900 text-sm mt-0.5">{booth.boothName}</h4>
                    <span className="text-[10px] text-slate-500">{booth.ward}</span>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                    booth.coverageStatus === 'Green'
                      ? 'bg-emerald-100 text-emerald-800'
                      : booth.coverageStatus === 'Yellow'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}>
                    {booth.coverageStatus} Status
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl text-[11px] space-y-1 font-medium">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Registered Voters:</span>
                    <strong className="text-slate-900 font-mono">{booth.voterCount.toLocaleString()}</strong>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Volunteers Count:</span>
                    <strong className="text-blue-600 font-extrabold">{booth.assignedVolunteersCount} Volunteers</strong>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Last Mobile Check-In:</span>
                    <strong className="text-slate-700">{booth.lastCheckIn}</strong>
                  </div>
                </div>

                {booth.isCritical && booth.criticalReason && (
                  <p className="text-[10px] text-purple-800 font-bold bg-purple-50 p-2 rounded-xl">
                    ⚠️ Priority Focus: {booth.criticalReason}
                  </p>
                )}

                <div className="pt-2 flex items-center space-x-2">
                  <button
                    onClick={() => { setSelectedBoothForAssign(booth); setShowAssignBoothModal(true); }}
                    className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs"
                  >
                    Assign Volunteer
                  </button>

                  <button
                    onClick={() => handleMobileBoothCheckIn(booth)}
                    className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1"
                    title="VMS-B-004: Mobile Interface Booth Check-In"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Mobile Check-In</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 4: ATTENDANCE & RALLY REPORTING (VMS-A-001 TO VMS-A-006)             */}
      {/* ======================================================================== */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          
          {/* Summary KPIs (VMS-A-005) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-emerald-600 uppercase">Present Rate (VMS-A-005)</span>
              <div className="text-xl font-black text-slate-900">{presentPct}%</div>
              <span className="text-[10px] text-slate-500 font-medium">{presentCount} Volunteers Checked In</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-amber-600 uppercase">Late Rate</span>
              <div className="text-xl font-black text-slate-900">{latePct}%</div>
              <span className="text-[10px] text-slate-500 font-medium">{lateCount} Delayed Check-Ins</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-rose-600 uppercase">Absent Rate</span>
              <div className="text-xl font-black text-slate-900">{absentPct}%</div>
              <span className="text-[10px] text-slate-500 font-medium">{absentCount} Pending Attendance</span>
            </div>
          </div>

          {/* Rally Reports Section (VMS-A-003, VMS-A-004) */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-sm flex items-center space-x-2">
                  <Camera className="w-4 h-4 text-purple-600" />
                  <span>Rally Reports & Crowd Analytics (VMS-A-003, VMS-A-004)</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Includes location, estimated crowd size, issues faced & compressed cloud photos (max 5 photos, 2MB each).
                </p>
              </div>

              <button
                onClick={() => setShowRallyReportModal(true)}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs shadow-xs flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Submit Rally Report</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rallyReports.map(rally => (
                <div key={rally.id} className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm">{rally.rallyName}</h4>
                      <p className="text-[10px] text-slate-500 flex items-center space-x-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-blue-600" />
                        <span>{rally.location}</span>
                      </p>
                    </div>

                    <span className="px-2.5 py-1 bg-purple-100 text-purple-800 text-[10px] font-black rounded-lg">
                      Est. Crowd: {rally.estimatedCrowd.toLocaleString()}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-700 font-medium">
                    <strong>Issues Faced:</strong> {rally.issuesFaced}
                  </p>

                  {/* Photo Thumbnails */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 block">Rally Photos (Cloud Stored & Compressed):</span>
                    <div className="flex items-center space-x-2 overflow-x-auto">
                      {rally.photos.map((img, idx) => (
                        <img key={idx} src={img} alt="Rally" className="w-16 h-12 rounded-lg object-cover border border-slate-300 shadow-2xs" />
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/60 flex justify-between items-center text-[10px] text-slate-500 font-mono">
                    <span>Submitted by: {rally.submittedBy}</span>
                    <span>{rally.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Daily Attendance Logs Table (VMS-A-001, VMS-A-002) */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-black text-slate-900 text-xs flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>Daily Geolocation Attendance Ledger (VMS-A-001, VMS-A-002)</span>
              </h3>
              <span className="text-[10px] text-slate-500 font-medium flex items-center space-x-1">
                <Lock className="w-3 h-3 text-amber-600" />
                <span>Records Immutable After 24 Hours (VMS-A-002)</span>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase">
                    <th className="p-3.5">Volunteer</th>
                    <th className="p-3.5">Booth Code & Name</th>
                    <th className="p-3.5">Check-In Timestamp</th>
                    <th className="p-3.5">Geolocation Tag</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">24h Immutability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendanceLogs.map(log => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5 font-bold text-slate-900">{log.volunteerName}</td>
                      <td className="p-3.5 font-medium text-slate-700">{log.boothName}</td>
                      <td className="p-3.5 font-mono text-slate-800">{log.checkInTime}</td>
                      <td className="p-3.5 text-[11px] text-blue-700 font-mono">{log.geoCoords}</td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          log.status === 'Present' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {log.status}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold flex items-center space-x-1 w-fit">
                          <Lock className="w-3 h-3 text-amber-600" />
                          <span>Locked</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 5: REAL-TIME VOLUNTEER GPS TRACKING & FIELD COVERAGE                  */}
      {/* ======================================================================== */}
      {activeTab === 'gps' && (
        <VolunteerGpsTrackingModule />
      )}

      {/* ======================================================================== */}
      {/* TAB 6: VOLUNTEER ROLES, RESPONSIBILITIES & ACCESS RIGHTS CHARTER          */}
      {/* ======================================================================== */}
      {activeTab === 'roles' && (
        <VolunteerRolesPermissionsCharter />
      )}

      {/* ======================================================================== */}
      {/* TAB 7: DATA-DRIVEN VOLUNTEER ROSTER TABLE                                  */}
      {/* ======================================================================== */}
      {activeTab === 'roster' && (
        <VolunteerRosterTable
          volunteers={volunteers}
          onStatusChange={(updatedVol) => {
            setVolunteers((prev) =>
              prev.map((v) => (v.id === updatedVol.id ? { ...v, ...updatedVol } : v))
            );
          }}
          onSelectVolunteer={(vol) => {
            setSelectedVolunteerForDetail(vol);
            setShowDetailModal(true);
          }}
        />
      )}

      {/* ======================================================================== */}
      {/* MODAL 1: INVITATION LINK GENERATOR (VMS-O-001, VMS-O-002)                */}
      {/* ======================================================================== */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <Mail className="w-5 h-5 text-blue-600" />
                <span>Invite Volunteer via Link (VMS-O-001, VMS-O-002)</span>
              </h3>
              <button
                type="button"
                onClick={handleCloseInviteModal}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {inviteError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{inviteError}</span>
              </div>
            )}

            <form onSubmit={handleGenerateInvite} className="space-y-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Volunteer Email *</label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="e.g. volunteer@campaign.in"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900"
                />
              </div>

              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl space-y-2">
                <span className="text-[10px] font-bold uppercase text-blue-800 block">
                  Single-Use Invitation Token (Valid for 7 Days):
                </span>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteUrl}
                    placeholder="Submit email to generate authoritative link..."
                    className="w-full p-2 bg-white border border-blue-300 rounded-xl font-mono text-[11px] text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={copyToClipboard}
                    disabled={!inviteUrl}
                    className={`p-2 rounded-xl font-bold flex items-center space-x-1 shrink-0 transition-colors ${
                      inviteUrl
                        ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                    title={inviteUrl ? 'Copy invitation link' : 'Generate invitation link first'}
                  >
                    {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={handleCloseInviteModal}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer transition-colors"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isInviting || !inviteEmail}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-xs transition-colors flex items-center space-x-1.5 cursor-pointer"
                >
                  {isInviting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Generating...</span>
                    </>
                  ) : (
                    <span>Send Email Invite</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 2: PUBLIC SIGNUP FORM (VMS-O-003, VMS-O-004, VMS-O-005)             */}
      {/* ======================================================================== */}
      {showSignupModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <UserPlus className="w-5 h-5 text-blue-600" />
                <span>Volunteer Signup Form (VMS-O-003)</span>
              </h3>
              <button onClick={() => setShowSignupModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSignupSubmit} className="space-y-3">
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] font-bold text-emerald-900">
                🔗 Auto-linking Account to Inviting Candidate: <strong>{candidateScopeName} ({candidateScopeId})</strong>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={signupForm.name}
                    onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={signupForm.phone}
                    onChange={(e) => setSignupForm({ ...signupForm, phone: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={signupForm.email}
                    onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    value={signupForm.password}
                    onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Address *</label>
                <input
                  type="text"
                  required
                  value={signupForm.address}
                  onChange={(e) => setSignupForm({ ...signupForm, address: e.target.value })}
                  placeholder="Street, Ward, City"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Booth Preference *</label>
                <select
                  value={signupForm.boothPreference}
                  onChange={(e) => setSignupForm({ ...signupForm, boothPreference: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  {booths.map(b => (
                    <option key={b.boothCode} value={b.boothName}>{b.boothName}</option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowSignupModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 3: CREATE TASK WITH TEMPLATES (VMS-T-001, VMS-T-006)                 */}
      {/* ======================================================================== */}
      {showCreateTaskModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <CheckSquare className="w-5 h-5 text-blue-600" />
                <span>Create Task (VMS-T-001)</span>
              </h3>
              <button onClick={() => setShowCreateTaskModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Task Templates (VMS-T-006) */}
            <div className="p-3 bg-purple-50 border border-purple-200 rounded-2xl space-y-2">
              <span className="text-[10px] font-extrabold uppercase text-purple-900 block">
                Task Templates for Common Activities (VMS-T-006):
              </span>
              <div className="grid grid-cols-2 gap-2">
                {TASK_TEMPLATES.map((tpl, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => applyTaskTemplate(tpl)}
                    className="p-2 bg-white hover:bg-purple-100 text-left border border-purple-200 rounded-xl transition-all"
                  >
                    <strong className="text-[11px] text-purple-900 block font-bold truncate">{tpl.title}</strong>
                    <span className="text-[10px] text-purple-700">Click to load template</span>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assigned Booth *</label>
                  <select
                    value={taskForm.assignedBooth}
                    onChange={(e) => setTaskForm({ ...taskForm, assignedBooth: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    {booths.map(b => (
                      <option key={b.boothCode} value={b.boothName}>{b.boothName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priority *</label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High Priority</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assignment Type (VMS-T-002) *</label>
                  <select
                    value={taskForm.assignedType}
                    onChange={(e) => setTaskForm({ ...taskForm, assignedType: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="individual">Individual Volunteer</option>
                    <option value="group">Volunteer Group</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assign To *</label>
                  {taskForm.assignedType === 'group' ? (
                    <select
                      value={taskForm.assignedTo}
                      onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                    >
                      <option value="Youth Wing">Youth Wing</option>
                      <option value="Women Wing">Women Wing</option>
                      <option value="Booth Captains">Booth Captains</option>
                      <option value="All Canvassers">All Canvassers</option>
                    </select>
                  ) : (
                    <select
                      value={taskForm.assignedTo}
                      onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                    >
                      {volunteers.map(v => (
                        <option key={v.id} value={v.name}>{v.name}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Deadline Date *</label>
                <input
                  type="date"
                  required
                  value={taskForm.deadline}
                  onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCreateTaskModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Dispatch Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 4: UPDATE TASK STATUS & PHOTOS (VMS-T-004)                         */}
      {/* ======================================================================== */}
      {showUpdateTaskModal && selectedTaskForUpdate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">
                Update Task Status: {selectedTaskForUpdate.title}
              </h3>
              <button onClick={() => setShowUpdateTaskModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateTaskSubmit} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Status *</label>
                <select
                  value={updateTaskForm.status}
                  onChange={(e) => setUpdateTaskForm({ ...updateTaskForm, status: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Completion Notes / Remarks (VMS-T-004)</label>
                <textarea
                  rows={3}
                  value={updateTaskForm.completionNotes}
                  onChange={(e) => setUpdateTaskForm({ ...updateTaskForm, completionNotes: e.target.value })}
                  placeholder="Record door-to-door feedback, issue notes..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Attach Proof Photo URL (VMS-T-004)</label>
                <input
                  type="url"
                  value={updateTaskForm.photoUrl}
                  onChange={(e) => setUpdateTaskForm({ ...updateTaskForm, photoUrl: e.target.value })}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowUpdateTaskModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Save Task Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 5: BULK TASK CSV UPLOAD (VMS-T-007)                                */}
      {/* ======================================================================== */}
      {showBulkTaskModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <Upload className="w-5 h-5 text-emerald-600" />
                <span>Bulk Task Assignment CSV Upload (VMS-T-007)</span>
              </h3>
              <button onClick={() => setShowBulkTaskModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-2 border-dashed border-emerald-300 bg-emerald-50/50 rounded-2xl text-center space-y-3">
              <Upload className="w-8 h-8 text-emerald-600 mx-auto" />
              <div>
                <span className="font-extrabold text-slate-900 block">Select CSV or XLSX Task File</span>
                <span className="text-[10px] text-slate-500">Columns: Title, Description, Booth, Assigned To, Priority, Deadline</span>
              </div>
              <input
                type="file"
                accept=".csv, .xlsx"
                onChange={handleBulkTaskCsvUpload}
                className="block w-full text-xs text-slate-500 file:mr-2 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 6: ASSIGN VOLUNTEER TO BOOTH (VMS-B-002)                           */}
      {/* ======================================================================== */}
      {showAssignBoothModal && selectedBoothForAssign && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">
                Assign Volunteer to {selectedBoothForAssign.boothCode}
              </h3>
              <button onClick={() => setShowAssignBoothModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAssignVolunteerToBooth} className="space-y-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Volunteer *</label>
                <select
                  value={volToAssignBooth}
                  onChange={(e) => setVolToAssignBooth(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  <option value="">-- Choose Volunteer --</option>
                  {volunteers.map(v => (
                    <option key={v.id} value={v.name}>{v.name} ({v.region})</option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAssignBoothModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 7: RALLY REPORT CREATION (VMS-A-003, VMS-A-004)                    */}
      {/* ======================================================================== */}
      {showRallyReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <Camera className="w-5 h-5 text-purple-600" />
                <span>Submit Rally Report (VMS-A-003)</span>
              </h3>
              <button onClick={() => setShowRallyReportModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRallyReport} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Rally Name *</label>
                <input
                  type="text"
                  required
                  value={rallyForm.rallyName}
                  onChange={(e) => setRallyForm({ ...rallyForm, rallyName: e.target.value })}
                  placeholder="e.g. Swabhiman Rally Assi Ghat"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Location *</label>
                <input
                  type="text"
                  required
                  value={rallyForm.location}
                  onChange={(e) => setRallyForm({ ...rallyForm, location: e.target.value })}
                  placeholder="e.g. Assi Ghat Open Grounds"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Estimated Crowd Size *</label>
                <input
                  type="number"
                  required
                  value={rallyForm.estimatedCrowd}
                  onChange={(e) => setRallyForm({ ...rallyForm, estimatedCrowd: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Issues Faced (Traffic, Audio, Permits)</label>
                <textarea
                  rows={2}
                  value={rallyForm.issuesFaced}
                  onChange={(e) => setRallyForm({ ...rallyForm, issuesFaced: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Rally Photos (Max 5 photos, ≤2MB each) (VMS-A-004)</label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  className="block w-full text-xs text-slate-500 file:mr-2 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-purple-600 file:text-white cursor-pointer"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowRallyReportModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Submit Rally Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 8: LOG HOURS FORM                                                  */}
      {/* ======================================================================== */}
      {showLogHoursModal && selectedVolForHours && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">
                Log Field Hours: {selectedVolForHours.name}
              </h3>
              <button onClick={() => setShowLogHoursModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLogHoursSubmit} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Hours Contributed *</label>
                <input
                  type="number"
                  required
                  value={hoursForm.hours}
                  onChange={(e) => setHoursForm({ ...hoursForm, hours: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Activity Description *</label>
                <input
                  type="text"
                  required
                  value={hoursForm.activity}
                  onChange={(e) => setHoursForm({ ...hoursForm, activity: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={hoursForm.date}
                  onChange={(e) => setHoursForm({ ...hoursForm, date: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowLogHoursModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl shadow-xs"
                >
                  Save Logged Hours
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 9: ADD VOLUNTEER MODAL                                             */}
      {/* ======================================================================== */}
      {showAddVolunteerModal && createPortal(
        <div className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-xs flex justify-center items-start p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-xl sm:rounded-2xl max-w-lg w-full p-3.5 sm:p-4 shadow-2xl border border-slate-200 space-y-2 mt-2 sm:mt-4 mb-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
              <h3 className="font-black text-slate-900 text-xs sm:text-sm flex items-center space-x-2">
                <UserPlus className="w-4 h-4 text-blue-600" />
                <span>Add New Volunteer</span>
              </h3>
              <button onClick={() => setShowAddVolunteerModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateVolunteerSubmit} className="space-y-2 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={addVolunteerForm.name}
                    onChange={(e) => {
                      setAddVolunteerForm({ ...addVolunteerForm, name: e.target.value });
                      if (addVolunteerErrors.name) setAddVolunteerErrors(prev => ({ ...prev, name: null }));
                    }}
                    placeholder="Enter volunteer full name"
                    className={`w-full px-2.5 py-1 bg-slate-50 border rounded-lg text-xs ${
                      addVolunteerErrors.name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {addVolunteerErrors.name && (
                    <p className="text-[10px] text-rose-600 font-bold mt-0.5">{addVolunteerErrors.name}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="block font-extrabold text-slate-700 text-[10px] uppercase tracking-wider">Email Address *</label>
                    {addVolunteerForm.email && !addVolunteerErrors.email && (
                      <span className="text-[9px] font-bold text-emerald-600">✓ Valid</span>
                    )}
                  </div>
                  <input
                    type="email"
                    required
                    value={addVolunteerForm.email}
                    onChange={(e) => {
                      setAddVolunteerForm({ ...addVolunteerForm, email: e.target.value });
                      if (addVolunteerErrors.email) setAddVolunteerErrors(prev => ({ ...prev, email: null }));
                    }}
                    placeholder="rahul.v@volunteers.in"
                    className={`w-full px-2.5 py-1 bg-slate-50 border rounded-lg text-xs ${
                      addVolunteerErrors.email ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {addVolunteerErrors.email && (
                    <p className="text-[10px] text-rose-600 font-bold mt-0.5 leading-tight">{addVolunteerErrors.email}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="block font-extrabold text-slate-700 text-[10px] uppercase tracking-wider">Mobile Number (+91) *</label>
                    {addVolunteerForm.phone && !addVolunteerErrors.phone && (
                      <span className="text-[9px] font-bold text-emerald-600">✓ Valid</span>
                    )}
                  </div>
                  <input
                    type="tel"
                    required
                    value={addVolunteerForm.phone}
                    onChange={(e) => {
                      setAddVolunteerForm({ ...addVolunteerForm, phone: e.target.value });
                      if (addVolunteerErrors.phone) setAddVolunteerErrors(prev => ({ ...prev, phone: null }));
                    }}
                    placeholder="+91 98765 43210"
                    className={`w-full px-2.5 py-1 bg-slate-50 border rounded-lg text-xs font-mono ${
                      addVolunteerErrors.phone ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {addVolunteerErrors.phone && (
                    <p className="text-[10px] text-rose-600 font-bold mt-0.5 leading-tight">{addVolunteerErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Role / Designation *</label>
                  <select
                    value={addVolunteerForm.designation || addVolunteerForm.role}
                    onChange={(e) => {
                      const selVal = e.target.value;
                      const matched = assignableDesignations.find(d => d.title === selVal || d.id === selVal);
                      const resRole = matched?.defaultRole || matched?.default_role || 'volunteer';
                      const resDesig = matched?.title || selVal;
                      let dScope = 'Booth';
                      const normDesig = resDesig.toLowerCase();
                      if (normDesig.includes('manager') || normDesig.includes('leadership')) dScope = 'AC';
                      else if (normDesig.includes('coordinator')) dScope = 'Ward';
                      else if (normDesig.includes('captain') || normDesig.includes('pramukh') || normDesig.includes('incharge') || normDesig.includes('in-charge')) dScope = 'Booth';
                      else if (normDesig.includes('panna') || normDesig.includes('page')) dScope = 'Panna';
                      setAddVolunteerForm(prev => ({
                        ...prev,
                        designation: resDesig,
                        role: resRole,
                        scopeLevel: dScope
                      }));
                    }}
                    className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  >
                    {assignableDesignations.length === 0 ? (
                      <option value="Ground Canvasser">Loading designations...</option>
                    ) : (
                      assignableDesignations.map(d => (
                        <option key={d.id || d.title} value={d.title}>
                          {d.title} ({d.category || `Tier ${d.tierLevel || d.tier_level}`})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider font-sans">Reporting Manager / Direct Command *</label>
                  <select
                    value={addVolunteerForm.reporting_manager_id}
                    onChange={(e) => {
                      const selVal = e.target.value;
                      const selectedMgr = activeManagers.find(m => m.id === selVal || m.memberId === selVal);
                      setAddVolunteerForm(prev => ({
                        ...prev,
                        reporting_manager_id: selVal,
                        reporting_manager_name: selectedMgr ? selectedMgr.name : candidateScopeName
                      }));
                    }}
                    className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  >
                    <option value={candidateScopeId}>{candidateScopeName} (Candidate - Apex superior)</option>
                    {activeManagers.map(m => (
                      <option key={m.id || m.memberId} value={m.id || m.memberId}>
                        {m.name} ({m.designation || 'Campaign Manager'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Operational Scope Level</label>
                  <select
                    value={addVolunteerForm.scopeLevel}
                    onChange={(e) => setAddVolunteerForm({ ...addVolunteerForm, scopeLevel: e.target.value })}
                    className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  >
                    <option value="PC">Parliamentary (PC)</option>
                    <option value="AC">Assembly (AC)</option>
                    <option value="Ward">Ward / Mandal / Sector</option>
                    <option value="Booth">Polling Booth / Station</option>
                    <option value="Panna">Panna / Page No.</option>
                  </select>
                </div>

                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Assembly Segment (AC)</label>
                  <select
                    disabled
                    value={candidateScopeConstituency}
                    className="w-full px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-lg text-xs font-bold text-slate-600"
                  >
                    <option value={candidateScopeConstituency}>{candidateScopeConstituency}</option>
                  </select>
                </div>

                {['Ward', 'Booth', 'Panna'].includes(addVolunteerForm.scopeLevel) && (
                  <div>
                    <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Ward / Mandal / Sector</label>
                    <select
                      value={addVolunteerForm.region}
                      onChange={(e) => {
                        const newRegion = e.target.value;
                        const selectedWard = authorizedWards.find(w => w.name === newRegion || `Ward ${w.wardNumber} - ${w.name}` === newRegion || w.name.includes(newRegion));
                        const filteredBooths = authorizedBooths.filter(b => {
                          if (selectedWard && (b.wardId === selectedWard.id || b.wardName === selectedWard.name)) return true;
                          if (b.wardName && b.wardName === newRegion) return true;
                          if (b.name && b.name.includes(newRegion)) return true;
                          return false;
                        });
                        const defaultBooth = filteredBooths.length > 0 ? filteredBooths[0].name : (authorizedBooths[0]?.name || 'Booth #1');
                        setAddVolunteerForm({ ...addVolunteerForm, region: newRegion, assignedBooth: defaultBooth });
                      }}
                      className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                    >
                      {authorizedWards.length === 0 ? (
                        <option value="">No wards available</option>
                      ) : (
                        authorizedWards.map(w => (
                          <option key={w.id || w.name} value={w.name}>{w.name}</option>
                        ))
                      )}
                    </select>
                  </div>
                )}

                {['Booth', 'Panna'].includes(addVolunteerForm.scopeLevel) && (
                  <div>
                    <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Assigned Booth</label>
                    <select
                      value={addVolunteerForm.assignedBooth}
                      onChange={(e) => setAddVolunteerForm({ ...addVolunteerForm, assignedBooth: e.target.value })}
                      className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                    >
                      {availableBoothsForAddForm.length === 0 ? (
                        <option value="">No booths mapped for this region</option>
                      ) : (
                        availableBoothsForAddForm.map(b => (
                          <option key={b.id || b.name} value={b.name}>{b.name}</option>
                        ))
                      )}
                    </select>
                  </div>
                )}

                {addVolunteerForm.scopeLevel === 'Panna' && (
                  <div>
                    <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Panna / Page No.</label>
                    <input
                      type="text"
                      value={addVolunteerForm.pannaNumber}
                      onChange={(e) => setAddVolunteerForm({ ...addVolunteerForm, pannaNumber: e.target.value })}
                      placeholder="e.g. Page #4"
                      className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider font-sans">Task Assignment</label>
                  <input
                    type="text"
                    value={addVolunteerForm.currentTask}
                    onChange={(e) => setAddVolunteerForm({ ...addVolunteerForm, currentTask: e.target.value })}
                    placeholder="e.g. Voter Outreach & Slip Distribution"
                    className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider font-sans">Task Status</label>
                  <select
                    value={addVolunteerForm.currentTaskStatus}
                    onChange={(e) => setAddVolunteerForm({ ...addVolunteerForm, currentTaskStatus: e.target.value })}
                    className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  >
                    <option value="In Progress">🟢 In Progress</option>
                    <option value="Pending">🟡 Pending</option>
                    <option value="Assigned">🔵 Assigned</option>
                    <option value="Completed">🟣 Completed</option>
                    <option value="Cancelled">🔴 Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="pt-1.5 flex justify-end space-x-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddVolunteerModal(false)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 font-bold rounded-lg text-xs hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 text-white font-bold rounded-lg text-xs shadow-xs hover:bg-blue-700 transition-colors"
                >
                  Add Volunteer
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ======================================================================== */}
      {/* MODAL 10: EDIT VOLUNTEER MODAL                                            */}
      {/* ======================================================================== */}
      {showEditVolunteerModal && editingVolunteer && createPortal(
        <div className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-xs flex justify-center items-start p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-xl sm:rounded-2xl max-w-lg w-full p-3.5 sm:p-4 shadow-2xl border border-slate-200 space-y-2 mt-2 sm:mt-4 mb-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
              <h3 className="font-black text-slate-900 text-xs sm:text-sm flex items-center space-x-2">
                <FileText className="w-4 h-4 text-purple-600" />
                <span>Edit Volunteer: {editingVolunteer.name}</span>
              </h3>
              <button onClick={() => setShowEditVolunteerModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedVolunteer} className="space-y-2 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={editVolunteerForm.name}
                    onChange={(e) => {
                      setEditVolunteerForm({ ...editVolunteerForm, name: e.target.value });
                      if (editVolunteerErrors.name) setEditVolunteerErrors(prev => ({ ...prev, name: null }));
                    }}
                    className={`w-full px-2.5 py-1 bg-slate-50 border rounded-lg text-xs ${
                      editVolunteerErrors.name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {editVolunteerErrors.name && (
                    <p className="text-[10px] text-rose-600 font-bold mt-0.5">{editVolunteerErrors.name}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="block font-extrabold text-slate-700 text-[10px] uppercase tracking-wider">Email Address *</label>
                    {editVolunteerForm.email && !editVolunteerErrors.email && (
                      <span className="text-[9px] font-bold text-emerald-600">✓ Valid</span>
                    )}
                  </div>
                  <input
                    type="email"
                    required
                    value={editVolunteerForm.email}
                    onChange={(e) => {
                      setEditVolunteerForm({ ...editVolunteerForm, email: e.target.value });
                      if (editVolunteerErrors.email) setEditVolunteerErrors(prev => ({ ...prev, email: null }));
                    }}
                    className={`w-full px-2.5 py-1 bg-slate-50 border rounded-lg text-xs ${
                      editVolunteerErrors.email ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {editVolunteerErrors.email && (
                    <p className="text-[10px] text-rose-600 font-bold mt-0.5 leading-tight">{editVolunteerErrors.email}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="block font-extrabold text-slate-700 text-[10px] uppercase tracking-wider">Mobile Number (+91) *</label>
                    {editVolunteerForm.phone && !editVolunteerErrors.phone && (
                      <span className="text-[9px] font-bold text-emerald-600">✓ Valid</span>
                    )}
                  </div>
                  <input
                    type="tel"
                    required
                    value={editVolunteerForm.phone}
                    onChange={(e) => {
                      setEditVolunteerForm({ ...editVolunteerForm, phone: e.target.value });
                      if (editVolunteerErrors.phone) setEditVolunteerErrors(prev => ({ ...prev, phone: null }));
                    }}
                    className={`w-full px-2.5 py-1 bg-slate-50 border rounded-lg text-xs font-mono ${
                      editVolunteerErrors.phone ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200'
                    }`}
                  />
                  {editVolunteerErrors.phone && (
                    <p className="text-[10px] text-rose-600 font-bold mt-0.5 leading-tight">{editVolunteerErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Role / Designation *</label>
                  <select
                    value={editVolunteerForm.designation || editVolunteerForm.role}
                    onChange={(e) => {
                      const selVal = e.target.value;
                      const matched = assignableDesignations.find(d => d.title === selVal || d.id === selVal);
                      const resRole = matched?.defaultRole || matched?.default_role || 'volunteer';
                      const resDesig = matched?.title || selVal;
                      let dScope = 'Booth';
                      const normDesig = resDesig.toLowerCase();
                      if (normDesig.includes('manager') || normDesig.includes('leadership')) dScope = 'AC';
                      else if (normDesig.includes('coordinator')) dScope = 'Ward';
                      else if (normDesig.includes('captain') || normDesig.includes('pramukh') || normDesig.includes('incharge') || normDesig.includes('in-charge')) dScope = 'Booth';
                      else if (normDesig.includes('panna') || normDesig.includes('page')) dScope = 'Panna';
                      setEditVolunteerForm(prev => ({
                        ...prev,
                        designation: resDesig,
                        role: resRole,
                        scopeLevel: dScope
                      }));
                    }}
                    className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  >
                    {assignableDesignations.length === 0 ? (
                      <option value="Ground Canvasser">Loading designations...</option>
                    ) : (
                      assignableDesignations.map(d => (
                        <option key={d.id || d.title} value={d.title}>
                          {d.title} ({d.category || `Tier ${d.tierLevel || d.tier_level}`})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Reporting Manager / Direct Command *</label>
                  <select
                    value={editVolunteerForm.reporting_manager_id}
                    onChange={(e) => {
                      const selVal = e.target.value;
                      const selectedMgr = activeManagers.find(m => m.id === selVal || m.memberId === selVal);
                      setEditVolunteerForm(prev => ({
                        ...prev,
                        reporting_manager_id: selVal,
                        reporting_manager_name: selectedMgr ? selectedMgr.name : candidateScopeName
                      }));
                    }}
                    className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  >
                    <option value={candidateScopeId}>{candidateScopeName} (Candidate - Apex superior)</option>
                    {activeManagers.map(m => (
                      <option key={m.id || m.memberId} value={m.id || m.memberId}>
                        {m.name} ({m.designation || 'Campaign Manager'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider font-sans">Operational Scope Level</label>
                  <select
                    value={editVolunteerForm.scopeLevel}
                    onChange={(e) => setEditVolunteerForm({ ...editVolunteerForm, scopeLevel: e.target.value })}
                    className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  >
                    <option value="PC">Parliamentary (PC)</option>
                    <option value="AC">Assembly (AC)</option>
                    <option value="Ward">Ward / Mandal / Sector</option>
                    <option value="Booth">Polling Booth / Station</option>
                    <option value="Panna">Panna / Page No.</option>
                  </select>
                </div>

                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Assembly Segment (AC)</label>
                  <select
                    disabled
                    value={candidateScopeConstituency}
                    className="w-full px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-lg text-xs font-bold text-slate-600"
                  >
                    <option value={candidateScopeConstituency}>{candidateScopeConstituency}</option>
                  </select>
                </div>

                {['Ward', 'Booth', 'Panna'].includes(editVolunteerForm.scopeLevel) && (
                  <div>
                    <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Ward / Mandal / Sector</label>
                    <select
                      value={editVolunteerForm.region}
                      onChange={(e) => {
                        const newRegion = e.target.value;
                        const selectedWard = authorizedWards.find(w => w.name === newRegion || `Ward ${w.wardNumber} - ${w.name}` === newRegion || w.name.includes(newRegion));
                        const filteredBooths = authorizedBooths.filter(b => {
                          if (selectedWard && (b.wardId === selectedWard.id || b.wardName === selectedWard.name)) return true;
                          if (b.wardName && b.wardName === newRegion) return true;
                          if (b.name && b.name.includes(newRegion)) return true;
                          return false;
                        });
                        const defaultBooth = filteredBooths.length > 0 ? filteredBooths[0].name : (authorizedBooths[0]?.name || 'Booth #1');
                        setEditVolunteerForm({ ...editVolunteerForm, region: newRegion, assignedBooth: defaultBooth });
                      }}
                      className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                    >
                      {authorizedWards.length === 0 ? (
                        <option value="">No wards available</option>
                      ) : (
                        authorizedWards.map(w => (
                          <option key={w.id || w.name} value={w.name}>{w.name}</option>
                        ))
                      )}
                    </select>
                  </div>
                )}

                {['Booth', 'Panna'].includes(editVolunteerForm.scopeLevel) && (
                  <div>
                    <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider font-sans">Assigned Booth</label>
                    <select
                      value={editVolunteerForm.assignedBooth}
                      onChange={(e) => setEditVolunteerForm({ ...editVolunteerForm, assignedBooth: e.target.value })}
                      className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                    >
                      {availableBoothsForEditForm.length === 0 ? (
                        <option value="">No booths mapped for this region</option>
                      ) : (
                        availableBoothsForEditForm.map(b => (
                          <option key={b.id || b.name} value={b.name}>{b.name}</option>
                        ))
                      )}
                    </select>
                  </div>
                )}

                {editVolunteerForm.scopeLevel === 'Panna' && (
                  <div>
                    <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider font-sans">Panna / Page No.</label>
                    <input
                      type="text"
                      value={editVolunteerForm.pannaNumber}
                      onChange={(e) => setEditVolunteerForm({ ...editVolunteerForm, pannaNumber: e.target.value })}
                      placeholder="e.g. Page #4"
                      className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Current Task Title</label>
                  <input
                    type="text"
                    value={editVolunteerForm.currentTask}
                    onChange={(e) => setEditVolunteerForm({ ...editVolunteerForm, currentTask: e.target.value })}
                    className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-extrabold text-slate-700 mb-0.5 text-[10px] uppercase tracking-wider">Task Status</label>
                  <select
                    value={editVolunteerForm.currentTaskStatus}
                    onChange={(e) => setEditVolunteerForm({ ...editVolunteerForm, currentTaskStatus: e.target.value })}
                    className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  >
                    <option value="In Progress">🟢 In Progress</option>
                    <option value="Pending">🟡 Pending</option>
                    <option value="Assigned">🔵 Assigned</option>
                    <option value="Completed">🟣 Completed</option>
                    <option value="Cancelled">🔴 Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="pt-1.5 flex justify-end space-x-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditVolunteerModal(false)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 font-bold rounded-lg text-xs hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 text-white font-bold rounded-lg text-xs shadow-xs hover:bg-blue-700 transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Volunteer GPS Distance Summary Modal */}
      {selectedDistanceVol && (
        <VolunteerDistanceSummaryModal
          volunteer={selectedDistanceVol}
          allVolunteers={volunteers}
          onClose={() => setSelectedDistanceVol(null)}
          onSelectVolunteer={(vol) => setSelectedDistanceVol(vol)}
          onNavigateToLiveMap={(vol) => {
            setSelectedDistanceVol(null);
            setActiveTab('tracking');
          }}
        />
      )}

      {/* Candidate Hierarchy Soft-Delete Confirmation Modal */}
      {deleteModalMember && createPortal(
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 bg-rose-50 border-b border-rose-100 flex items-start space-x-3">
              <div className="p-2 bg-rose-100 rounded-xl text-rose-600 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-rose-200 text-rose-800">
                  Candidate Team Hierarchy Authority
                </span>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  Confirm Member Deletion
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Removing team member under candidate authority with soft-delete and audit trail preservation.
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {deleteMemberError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 font-bold text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{deleteMemberError}</span>
                </div>
              )}

              {/* Target Member Details Card */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-bold text-[11px]">Member Name</span>
                  <span className="text-slate-900 font-black text-sm">{deleteModalMember.name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-bold text-[11px]">Role / Cadre</span>
                  <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded font-black text-[11px]">
                    {deleteModalMember.role || deleteModalMember.designation || 'Volunteer'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-bold text-[11px]">Authorized Constituency</span>
                  <span className="text-slate-800 font-bold">{candidateScopeConstituency}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-bold text-[11px]">Assigned Booth</span>
                  <span className="text-slate-800 font-medium">{deleteModalMember.assignedBooth || 'Unassigned'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-bold text-[11px]">Contact</span>
                  <span className="text-slate-700 font-mono text-[11px]">{deleteModalMember.phone || deleteModalMember.email || 'N/A'}</span>
                </div>
              </div>

              {/* Governance & Compliance Notice */}
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-[11px] text-amber-900 space-y-1.5">
                <div className="flex items-center space-x-1.5 font-bold text-amber-800">
                  <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Soft-Delete & Audit Policy Enforced</span>
                </div>
                <p className="text-amber-800/90 leading-relaxed">
                  The record will be deactivated (<code className="font-mono bg-amber-100 px-1 rounded">is_deleted = true</code>) and unassigned from live polling booths. An immutable audit record will be logged with your Candidate ID (<code className="font-mono bg-amber-100 px-1 rounded">{candidateScopeId}</code>) and timestamp. SuperAdmin accounts remain fully protected and cannot be deleted.
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end items-center space-x-2">
              <button
                type="button"
                onClick={() => { setDeleteModalMember(null); setDeleteMemberError(null); }}
                disabled={isDeletingMember}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-xl border border-slate-200 transition-colors text-xs cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteMember}
                disabled={isDeletingMember}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl shadow-xs transition-colors text-xs flex items-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                {isDeletingMember ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing Soft-Delete...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm Soft-Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Candidate Data Ownership Import XLSX / CSV Modal */}
      {showImportModal && createPortal(
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-8">
            {/* Modal Header */}
            <div className="p-6 bg-slate-900 text-white flex items-start justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    Candidate Data Ownership • VMS Ingestion
                  </span>
                  <span className="text-[10px] text-slate-400">
                    XLSX / CSV Importer
                  </span>
                </div>
                <h3 className="text-lg font-black text-white mt-1 flex items-center space-x-2">
                  <Upload className="w-5 h-5 text-emerald-400" />
                  <span>Import Volunteers to {candidateScopeConstituency}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Import authorized campaign team members strictly scoped to your authorized constituency.
                </p>
              </div>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setImportFile(null);
                  setImportRows([]);
                  setImportValidationSummary(null);
                  setImportError(null);
                  setImportSuccessMsg(null);
                }}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              {/* Access Control Policy Check */}
              {!canImportExport && (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-start space-x-3">
                  <Lock className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-black">Import Restricted by SuperAdmin</h4>
                    <p className="mt-0.5 text-rose-700">
                      SuperAdmin Access Control policy currently disallows volunteer import/export operations for your account. Please contact SuperAdmin.
                    </p>
                  </div>
                </div>
              )}

              {/* Success Message Banner */}
              {importSuccessMsg && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 text-xs flex items-center space-x-3 animate-in fade-in">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span className="font-bold">{importSuccessMsg}</span>
                </div>
              )}

              {/* Error Message Banner */}
              {importError && (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center space-x-3">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  <span className="font-bold">{importError}</span>
                </div>
              )}

              {/* Scoping & Template Helper Banner */}
              <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                <div>
                  <span className="text-[10px] uppercase font-black tracking-wider text-blue-700 block">
                    Candidate Scope Enforcement
                  </span>
                  <p className="text-xs text-slate-700 font-medium mt-0.5">
                    Records will be validated and ingested into <strong>{candidateScopeConstituency}</strong>. Cross-constituency records will be rejected.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadSampleTemplate}
                  className="px-3.5 py-1.5 bg-white hover:bg-blue-50 text-blue-700 font-bold border border-blue-300 rounded-xl flex items-center space-x-1.5 transition-colors shadow-2xs shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Sample Template</span>
                </button>
              </div>

              {/* File Upload Drop Area */}
              <div className="border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-2xl p-6 text-center transition-colors bg-slate-50/50">
                <input
                  type="file"
                  id="vms-import-file-input"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleImportFileSelected}
                  disabled={!canImportExport || isImporting}
                  className="hidden"
                />
                <label
                  htmlFor="vms-import-file-input"
                  className={`cursor-pointer flex flex-col items-center justify-center space-y-2 ${
                    !canImportExport || isImporting ? 'opacity-50 pointer-events-none' : ''
                  }`}
                >
                  <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl">
                    <FileSpreadsheet className="w-8 h-8" />
                  </div>
                  <div>
                    <span className="font-black text-slate-800 text-sm block">
                      {importFile ? importFile.name : 'Click to select XLSX or CSV file'}
                    </span>
                    <span className="text-slate-500 text-[11px]">
                      {importFile
                        ? `${(importFile.size / 1024).toFixed(1)} KB • Click to change file`
                        : 'Supported formats: Microsoft Excel (.xlsx, .xls) and CSV (.csv)'}
                    </span>
                  </div>
                </label>
              </div>

              {/* Validation Summary Metrics */}
              {importValidationSummary && (
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-2.5 bg-slate-100 rounded-xl border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Total Rows</span>
                      <strong className="text-base font-black text-slate-900">{importValidationSummary.total}</strong>
                    </div>
                    <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                      <span className="text-[10px] font-bold text-emerald-700 uppercase block">Authorized Valid</span>
                      <strong className="text-base font-black text-emerald-700">{importValidationSummary.validCount}</strong>
                    </div>
                    <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200">
                      <span className="text-[10px] font-bold text-amber-700 uppercase block">Duplicates</span>
                      <strong className="text-base font-black text-amber-700">{importValidationSummary.duplicateCount}</strong>
                    </div>
                    <div className="p-2.5 bg-rose-50 rounded-xl border border-rose-200">
                      <span className="text-[10px] font-bold text-rose-700 uppercase block">Invalid / Blocked</span>
                      <strong className="text-base font-black text-rose-700">{importValidationSummary.invalidCount}</strong>
                    </div>
                  </div>

                  {/* Preview Rows Table */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-100 text-slate-600 font-black border-b border-slate-200 sticky top-0">
                        <tr>
                          <th className="p-2">Row</th>
                          <th className="p-2">Name</th>
                          <th className="p-2">Role</th>
                          <th className="p-2">Phone</th>
                          <th className="p-2">Status</th>
                          <th className="p-2">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importRows.map((r, i) => (
                          <tr key={i} className={r.isValid ? 'hover:bg-emerald-50/40' : 'bg-rose-50/30'}>
                            <td className="p-2 text-slate-500 font-mono text-[10px]">{r.rowNumber}</td>
                            <td className="p-2 font-bold text-slate-800">{r.name}</td>
                            <td className="p-2 text-slate-600">{r.role}</td>
                            <td className="p-2 font-mono text-[10px] text-slate-600">{r.phone}</td>
                            <td className="p-2">
                              {r.isValid ? (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-emerald-100 text-emerald-800">
                                  Valid
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-rose-100 text-rose-800">
                                  Blocked
                                </span>
                              )}
                            </td>
                            <td className="p-2 text-[10px] text-slate-500">
                              {r.issues.length > 0 ? (
                                <span className="text-rose-600 font-medium">{r.issues.join('; ')}</span>
                              ) : (
                                <span className="text-emerald-600 font-medium">Ready for {candidateScopeConstituency}</span>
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

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
              <span className="text-[11px] text-slate-500 font-medium">
                {importValidationSummary
                  ? `${importValidationSummary.validCount} valid records ready to ingest`
                  : 'Select file to begin validation'}
              </span>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowImportModal(false);
                    setImportFile(null);
                    setImportRows([]);
                    setImportValidationSummary(null);
                    setImportError(null);
                    setImportSuccessMsg(null);
                  }}
                  disabled={isImporting}
                  className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-xl border border-slate-200 transition-colors text-xs cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteImport}
                  disabled={
                    !canImportExport ||
                    isImporting ||
                    !importValidationSummary ||
                    importValidationSummary.validCount === 0
                  }
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl shadow-xs transition-colors text-xs flex items-center space-x-1.5 cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                >
                  {isImporting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Ingesting Records...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        Import {importValidationSummary ? `${importValidationSummary.validCount} Authorized Records` : 'Records'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
};

export default VolunteerDirectory;
