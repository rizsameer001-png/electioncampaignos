import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Layers,
  UserPlus,
  Send,
  CheckCircle,
  Clock,
  AlertCircle,
  Search,
  Filter,
  ShieldCheck,
  MapPin,
  Building,
  MoreVertical,
  Edit2,
  Trash2,
  PauseCircle,
  PlayCircle,
  ExternalLink,
  ChevronRight,
  Eye,
  Download,
  Sparkles,
  History,
  Check,
  X,
  FileSpreadsheet,
  AlertTriangle,
  RotateCcw,
  CheckSquare,
  GitBranch,
  Network,
  UploadCloud,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  Calendar,
  Lock,
  ArrowDown
} from 'lucide-react';
import {
  getCandidateTeam,
  fetchCandidateTeamFromAPI,
  getTeamAuditTrail,
  addOrAssignCampaignManager,
  addOrAssignVolunteer,
  directAddTeamMember,
  reassignReportingManager,
  getReportingHierarchyTree,
  approveTeamMember,
  rejectTeamMember,
  updateTeamMemberScope,
  suspendTeamMember,
  reactivateTeamMember,
  updateTeamMemberStatus,
  removeTeamMember,
  bulkUpdateTeamMembersStatus,
  bulkUpdateTeamMembersRole,
  bulkReassignTeamMembersManager,
  bulkRemoveTeamMembers
} from '../../services/candidateTeamAuthorityService.js';
import { FIELD_SCOPE_LEVELS } from '../../data/teamHierarchyMaster.js';
import { AddTeamMemberModal } from './AddTeamMemberModal.jsx';
import { EditMemberScopeModal } from './EditMemberScopeModal.jsx';
import { ViewMemberDetailsModal } from './ViewMemberDetailsModal.jsx';
import { TeamBulkImportExportModal } from './TeamBulkImportExportModal.jsx';
import { BulkImportHistoryModal } from './BulkImportHistoryModal.jsx';
import { ReassignManagerModal } from './ReassignManagerModal.jsx';
import { TeamRoleDistributionWidget } from '../dashboard/widgets/TeamRoleDistributionWidget.jsx';
import { TeamBulkActionFloatingBar } from './TeamBulkActionFloatingBar.jsx';
import { TeamMemberManagementPanel } from './TeamMemberManagementPanel.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

/**
 * Reusable Pagination Controls supporting 10, 25, 50, 100 rows per page
 */
const PaginationControls = ({
  currentPage,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  itemName = 'members'
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = totalItems === 0 ? 0 : (validCurrentPage - 1) * pageSize + 1;
  const endIdx = Math.min(validCurrentPage * pageSize, totalItems);

  // Generate page numbers for dynamic navigation pills
  const pages = [];
  const maxVisible = 5;
  let startPage = Math.max(1, validCurrentPage - 2);
  let endPage = Math.min(totalPages, startPage + maxVisible - 1);
  if (endPage - startPage < maxVisible - 1) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-slate-50/90 border-t border-slate-200 text-xs text-slate-600">
      {/* Rows Per Page Selector & Summary */}
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="font-semibold text-slate-500 text-[11px]">Rows per page:</span>
        <select
          value={pageSize}
          onChange={(e) => {
            onPageSizeChange(Number(e.target.value));
            onPageChange(1);
          }}
          className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 shadow-2xs focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
        >
          <option value={10}>10 / page</option>
          <option value={25}>25 / page</option>
          <option value={50}>50 / page</option>
          <option value={100}>100 / page</option>
        </select>
        <span className="text-slate-300">•</span>
        <span className="font-medium text-slate-700">
          Showing <strong className="font-extrabold text-slate-900">{startIdx}</strong> to{' '}
          <strong className="font-extrabold text-slate-900">{endIdx}</strong> of{' '}
          <strong className="font-extrabold text-slate-900">{totalItems}</strong> {itemName}
        </span>
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center space-x-1">
        {/* First Page */}
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={validCurrentPage <= 1}
          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs cursor-pointer"
          title="First page"
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>

        {/* Previous Page */}
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, validCurrentPage - 1))}
          disabled={validCurrentPage <= 1}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-bold text-xs flex items-center space-x-1 shadow-2xs cursor-pointer"
          title="Previous page"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {/* Dynamic Page Pills */}
        <div className="flex items-center space-x-1 px-1">
          {pages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                p === validCurrentPage
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        {/* Next Page */}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, validCurrentPage + 1))}
          disabled={validCurrentPage >= totalPages}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-bold text-xs flex items-center space-x-1 shadow-2xs cursor-pointer"
          title="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        {/* Last Page */}
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={validCurrentPage >= totalPages}
          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs cursor-pointer"
          title="Last page"
        >
          <ChevronsRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const CandidateMyTeamTab = ({ candidate }) => {
  const { currentUser, role: userRole } = useAuth();
  const candidateId = candidate?.id || candidate?.userId || currentUser?.candidateId || currentUser?.id || '';

  // Active Sub-Tab: 'managers' | 'volunteers' | 'hierarchy' | 'pending' | 'audit'
  const [subTab, setSubTab] = useState('managers');

  // Team Data State
  const [teamData, setTeamData] = useState({
    all: [],
    managers: [],
    volunteers: [],
    pending: [],
    active: []
  });
  const [auditLogs, setAuditLogs] = useState([]);
  const [hierarchyTree, setHierarchyTree] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [scopeFilter, setScopeFilter] = useState('ALL');

  // Pagination States (10 / 25 / 50 / 100)
  const [pageSizeManagers, setPageSizeManagers] = useState(10);
  const [currentPageManagers, setCurrentPageManagers] = useState(1);
  const [pageSizeVolunteers, setPageSizeVolunteers] = useState(10);
  const [currentPageVolunteers, setCurrentPageVolunteers] = useState(1);

  // Modals
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteModalRole, setInviteModalRole] = useState('campaign_manager');
  const [inviteModalIsDirect, setInviteModalIsDirect] = useState(false);

  const [showBulkImportExportModal, setShowBulkImportExportModal] = useState(false);
  const [showImportHistoryModal, setShowImportHistoryModal] = useState(false);
  const [importHistoryRefreshTrigger, setImportHistoryRefreshTrigger] = useState(0);
  const [panelActiveMode, setPanelActiveMode] = useState(null);
  const [selectedMemberForReassign, setSelectedMemberForReassign] = useState(null);
  const [selectedMemberForEdit, setSelectedMemberForEdit] = useState(null);
  const [selectedMemberForView, setSelectedMemberForView] = useState(null);
  const [pendingRemoveMember, setPendingRemoveMember] = useState(null);

  // Bulk Selection State for table rows
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);

  // Reset row selections whenever subTab changes
  useEffect(() => {
    setSelectedMemberIds([]);
  }, [subTab]);

  const handleToggleSelectMember = (id) => {
    if (!id) return;
    setSelectedMemberIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = (items = []) => {
    const itemIds = items.map(item => item.id || item.memberId).filter(Boolean);
    const allSelected = itemIds.length > 0 && itemIds.every(id => selectedMemberIds.includes(id));
    if (allSelected) {
      setSelectedMemberIds(prev => prev.filter(id => !itemIds.includes(id)));
    } else {
      setSelectedMemberIds(prev => Array.from(new Set([...prev, ...itemIds])));
    }
  };

  // Load live data from service & API
  const loadData = async () => {
    if (!candidateId) return;
    setIsLoading(true);
    try {
      const [team, logs, tree] = await Promise.all([
        fetchCandidateTeamFromAPI(candidateId),
        getTeamAuditTrail(candidateId),
        getReportingHierarchyTree(candidateId)
      ]);
      if (team) setTeamData(team);
      if (logs) setAuditLogs(logs);
      if (tree) setHierarchyTree(tree);
    } catch (err) {
      console.warn('Could not refresh team data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    const handleSync = () => loadData();
    window.addEventListener('team_members_updated', handleSync);
    window.addEventListener('audit_trail_updated', handleSync);
    return () => {
      window.removeEventListener('team_members_updated', handleSync);
      window.removeEventListener('audit_trail_updated', handleSync);
    };
  }, [candidateId]);

  const showToast = (msg, type = 'success') => {
    const text = typeof msg === 'string' ? msg : (msg?.text || msg?.message || JSON.stringify(msg));
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Actor payload for operations
  const currentActor = {
    id: currentUser?.id || currentUser?.userId || candidateId,
    userId: currentUser?.userId || candidateId,
    name: currentUser?.name || candidate?.name || 'Candidate',
    role: currentUser?.role || 'candidate'
  };

  // Handle Add / Invite Submit
  const handleAddOrInviteSubmit = async (payload) => {
    try {
      if (payload.role === 'campaign_manager') {
        const result = await addOrAssignCampaignManager(candidateId, payload, currentActor);
        await loadData();
        showToast(
          payload.isDirectAdd
            ? `Campaign Manager "${payload.name}" added & activated successfully!`
            : `Official invitation sent to ${payload.email}!`,
          'success'
        );
        return result;
      } else {
        const result = await addOrAssignVolunteer(candidateId, payload, currentActor);
        await loadData();
        showToast(
          payload.isDirectAdd
            ? `Volunteer "${payload.name}" assigned & activated successfully!`
            : `Volunteer invitation dispatched to ${payload.email}!`,
          'success'
        );
        return result;
      }
    } catch (err) {
      showToast(err.message || 'Action failed', 'error');
      throw err;
    }
  };

  // Handle Scope Save
  const handleSaveScope = async (memberId, newScopeData) => {
    try {
      await updateTeamMemberScope(candidateId, memberId, newScopeData, currentActor);
      await loadData();
      showToast('Operational scope successfully updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update scope', 'error');
    }
  };

  // Handle Approve
  const handleApprove = async (member) => {
    try {
      await approveTeamMember(candidateId, member.id || member.memberId, currentActor);
      await loadData();
      showToast(`Approved ${member.name || 'member'}. Granted Active Campaign Access.`, 'success');
    } catch (err) {
      showToast(err.message || 'Approval failed', 'error');
    }
  };

  // Handle Reject
  const handleReject = async (member) => {
    try {
      await rejectTeamMember(candidateId, member.id || member.memberId, 'Declined by campaign authority', currentActor);
      await loadData();
      showToast(`Rejected request for ${member.name || 'member'}.`, 'success');
    } catch (err) {
      showToast(err.message || 'Rejection failed', 'error');
    }
  };

  // Handle Suspend
  const handleSuspend = async (member) => {
    try {
      await suspendTeamMember(candidateId, member.id || member.memberId, 'Suspended by campaign command', currentActor);
      await loadData();
      showToast(`Suspended ${member.name || 'member'}. Operational access held.`, 'success');
    } catch (err) {
      showToast(err.message || 'Suspension failed', 'error');
    }
  };

  // Handle Reactivate
  const handleReactivate = async (member) => {
    try {
      await reactivateTeamMember(candidateId, member.id || member.memberId, currentActor);
      await loadData();
      showToast(`Reactivated ${member.name || 'member'}. Operational access restored.`, 'success');
    } catch (err) {
      showToast(err.message || 'Reactivation failed', 'error');
    }
  };

  // Handle Remove
  const handleRemove = async (member) => {
    try {
      await removeTeamMember(candidateId, member.id || member.memberId, currentActor);
      await loadData();
      showToast(`Removed ${member.name || 'member'} from campaign team.`, 'success');
    } catch (err) {
      showToast(err.message || 'Removal failed', 'error');
    }
  };

  // Filtered Managers
  const filteredManagers = useMemo(() => {
    return (teamData.managers || []).filter((m) => {
      const matchSearch =
        m.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.phone?.includes(searchQuery) ||
        m.designation?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.assignedScope?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.scopeLevel?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.reportingManagerName?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchStatus = statusFilter === 'ALL' || m.status?.toLowerCase() === statusFilter.toLowerCase();
      const matchScope =
        scopeFilter === 'ALL' ||
        (m.scopeLevel || '').toLowerCase() === scopeFilter.toLowerCase() ||
        (m.assignedScope || '').toLowerCase().includes(scopeFilter.toLowerCase());

      return matchSearch && matchStatus && matchScope;
    });
  }, [teamData.managers, searchQuery, statusFilter, scopeFilter]);

  // Filtered Volunteers
  const filteredVolunteers = useMemo(() => {
    return (teamData.volunteers || []).filter((v) => {
      const matchSearch =
        v.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.phone?.includes(searchQuery) ||
        v.designation?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.ward?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.assignedBooth?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.assignedManagerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.reportingManagerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.scopeLevel?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchStatus = statusFilter === 'ALL' || v.status?.toLowerCase() === statusFilter.toLowerCase();
      const matchScope =
        scopeFilter === 'ALL' ||
        (v.scopeLevel || '').toLowerCase() === scopeFilter.toLowerCase() ||
        (v.assignedScope || '').toLowerCase().includes(scopeFilter.toLowerCase()) ||
        (v.ward || '').toLowerCase().includes(scopeFilter.toLowerCase()) ||
        (v.assignedBooth || '').toLowerCase().includes(scopeFilter.toLowerCase());

      return matchSearch && matchStatus && matchScope;
    });
  }, [teamData.volunteers, searchQuery, statusFilter, scopeFilter]);

  // Reset pages when filters or page sizes change
  useEffect(() => {
    setCurrentPageManagers(1);
  }, [searchQuery, statusFilter, scopeFilter, pageSizeManagers]);

  useEffect(() => {
    setCurrentPageVolunteers(1);
  }, [searchQuery, statusFilter, scopeFilter, pageSizeVolunteers]);

  // Paginated Managers (10 / 25 / 50 / 100)
  const totalManagerPages = Math.max(1, Math.ceil(filteredManagers.length / pageSizeManagers));
  const validCurrentPageManagers = Math.min(Math.max(1, currentPageManagers), totalManagerPages);
  const startManagerIndex = filteredManagers.length > 0 ? (validCurrentPageManagers - 1) * pageSizeManagers : 0;
  const endManagerIndex = Math.min(startManagerIndex + pageSizeManagers, filteredManagers.length);
  const paginatedManagers = filteredManagers.slice(startManagerIndex, endManagerIndex);

  // Paginated Volunteers (10 / 25 / 50 / 100)
  const totalVolunteerPages = Math.max(1, Math.ceil(filteredVolunteers.length / pageSizeVolunteers));
  const validCurrentPageVolunteers = Math.min(Math.max(1, currentPageVolunteers), totalVolunteerPages);
  const startVolunteerIndex = filteredVolunteers.length > 0 ? (validCurrentPageVolunteers - 1) * pageSizeVolunteers : 0;
  const endVolunteerIndex = Math.min(startVolunteerIndex + pageSizeVolunteers, filteredVolunteers.length);
  const paginatedVolunteers = filteredVolunteers.slice(startVolunteerIndex, endVolunteerIndex);

  // Handle Quick Status Update (Active, Inactive, On-Leave, Suspended)
  const handleUpdateStatus = async (member, newStatus) => {
    if ((member.status || '').toLowerCase() === (newStatus || '').toLowerCase()) return;
    try {
      await updateTeamMemberStatus(candidateId, member.id || member.memberId, newStatus, `Status updated to ${newStatus}`, currentActor);
      await loadData();
      showToast(`Updated ${member.name || 'member'} status to "${newStatus}"`, 'success');
    } catch (err) {
      showToast(err.message || 'Status update failed', 'error');
    }
  };

  // Bulk Handlers
  const handleBulkStatusUpdate = async (memberIds, newStatus, reason) => {
    try {
      const res = await bulkUpdateTeamMembersStatus(candidateId, memberIds, newStatus, reason, currentActor);
      await loadData();
      setSelectedMemberIds([]);
      showToast(`Updated status to "${newStatus}" for ${res?.updatedCount || memberIds.length} members`, 'success');
    } catch (err) {
      showToast(err.message || 'Bulk status update failed', 'error');
    }
  };

  const handleBulkRoleUpdate = async (memberIds, newRole, newDesignation, options) => {
    try {
      const res = await bulkUpdateTeamMembersRole(candidateId, memberIds, newRole, newDesignation, options, currentActor);
      await loadData();
      setSelectedMemberIds([]);
      showToast(`Updated role to "${newDesignation || newRole}" for ${res?.updatedCount || memberIds.length} members`, 'success');
    } catch (err) {
      showToast(err.message || 'Bulk role update failed', 'error');
    }
  };

  const handleBulkReassignManager = async (memberIds, managerId, managerName) => {
    try {
      const res = await bulkReassignTeamMembersManager(candidateId, memberIds, managerId, managerName, currentActor);
      await loadData();
      setSelectedMemberIds([]);
      showToast(`Reassigned ${res?.updatedCount || memberIds.length} members to report to ${managerName}`, 'success');
    } catch (err) {
      showToast(err.message || 'Bulk reassign failed', 'error');
    }
  };

  const handleBulkRemove = async (memberIds, reason) => {
    try {
      const res = await bulkRemoveTeamMembers(candidateId, memberIds, reason, currentActor);
      await loadData();
      setSelectedMemberIds([]);
      showToast(`Removed ${res?.removedCount || memberIds.length} members from campaign roster`, 'success');
    } catch (err) {
      showToast(err.message || 'Bulk removal failed', 'error');
    }
  };

  // Status Badge Component with visual status indicators (Active, Inactive, On-Leave, etc.)
  const renderStatusBadge = (status) => {
    const s = (status || '').toLowerCase().trim();
    switch (s) {
      case 'active':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 ring-1 ring-emerald-500/20 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Active</span>
          </span>
        );
      case 'inactive':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300 ring-1 ring-slate-400/20 shadow-2xs">
            <PauseCircle className="w-3 h-3 text-slate-500" />
            <span>Inactive</span>
          </span>
        );
      case 'on-leave':
      case 'on leave':
      case 'onleave':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-300 ring-1 ring-amber-500/20 shadow-2xs">
            <Calendar className="w-3 h-3 text-amber-600" />
            <span>On-Leave</span>
          </span>
        );
      case 'invited':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 ring-1 ring-blue-500/20 shadow-2xs">
            <Clock className="w-3 h-3 text-blue-600" />
            <span>Invited</span>
          </span>
        );
      case 'pending invitation':
      case 'pending approval':
      case 'pending':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 ring-1 ring-sky-500/20 shadow-2xs">
            <Clock className="w-3 h-3 text-sky-600" />
            <span>Pending</span>
          </span>
        );
      case 'suspended':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 ring-1 ring-rose-500/20 shadow-2xs">
            <AlertTriangle className="w-3 h-3 text-rose-600" />
            <span>Suspended</span>
          </span>
        );
      case 'rejected':
      case 'removed':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
            <X className="w-3 h-3 text-slate-500" />
            <span>{status}</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
            {status || 'Unknown'}
          </span>
        );
    }
  };

  // Export Audit Trail to CSV
  const handleExportAuditCSV = () => {
    const headers = ['Timestamp', 'Action', 'Actor Name', 'Actor Role', 'Target Name', 'Target Role', 'Candidate', 'Previous Assignment', 'New Assignment', 'Status'];
    const rows = auditLogs.map(l => [
      l.timestamp,
      l.action,
      l.actorName,
      l.actorRole,
      l.targetName,
      l.targetRole,
      l.candidateName || candidate?.name,
      `"${l.previousAssignment || ''}"`,
      `"${l.newAssignment || ''}"`,
      l.status
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `campaign_team_audit_${candidateId}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className={`fixed bottom-6 right-6 z-50 text-white px-5 py-3 rounded-2xl shadow-2xl border flex items-center space-x-3 text-xs font-semibold animate-fade-in ${
          (typeof toastMsg === 'object' && toastMsg?.type === 'error')
            ? 'bg-rose-900 border-rose-700 text-rose-100 shadow-rose-900/40'
            : 'bg-slate-900 border-slate-700 text-slate-100 shadow-slate-900/40'
        }`}>
          {(typeof toastMsg === 'object' && toastMsg?.type === 'error') ? (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{typeof toastMsg === 'string' ? toastMsg : (toastMsg?.text || toastMsg?.message)}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. TOP ACTION BAR - Immediately visible without scrolling */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 transition-all">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
          {/* Header & Authority Context */}
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-900 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Users className="w-5 h-5 text-blue-100" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2 flex-wrap">
                <h2 className="text-sm font-black text-slate-900 tracking-tight">Campaign Team Actions</h2>
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-extrabold border border-blue-200/70">
                  <ShieldCheck className="w-3 h-3 text-blue-600" />
                  <span>{candidate?.constituencyName || 'Constituency'} Authority</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                Primary roster operations for <span className="font-bold text-slate-700">{candidate?.name || 'Candidate'}</span>. Quick-access onboarding and roster management.
              </p>
            </div>
          </div>

          {/* The 4 Primary Actions in exact requested order */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            {/* 1. + Add Team Member Directly */}
            <button
              type="button"
              id="top-bar-add-member"
              onClick={() => setPanelActiveMode(prev => prev === 'add' ? null : 'add')}
              className={`flex items-center justify-center space-x-1.5 px-3.5 py-2.5 rounded-xl text-xs font-black transition-all shadow-xs cursor-pointer ${
                panelActiveMode === 'add'
                  ? 'bg-emerald-600 text-white shadow-emerald-600/30 ring-2 ring-emerald-500 ring-offset-1'
                  : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-900/20'
              }`}
            >
              <CheckSquare className="w-4 h-4 text-emerald-100" />
              <span className="whitespace-nowrap">+ Add Team Member Directly</span>
              {panelActiveMode === 'add' ? <ChevronUp className="w-3.5 h-3.5 ml-0.5" /> : <ChevronDown className="w-3.5 h-3.5 ml-0.5" />}
            </button>

            {/* 2. Import / Export (CSV/XLSX) */}
            <button
              type="button"
              id="top-bar-import-export"
              onClick={() => setPanelActiveMode(prev => prev === 'import_export' ? null : 'import_export')}
              className={`flex items-center justify-center space-x-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                panelActiveMode === 'import_export'
                  ? 'bg-amber-600 text-white shadow-amber-600/30 ring-2 ring-amber-500 ring-offset-1'
                  : 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-amber-900/20'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-100" />
              <span className="whitespace-nowrap">Import / Export (CSV/XLSX)</span>
              {panelActiveMode === 'import_export' ? <ChevronUp className="w-3.5 h-3.5 ml-0.5" /> : <ChevronDown className="w-3.5 h-3.5 ml-0.5" />}
            </button>

            {/* 3. + Manager */}
            <button
              type="button"
              id="top-bar-add-manager"
              onClick={() => setPanelActiveMode(prev => prev === 'manager' ? null : 'manager')}
              className={`flex items-center justify-center space-x-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                panelActiveMode === 'manager'
                  ? 'bg-blue-700 text-white shadow-blue-700/30 ring-2 ring-blue-500 ring-offset-1'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              <UserPlus className="w-4 h-4 text-blue-100" />
              <span className="whitespace-nowrap">+ Manager</span>
              {panelActiveMode === 'manager' ? <ChevronUp className="w-3.5 h-3.5 ml-0.5" /> : <ChevronDown className="w-3.5 h-3.5 ml-0.5" />}
            </button>

            {/* 4. Invite */}
            <button
              type="button"
              id="top-bar-invite"
              onClick={() => setPanelActiveMode(prev => prev === 'invite' ? null : 'invite')}
              className={`flex items-center justify-center space-x-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                panelActiveMode === 'invite'
                  ? 'bg-indigo-700 text-white shadow-indigo-700/30 ring-2 ring-indigo-500 ring-offset-1'
                  : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
              }`}
            >
              <Send className="w-4 h-4 text-indigo-300" />
              <span className="whitespace-nowrap">Invite</span>
              {panelActiveMode === 'invite' ? <ChevronUp className="w-3.5 h-3.5 ml-0.5" /> : <ChevronDown className="w-3.5 h-3.5 ml-0.5" />}
            </button>

            {/* 5. Import History & Reports */}
            <button
              type="button"
              id="top-bar-import-history"
              onClick={() => setShowImportHistoryModal(true)}
              className="flex items-center justify-center space-x-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 shadow-md"
              title="View detailed bulk import transaction history & status reports"
            >
              <History className="w-4 h-4 text-amber-400" />
              <span className="whitespace-nowrap">Import History & Reports</span>
            </button>
          </div>
        </div>
      </div>

      {/* Centralized Team Member Management Forms (Expands directly below Top Action Bar when active) */}
      <TeamMemberManagementPanel
        candidate={candidate}
        teamData={teamData}
        onRefresh={loadData}
        showToast={showToast}
        activeMode={panelActiveMode}
        setActiveMode={setPanelActiveMode}
        hideHeader={true}
        onOpenHistoryModal={() => setShowImportHistoryModal(true)}
      />

      {/* Top Banner / Metrics Overview */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 rounded-2xl p-6 text-white shadow-xl border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-500/30 mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Strict Multi-Tenant Campaign Hierarchy</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight">
              My Campaign Team Command Center
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              Sole assignment authority for <span className="text-white font-semibold">{candidate?.name || 'Candidate'}</span> ({candidate?.constituencyName || 'Authorized Constituency'}). Managers and volunteers can only be assigned by authorized command.
            </p>
          </div>

          {/* PostgreSQL Command Status Badge */}
          <div className="flex items-center space-x-2">
            <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-extrabold border border-emerald-500/30 flex items-center gap-2 shadow-inner">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>PostgreSQL Cadre Registry Active</span>
            </span>
          </div>
        </div>

        {/* 4 Metric Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-white/10">
          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <div className="text-xl font-extrabold text-white">
              {teamData.managers?.length || 0}
            </div>
            <div className="text-[11px] text-blue-200 font-medium mt-0.5">
              Campaign Managers ({teamData.activeManagersCount || 0} Active)
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <div className="text-xl font-extrabold text-emerald-400">
              {teamData.volunteers?.length || 0}
            </div>
            <div className="text-[11px] text-emerald-200 font-medium mt-0.5">
              Field Volunteers ({teamData.activeVolunteersCount || 0} Active)
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <div className="text-xl font-extrabold text-amber-400">
              {teamData.pending?.length || 0}
            </div>
            <div className="text-[11px] text-amber-200 font-medium mt-0.5">
              Pending Invites & Approvals
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <div className="text-xl font-extrabold text-purple-400">
              {auditLogs.length}
            </div>
            <div className="text-[11px] text-purple-200 font-medium mt-0.5">
              Audit Logged Assignment Actions
            </div>
          </div>
        </div>
      </div>

      {/* Team Role Distribution & Cadre Telemetry Widget */}
      <TeamRoleDistributionWidget
        candidateId={candidateId}
        onNavigate={(target) => {
          if (target === 'volunteers') setSubTab('volunteers');
          else if (target === 'team' || target === 'managers') setSubTab('managers');
          else if (target === 'hierarchy') setSubTab('hierarchy');
        }}
      />

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setSubTab('managers')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              subTab === 'managers'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Campaign Managers</span>
            <span
              className={`ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                subTab === 'managers' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {teamData.managers?.length || 0}
            </span>
          </button>

          <button
            onClick={() => setSubTab('volunteers')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              subTab === 'volunteers'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Volunteers</span>
            <span
              className={`ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                subTab === 'volunteers' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {teamData.volunteers?.length || 0}
            </span>
          </button>

          <button
            onClick={() => setSubTab('hierarchy')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              subTab === 'hierarchy'
                ? 'bg-indigo-700 text-white shadow-md shadow-indigo-500/20'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <GitBranch className="w-4 h-4" />
            <span>Reporting Hierarchy</span>
          </button>

          <button
            onClick={() => setSubTab('pending')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              subTab === 'pending'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Pending Approvals & Invites</span>
            {teamData.pending?.length > 0 && (
              <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white animate-pulse">
                {teamData.pending.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setSubTab('audit')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              subTab === 'audit'
                ? 'bg-slate-900 text-white shadow-md shadow-slate-900/20'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Assignment Audit Trail</span>
          </button>
        </div>

        {/* Filter / Search Bar for Table Tabs */}
        {subTab !== 'audit' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search name, phone, designation, scope..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-56 text-xs pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 font-medium"
            >
              <option value="ALL">All Field Scopes</option>
              {FIELD_SCOPE_LEVELS.map(lvl => (
                <option key={lvl.id || lvl.name} value={lvl.id || lvl.name}>
                  {lvl.label || `${lvl.id || lvl.name} Scope`}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 font-medium"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="On-Leave">On-Leave</option>
              <option value="Invited">Invited</option>
              <option value="Pending">Pending</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 1. CAMPAIGN MANAGERS VIEW                                                */}
      {/* ========================================================================= */}
      {subTab === 'managers' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={paginatedManagers.length > 0 && paginatedManagers.every(m => selectedMemberIds.includes(m.id || m.memberId))}
                      onChange={() => handleToggleSelectAll(paginatedManagers)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
                      title="Select / deselect all managers on this page"
                    />
                  </th>
                  <th className="py-3.5 px-4">Manager Name & Avatar</th>
                  <th className="py-3.5 px-4">Email & Phone</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Designation & Role</th>
                  <th className="py-3.5 px-4">Scope Level & Territory</th>
                  <th className="py-3.5 px-4">Subordinates</th>
                  <th className="py-3.5 px-4">Assigned Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredManagers.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="py-12 text-center text-slate-400">
                      <Users className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                      <p className="font-semibold">No Campaign Managers found matching criteria.</p>
                      <p className="text-[11px] text-slate-400 mt-1">Use the "+ Add Manager" or "Invite Manager" button above to assign managers.</p>
                    </td>
                  </tr>
                ) : (
                  paginatedManagers.map((m) => {
                    const mId = m.id || m.memberId;
                    const isSelected = selectedMemberIds.includes(mId);
                    const isActive = m.status === 'Active';
                    const isSuspended = m.status === 'Suspended';
                    const isInvited = m.status === 'Invited' || m.status === 'Pending Invitation';
                    const mgrKeys = [m.id, m.memberId, m.member_id, m.managerId, m.manager_id].filter(Boolean);
                    const mgrNameClean = (m.name || m.fullName || '').toLowerCase().trim();
                    const directSubs = (teamData.all || []).filter(member => {
                      if (member.id === m.id || member.memberId === m.id || member.id === m.memberId || member.id === m.member_id) return false;
                      const memberRepId = String(member.reportingManagerId || member.reporting_manager_id || member.assignedManagerId || member.assigned_manager_id || member.manager_id || '').toLowerCase().trim();
                      const memberRepName = String(member.reportingManagerName || member.reporting_manager_name || member.assignedManagerName || member.assigned_manager_name || '').toLowerCase().trim();
                      if (!memberRepId && !memberRepName) return false;
                      const matchId = memberRepId && mgrKeys.some(k => {
                        const kStr = String(k).toLowerCase().trim();
                        return kStr === memberRepId || kStr.includes(memberRepId) || memberRepId.includes(kStr);
                      });
                      const matchName = memberRepName && mgrNameClean && (memberRepName.includes(mgrNameClean) || mgrNameClean.includes(memberRepName));
                      return Boolean(matchId || matchName);
                    });

                    return (
                      <tr key={mId} className={`transition-colors ${isSelected ? 'bg-blue-50/70 ring-1 ring-inset ring-blue-500/20' : 'hover:bg-slate-50/60'}`}>
                        {/* Checkbox */}
                        <td className="py-3.5 px-3 w-10 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectMember(mId)}
                            className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
                            title={`Select ${m.name}`}
                          />
                        </td>

                        {/* Name & Avatar */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-3">
                            <img
                              src={m.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(m.name || m.fullName || 'Manager')}`}
                              alt={m.name || 'Manager'}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-xl object-cover border border-slate-200 shrink-0"
                            />
                            <div>
                              <div className="font-bold text-slate-900">{m.name || m.fullName || 'Campaign Manager'}</div>
                              <div className="text-[11px] text-slate-400 font-mono">ID: {m.memberId || m.id}</div>
                            </div>
                          </div>
                        </td>

                        {/* Email & Phone */}
                        <td className="py-3.5 px-4">
                          <div className="font-mono text-slate-800 text-[11px]">{m.email}</div>
                          <div className="text-slate-500 text-[11px]">{m.phone || 'N/A'}</div>
                        </td>

                        {/* Status with visual badges and quick status update */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-1.5">
                            {renderStatusBadge(m.status)}
                            <select
                              value={m.status || 'Active'}
                              onChange={(e) => handleUpdateStatus(m, e.target.value)}
                              className="text-[10px] font-bold bg-white border border-slate-200 text-slate-600 rounded-md px-1 py-0.5 hover:border-slate-300 focus:outline-none cursor-pointer"
                              title={`Update status for ${m.name}`}
                            >
                              <option value="Active">Active</option>
                              <option value="Inactive">Inactive</option>
                              <option value="On-Leave">On-Leave</option>
                              <option value="Suspended">Suspended</option>
                            </select>
                          </div>
                        </td>

                        {/* Designation & Role */}
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{m.designation || 'Ground Operations Manager'}</div>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700">
                            Campaign Lead
                          </span>
                        </td>

                        {/* Assigned Scope & Level */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-1.5 mb-1">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-indigo-100 text-indigo-800 border border-indigo-200 uppercase">
                              {m.scopeLevel || 'Zone'}
                            </span>
                          </div>
                          <div className="flex items-center space-x-1.5 text-slate-800 font-medium">
                            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="truncate max-w-[180px]">{m.assignedScope || 'Constituency Scope'}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {m.boothsCount || 10} Booths • {m.wardsCount || 1} Wards
                          </div>
                        </td>

                        {/* Subordinates count */}
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold text-xs">
                            <Users className="w-3.5 h-3.5 text-indigo-600" />
                            <span>{directSubs.length} Cadres</span>
                          </span>
                        </td>

                        {/* Assigned Date */}
                        <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                          {m.assignedDate || '2026-02-15'}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end space-x-1.5">
                            <button
                              onClick={() => setSelectedMemberForView(m)}
                              title="View Details"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => setSelectedMemberForEdit(m)}
                              title="Edit Scope"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => setSelectedMemberForReassign(m)}
                              title="Reassign Reporting Line"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                            >
                              <GitBranch className="w-4 h-4" />
                            </button>

                            {isActive && (
                              <button
                                onClick={() => handleSuspend(m)}
                                title="Suspend Manager"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                              >
                                <PauseCircle className="w-4 h-4" />
                              </button>
                            )}

                            {isSuspended && (
                              <button
                                onClick={() => handleReactivate(m)}
                                title="Reactivate Manager"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                              >
                                <PlayCircle className="w-4 h-4" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setPendingRemoveMember(m)}
                              title="Remove Manager"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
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

          {/* Pagination Controls for Campaign Managers */}
          <PaginationControls
            currentPage={currentPageManagers}
            pageSize={pageSizeManagers}
            totalItems={filteredManagers.length}
            onPageChange={setCurrentPageManagers}
            onPageSizeChange={setPageSizeManagers}
            itemName="managers"
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. VOLUNTEERS & FIELD CADRE VIEW                                         */}
      {/* ========================================================================= */}
      {subTab === 'volunteers' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={paginatedVolunteers.length > 0 && paginatedVolunteers.every(v => selectedMemberIds.includes(v.id || v.memberId))}
                      onChange={() => handleToggleSelectAll(paginatedVolunteers)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
                      title="Select / deselect all volunteers on this page"
                    />
                  </th>
                  <th className="py-3.5 px-4">Volunteer Name & Avatar</th>
                  <th className="py-3.5 px-4">Contact (Phone / Email)</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Designation & Role</th>
                  <th className="py-3.5 px-4">Scope Level & Territory</th>
                  <th className="py-3.5 px-4">Reporting Line</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredVolunteers.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-slate-400">
                      <Layers className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                      <p className="font-semibold">No Volunteers found matching search criteria.</p>
                      <p className="text-[11px] text-slate-400 mt-1">Use the "+ Add Team Member Directly" or "Invite" button above.</p>
                    </td>
                  </tr>
                ) : (
                  paginatedVolunteers.map((v) => {
                    const vId = v.id || v.memberId;
                    const isSelected = selectedMemberIds.includes(vId);
                    const isActive = v.status === 'Active';
                    const isSuspended = v.status === 'Suspended';
                    const reportingMgrName = v.assignedManagerName || v.reportingManagerName || candidate?.name || 'Candidate HQ';

                    return (
                      <tr key={vId} className={`transition-colors ${isSelected ? 'bg-blue-50/70 ring-1 ring-inset ring-blue-500/20' : 'hover:bg-slate-50/60'}`}>
                        {/* Checkbox */}
                        <td className="py-3.5 px-3 w-10 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectMember(vId)}
                            className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
                            title={`Select ${v.name}`}
                          />
                        </td>

                        {/* Name & Avatar */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-3">
                            <img
                              src={v.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(v.name || v.fullName || 'Volunteer')}`}
                              alt={v.name || 'Volunteer'}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-xl object-cover border border-slate-200 shrink-0"
                            />
                            <div>
                              <div className="font-bold text-slate-900">{v.name || v.fullName || 'Field Volunteer'}</div>
                              <div className="text-[11px] text-slate-400 font-mono">ID: {v.memberId || v.id}</div>
                            </div>
                          </div>
                        </td>

                        {/* Contact */}
                        <td className="py-3.5 px-4">
                          <div className="text-slate-800 font-mono text-[11px] font-semibold">{v.phone || 'N/A'}</div>
                          <div className="text-slate-400 text-[11px] truncate max-w-[140px]">{v.email}</div>
                        </td>

                        {/* Status with visual badges and quick status update */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-1.5">
                            {renderStatusBadge(v.status)}
                            <select
                              value={v.status || 'Active'}
                              onChange={(e) => handleUpdateStatus(v, e.target.value)}
                              className="text-[10px] font-bold bg-white border border-slate-200 text-slate-600 rounded-md px-1 py-0.5 hover:border-slate-300 focus:outline-none cursor-pointer"
                              title={`Update status for ${v.name}`}
                            >
                              <option value="Active">Active</option>
                              <option value="Inactive">Inactive</option>
                              <option value="On-Leave">On-Leave</option>
                              <option value="Suspended">Suspended</option>
                            </select>
                          </div>
                        </td>

                        {/* Designation */}
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{v.designation || 'Field Volunteer'}</div>
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 capitalize">
                            {v.role?.replace('_', ' ') || 'Volunteer'}
                          </span>
                        </td>

                        {/* Scope Level & Territory */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-1.5 mb-1">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-blue-100 text-blue-800 border border-blue-200 uppercase">
                              {v.scopeLevel || 'Ward'} Level
                            </span>
                          </div>
                          <div className="font-medium text-slate-800 text-xs">
                            {v.assignedBooth || v.assignedScope || v.ward || 'Assigned Constituency Scope'}
                          </div>
                          {v.ward && v.assignedBooth && (
                            <div className="text-[11px] text-slate-400 mt-0.5">{v.ward}</div>
                          )}
                        </td>

                        {/* Reporting Line */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-1.5">
                            <span className="font-semibold text-indigo-700 text-xs truncate max-w-[140px]">
                              {reportingMgrName}
                            </span>
                            <button
                              onClick={() => setSelectedMemberForReassign(v)}
                              title="Reassign Reporting Line"
                              className="p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                            >
                              <GitBranch className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">Assigned Lead</div>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end space-x-1.5">
                            <button
                              onClick={() => setSelectedMemberForView(v)}
                              title="View Details"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => setSelectedMemberForEdit(v)}
                              title="Edit Scope"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => setSelectedMemberForReassign(v)}
                              title="Reassign Reporting Manager"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                            >
                              <GitBranch className="w-4 h-4" />
                            </button>

                            {isActive && (
                              <button
                                onClick={() => handleSuspend(v)}
                                title="Suspend Volunteer"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                              >
                                <PauseCircle className="w-4 h-4" />
                              </button>
                            )}

                            {isSuspended && (
                              <button
                                onClick={() => handleReactivate(v)}
                                title="Reactivate Volunteer"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                              >
                                <PlayCircle className="w-4 h-4" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setPendingRemoveMember(v)}
                              title="Remove Volunteer"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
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

          {/* Pagination Controls for Volunteers */}
          <PaginationControls
            currentPage={currentPageVolunteers}
            pageSize={pageSizeVolunteers}
            totalItems={filteredVolunteers.length}
            onPageChange={setCurrentPageVolunteers}
            onPageSizeChange={setPageSizeVolunteers}
            itemName="volunteers"
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2.5 REPORTING HIERARCHY TREE VIEW                                        */}
      {/* ========================================================================= */}
      {subTab === 'hierarchy' && (
        <div className="space-y-6">
          {/* Hierarchy Banner */}
          <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 rounded-2xl p-6 text-white border border-indigo-900/40 shadow-lg">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold border border-indigo-500/30 mb-2">
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>Interactive Command Chain</span>
                </div>
                <h2 className="text-xl font-bold">Dynamic Reporting Hierarchy & Chain of Command</h2>
                <p className="text-xs text-slate-300 mt-1 max-w-3xl">
                  Visual representation of the campaign pyramid: Candidate (Apex Authority) → Campaign Managers / Assembly Coordinators → Mandal/Sector Karyakartas → Booth Pramukhs → Panna Pramukhs & Field Volunteers. Click any reassign button to alter reporting lines with audit tracking.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowBulkImportExportModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600/80 hover:bg-indigo-600 text-white text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Bulk Export Hierarchy</span>
                </button>
                <button
                  onClick={() => {
                    setInviteModalRole('volunteer');
                    setInviteModalIsDirect(true);
                    setShowInviteModal(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>+ Add to Hierarchy</span>
                </button>
              </div>
            </div>
          </div>

          {/* Level 0: Apex Candidate Node */}
          <div className="flex justify-center">
            <div className="w-full max-w-2xl bg-white rounded-2xl border-2 border-indigo-600 shadow-xl p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-indigo-600 text-white text-[10px] font-black uppercase px-4 py-1 rounded-bl-xl tracking-wider">
                Apex Command Authority
              </div>
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <img
                    src={candidate?.profilePhotoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(candidate?.name || 'Candidate')}`}
                    alt="Candidate"
                    className="w-16 h-16 rounded-2xl border-2 border-indigo-500 shadow-md object-cover"
                  />
                  <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white">
                    <ShieldCheck className="w-3 h-3" />
                  </span>
                </div>
                <div className="flex-1">
                  <div className="text-lg font-black text-slate-900">{candidate?.name || 'Candidate'}</div>
                  <div className="text-xs text-indigo-700 font-bold">Candidate • Campaign Supreme Lead</div>
                  <div className="text-xs text-slate-500 mt-1 flex items-center space-x-2">
                    <span className="flex items-center space-x-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{candidate?.constituencyName || 'Authorized Constituency'}</span>
                    </span>
                    <span>•</span>
                    <span className="font-semibold text-slate-700">{teamData.all?.length || 0} Total Cadres</span>
                  </div>
                </div>
              </div>

              {/* Hierarchy summary strip */}
              <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-50 rounded-xl p-2">
                  <div className="text-xs font-bold text-slate-500 uppercase">Managers</div>
                  <div className="text-base font-extrabold text-blue-700">{teamData.managers?.length || 0}</div>
                </div>
                <div className="bg-slate-50 rounded-xl p-2">
                  <div className="text-xs font-bold text-slate-500 uppercase">Volunteers</div>
                  <div className="text-base font-extrabold text-indigo-700">{teamData.volunteers?.length || 0}</div>
                </div>
                <div className="bg-slate-50 rounded-xl p-2">
                  <div className="text-xs font-bold text-slate-500 uppercase">Active Rate</div>
                  <div className="text-base font-extrabold text-emerald-700">
                    {teamData.all?.length ? Math.round((teamData.all.filter(m => m.status === 'Active').length / teamData.all.length) * 100) : 100}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Hierarchy Connector Line */}
          <div className="flex justify-center items-center py-2">
            <div className="w-0.5 h-8 bg-indigo-300"></div>
          </div>

          {/* Level 1: Campaign Managers & Reporting Branches */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>Tier 1: Campaign Managers & Coordinators ({teamData.managers?.length || 0})</span>
              </h3>
              <span className="text-xs text-slate-500">Each branch manages assigned field wards, booths and karyakartas</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {(teamData.managers || []).map((manager) => {
                const mgrKeys = [manager.id, manager.memberId, manager.member_id, manager.managerId, manager.manager_id].filter(Boolean);
                const mgrNameClean = (manager.name || manager.fullName || '').toLowerCase().trim();
                const subordinates = (teamData.all || []).filter(m => {
                  if (m.id === manager.id || m.memberId === manager.id || m.id === manager.memberId || m.id === manager.member_id) return false;
                  const memberRepId = String(m.reportingManagerId || m.reporting_manager_id || m.assignedManagerId || m.assigned_manager_id || m.manager_id || '').toLowerCase().trim();
                  const memberRepName = String(m.reportingManagerName || m.reporting_manager_name || m.assignedManagerName || m.assigned_manager_name || '').toLowerCase().trim();
                  if (!memberRepId && !memberRepName) return false;
                  const matchId = memberRepId && mgrKeys.some(k => {
                    const kStr = String(k).toLowerCase().trim();
                    return kStr === memberRepId || kStr.includes(memberRepId) || memberRepId.includes(kStr);
                  });
                  const matchName = memberRepName && mgrNameClean && (memberRepName.includes(mgrNameClean) || mgrNameClean.includes(memberRepName));
                  return Boolean(matchId || matchName);
                });

                return (
                  <div
                    key={manager.id || manager.memberId}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between"
                  >
                    {/* Manager Header */}
                    <div className="p-5 bg-gradient-to-r from-slate-50 via-indigo-50/30 to-blue-50/40 border-b border-slate-200">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <img
                            src={manager.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(manager.name)}`}
                            alt={manager.name}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <div className="font-bold text-slate-900 text-sm">{manager.name}</div>
                            <div className="text-xs text-indigo-700 font-semibold">{manager.designation || 'Campaign Manager'}</div>
                            <div className="text-[11px] text-slate-500">{manager.phone || manager.email}</div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end space-y-1">
                          <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-indigo-100 text-indigo-800 uppercase border border-indigo-200">
                            {manager.scopeLevel || 'Zone'} Scope
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {subordinates.length} reporting
                          </span>
                        </div>
                      </div>

                      {/* Scope & Quick Reassign */}
                      <div className="mt-3 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-1 text-slate-700 truncate max-w-[240px]">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="font-medium truncate">{manager.assignedScope || 'Assembly Constituency Scope'}</span>
                        </div>
                        <button
                          onClick={() => setSelectedMemberForReassign(manager)}
                          className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center space-x-1 cursor-pointer"
                        >
                          <GitBranch className="w-3 h-3" />
                          <span>Reassign Line</span>
                        </button>
                      </div>
                    </div>

                    {/* Subordinates Cadre List */}
                    <div className="p-4 bg-slate-50/40 flex-1 space-y-2">
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center justify-between">
                        <span>Direct Reporting Cadre ({subordinates.length})</span>
                        <button
                          onClick={() => {
                            setInviteModalRole('volunteer');
                            setInviteModalIsDirect(true);
                            setShowInviteModal(true);
                          }}
                          className="text-[10px] font-bold text-blue-600 hover:text-blue-800 cursor-pointer"
                        >
                          + Add Subordinate
                        </button>
                      </div>

                      {subordinates.length === 0 ? (
                        <div className="py-6 text-center text-slate-400 text-xs">
                          No direct subordinates assigned to this manager yet.
                        </div>
                      ) : (
                        subordinates.map((sub) => (
                          <div
                            key={sub.id || sub.memberId}
                            className="p-2.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-200 transition-colors flex items-center justify-between"
                          >
                            <div className="flex items-center space-x-2.5 min-w-0">
                              <img
                                src={sub.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(sub.name)}`}
                                alt={sub.name}
                                className="w-7 h-7 rounded-lg object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 truncate">{sub.name}</div>
                                <div className="text-[10px] text-slate-500 truncate flex items-center space-x-1">
                                  <span className="font-semibold text-slate-700">{sub.designation || 'Volunteer'}</span>
                                  <span>•</span>
                                  <span className="px-1 rounded bg-slate-100 text-slate-600 font-mono text-[9px] uppercase">
                                    {sub.scopeLevel || 'Booth'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2 shrink-0">
                              <span className="text-[10px] font-medium text-slate-600 max-w-[100px] truncate">
                                {sub.assignedBooth || sub.ward || sub.assignedScope || 'Assigned'}
                              </span>
                              <button
                                onClick={() => setSelectedMemberForReassign(sub)}
                                title="Reassign Reporting Line"
                                className="p-1 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                              >
                                <GitBranch className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Level 2: Direct Candidate Cadre (Unassigned to any specific Manager) */}
          {(() => {
            const directCadres = (teamData.volunteers || []).filter(
              v => !v.assignedManagerId && (!v.reportingManagerId || v.reportingManagerId === candidate?.id || v.assignedManagerName === candidate?.name)
            );
            if (directCadres.length === 0) return null;

            return (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-black text-slate-900 uppercase">
                      Direct Candidate Cadre & Working Committees ({directCadres.length})
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400">Reports directly to Candidate HQ</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {directCadres.map(c => (
                    <div key={c.id || c.memberId} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <img
                          src={c.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(c.name)}`}
                          alt={c.name}
                          className="w-8 h-8 rounded-lg object-cover"
                        />
                        <div>
                          <div className="text-xs font-bold text-slate-900">{c.name}</div>
                          <div className="text-[10px] text-slate-500">{c.designation || 'Special Volunteer'}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedMemberForReassign(c)}
                        title="Reassign to a Campaign Manager"
                        className="p-1 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                      >
                        <GitBranch className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. PENDING APPROVALS & INVITATIONS VIEW                                   */}
      {/* ========================================================================= */}
      {subTab === 'pending' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Pending Team Invitations & Applications
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Personnel waiting for candidate authorization or invited members yet to accept token.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
              {teamData.pending?.length || 0} Pending Actions
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {teamData.pending?.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <CheckCircle className="w-8 h-8 mx-auto text-emerald-400 mb-2" />
                <p className="font-semibold text-slate-700">All pending applications and invitations are cleared!</p>
                <p className="text-xs text-slate-400 mt-1">No pending requests waiting for your approval.</p>
              </div>
            ) : (
              teamData.pending.map((item) => {
                const isManager = item.role === 'campaign_manager';

                return (
                  <div key={item.id || item.memberId} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start space-x-3">
                      <img
                        src={item.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(item.name)}`}
                        alt={item.name}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0 mt-0.5"
                      />
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="font-bold text-slate-900 text-sm">{item.name}</h4>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isManager ? 'bg-blue-100 text-blue-800' : 'bg-indigo-100 text-indigo-800'
                          }`}>
                            {isManager ? 'Campaign Manager' : 'Volunteer'}
                          </span>
                          {renderStatusBadge(item.status)}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {item.designation} • Scope: <span className="font-semibold text-slate-700">{item.assignedScope || item.assignedBooth || item.ward}</span>
                        </p>
                        <div className="flex items-center space-x-3 text-[11px] text-slate-400 font-mono mt-1">
                          <span>Email: {item.email}</span>
                          <span>•</span>
                          <span>Phone: {item.phone || 'N/A'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 self-end sm:self-center">
                      <button
                        onClick={() => handleApprove(item)}
                        className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
                      >
                        <Check className="w-4 h-4" />
                        <span>Approve & Activate</span>
                      </button>

                      <button
                        onClick={() => handleReject(item)}
                        className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold border border-red-200 transition-colors"
                      >
                        <X className="w-4 h-4" />
                        <span>Decline</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. ASSIGNMENT AUDIT TRAIL VIEW                                            */}
      {/* ========================================================================= */}
      {subTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-600 uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Immutable Assignment Audit Ledger</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">
                Campaign Team Assignment & Authority Log
              </h3>
              <p className="text-xs text-slate-500">
                Every team creation, invitation, scope amendment, suspension, and revocation is cryptographically recorded.
              </p>
            </div>

            <button
              onClick={handleExportAuditCSV}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow transition-colors self-start sm:self-auto"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Export Audit Trail (CSV)</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3.5">Timestamp (UTC)</th>
                  <th className="py-3 px-3.5">Actor (Who Performed)</th>
                  <th className="py-3 px-3.5">Action Executed</th>
                  <th className="py-3 px-3.5">Target Personnel</th>
                  <th className="py-3 px-3.5">Role</th>
                  <th className="py-3 px-3.5">Previous Assignment</th>
                  <th className="py-3 px-3.5">New Assignment & Scope</th>
                  <th className="py-3 px-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-8 text-center text-slate-400">
                      No audit logs recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3.5 font-mono text-slate-500 text-[11px]">
                        {new Date(log.timestamp).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short'
                        })}
                      </td>

                      <td className="py-3 px-3.5 font-bold text-slate-900">
                        {log.actorName}
                        <span className="block text-[10px] text-slate-400 font-mono font-normal">{log.actorRole}</span>
                      </td>

                      <td className="py-3 px-3.5">
                        <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-800 border border-slate-200">
                          {log.action}
                        </span>
                      </td>

                      <td className="py-3 px-3.5 font-bold text-blue-900">
                        {log.targetName}
                      </td>

                      <td className="py-3 px-3.5 text-slate-600 capitalize">
                        {log.targetRole?.replace('_', ' ')}
                      </td>

                      <td className="py-3 px-3.5 text-slate-500 text-[11px]">
                        {log.previousAssignment || 'None'}
                      </td>

                      <td className="py-3 px-3.5 font-semibold text-emerald-800 text-[11px]">
                        {log.newAssignment || log.scope}
                      </td>

                      <td className="py-3 px-3.5">
                        {renderStatusBadge(log.status)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Floating Bulk Actions Bar */}
      <TeamBulkActionFloatingBar
        selectedMemberIds={selectedMemberIds}
        allMembers={teamData.all || []}
        candidateId={candidateId}
        currentActor={currentActor}
        activeManagers={teamData.managers?.filter(m => m.status === 'Active') || []}
        onClearSelection={() => setSelectedMemberIds([])}
        onBulkStatusUpdate={handleBulkStatusUpdate}
        onBulkRoleUpdate={handleBulkRoleUpdate}
        onBulkReassignManager={handleBulkReassignManager}
        onBulkRemove={handleBulkRemove}
      />

      {/* Modals */}
      <AddTeamMemberModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        candidate={candidate}
        defaultRole={inviteModalRole}
        isDirectAddDefault={inviteModalIsDirect}
        activeManagers={teamData.managers?.filter(m => m.status === 'Active') || []}
        onSubmit={handleAddOrInviteSubmit}
        onOpenBulkImport={() => {
          setShowInviteModal(false);
          setShowBulkImportExportModal(true);
        }}
      />

      <EditMemberScopeModal
        isOpen={!!selectedMemberForEdit}
        onClose={() => setSelectedMemberForEdit(null)}
        member={selectedMemberForEdit}
        candidate={candidate}
        activeManagers={teamData.managers?.filter(m => m.status === 'Active') || []}
        onSave={handleSaveScope}
      />

      <ViewMemberDetailsModal
        isOpen={!!selectedMemberForView}
        onClose={() => setSelectedMemberForView(null)}
        member={selectedMemberForView}
        onEditScope={(m) => setSelectedMemberForEdit(m)}
        onSuspend={handleSuspend}
        onReactivate={handleReactivate}
        onRemove={handleRemove}
      />

      {/* Bulk Import / Export Modal */}
      <TeamBulkImportExportModal
        isOpen={showBulkImportExportModal}
        onClose={() => setShowBulkImportExportModal(false)}
        candidate={candidate}
        currentTeam={teamData.all || []}
        teamMembers={teamData.all || []}
        currentActor={currentActor}
        onOpenHistoryModal={() => setShowImportHistoryModal(true)}
        onSuccess={() => {
          loadData();
          setImportHistoryRefreshTrigger(prev => prev + 1);
          showToast('Team roster updated successfully!');
        }}
        onImportSuccess={() => {
          loadData();
          setImportHistoryRefreshTrigger(prev => prev + 1);
          showToast('Team roster updated successfully!');
        }}
      />

      {/* Bulk Import History & Status Reports Modal */}
      <BulkImportHistoryModal
        isOpen={showImportHistoryModal}
        onClose={() => setShowImportHistoryModal(false)}
        candidateId={candidateId}
        candidateName={candidate?.name || 'Candidate'}
        refreshTrigger={importHistoryRefreshTrigger}
      />

      {/* Reassign Reporting Line Modal */}
      <ReassignManagerModal
        isOpen={!!selectedMemberForReassign}
        onClose={() => setSelectedMemberForReassign(null)}
        member={selectedMemberForReassign}
        availableManagers={teamData.managers?.filter(m => m.status === 'Active') || []}
        currentActor={currentActor}
        candidate={candidate}
        onSuccess={() => {
          loadData();
          showToast('Reporting line updated successfully.');
          setSelectedMemberForReassign(null);
        }}
      />

      {/* Remove Member Confirmation Modal */}
      {pendingRemoveMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Confirm Team Member Removal</h3>
                <p className="text-xs text-slate-500">
                  Revoke campaign credentials for {pendingRemoveMember.name}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              Are you sure you want to remove <strong>{pendingRemoveMember.name}</strong> ({pendingRemoveMember.designation || pendingRemoveMember.role}) from the campaign team? Their active access will be revoked immediately.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPendingRemoveMember(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = pendingRemoveMember;
                  setPendingRemoveMember(null);
                  await handleRemove(target);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Remove Member
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CandidateMyTeamTab;
