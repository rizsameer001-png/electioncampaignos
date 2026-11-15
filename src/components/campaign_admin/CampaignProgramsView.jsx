import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  Plus,
  MapPin,
  Clock,
  Target,
  CheckCircle2,
  Search,
  X,
  Loader2,
  AlertCircle,
  Edit3,
  RefreshCw,
  Users,
  UserCheck,
  UserMinus,
  Play,
  Ban,
  ClipboardList,
  History
} from 'lucide-react';
import { PREDEFINED_PROGRAM_TYPES } from '../../data/campaignAdminData.js';
import {
  getCampaignProgramsApi,
  createCampaignProgramApi,
  updateCampaignProgramApi,
  getEligibleProgramAssigneesApi,
  rescheduleCampaignProgramApi,
  assignProgramManagerApi,
  assignProgramVolunteerApi,
  removeProgramVolunteerApi,
  markProgramVolunteerAttendanceApi,
  getProgramProgressApi,
  recordProgramProgressApi,
  startCampaignProgramApi,
  completeCampaignProgramApi,
  cancelCampaignProgramApi,
  getProgramAuditApi
} from '../../services/api.js';

const buildEmptyProgramForm = (campaign) => ({
  name: '',
  type: 'Door-to-Door',
  date: '',
  time: '',
  location: '',
  candidate: campaign?.candidate?.name || '',
  campaignTeam: '',
  responsibleManagerId: '',
  volunteers: '',
  objective: '',
  expectedParticipants: '',
  status: 'Scheduled',
  rescheduleReason: ''
});

const STATUS_BADGE_MAP = {
  Completed: 'bg-emerald-100 text-emerald-800',
  'In Progress': 'bg-amber-100 text-amber-800',
  Scheduled: 'bg-blue-100 text-blue-800',
  Cancelled: 'bg-rose-100 text-rose-800'
};

function formatDateTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export const CampaignProgramsView = ({ campaign, onAddProgram, onUpdateProgram }) => {
  const [programs, setPrograms] = useState(Array.isArray(campaign?.programs) ? campaign.programs : []);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('All');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'

  // Eligible assignees loaded dynamically from PostgreSQL
  const [eligibleManagers, setEligibleManagers] = useState(
    Array.isArray(campaign?.managersList) ? campaign.managersList : []
  );
  const [eligibleVolunteers, setEligibleVolunteers] = useState([]);
  const [assigneesLoading, setAssigneesLoading] = useState(false);

  // Create / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProgramId, setEditingProgramId] = useState(null);
  const [editingOriginalSchedule, setEditingOriginalSchedule] = useState(null);
  const [programForm, setProgramForm] = useState(() => buildEmptyProgramForm(campaign));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  // Operations / Manage Modal
  const [managedProgramId, setManagedProgramId] = useState(null);
  const [manageTab, setManageTab] = useState('schedule'); // 'schedule' | 'assignments' | 'progress' | 'audit'
  const [manageBusy, setManageBusy] = useState(false);
  const [manageError, setManageError] = useState(null);
  const [manageSuccess, setManageSuccess] = useState(null);

  // Reschedule sub-form
  const [rescheduleForm, setRescheduleForm] = useState({ date: '', time: '', location: '', reason: '' });

  // Manager / Volunteer assignment sub-forms
  const [selectedManagerId, setSelectedManagerId] = useState('');
  const [volunteerSearch, setVolunteerSearch] = useState('');
  const [selectedVolunteerId, setSelectedVolunteerId] = useState('');
  const [selectedVolunteerRole, setSelectedVolunteerRole] = useState('');

  // Progress / Workflow sub-forms
  const [progressUpdates, setProgressUpdates] = useState([]);
  const [progressLoading, setProgressLoading] = useState(false);
  const [progressForm, setProgressForm] = useState({
    progressNotes: '',
    activitiesPerformed: '',
    responsiblePersonName: '',
    plannedParticipants: '',
    actualParticipants: '',
    attendanceEvidenceType: '',
    attendanceEvidenceRef: '',
    evidenceRefInput: ''
  });
  const [completionForm, setCompletionForm] = useState({
    completionNotes: '',
    completionEvidenceRef: '',
    actualParticipants: '',
    attendanceEvidenceType: '',
    attendanceEvidenceRef: ''
  });
  const [cancellationReason, setCancellationReason] = useState('');

  // Audit trail sub-state
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);

  // Page-level state
  const [isLoadingPrograms, setIsLoadingPrograms] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [bannerMessage, setBannerMessage] = useState(null);

  const candidateId = campaign?.candidate?.id || campaign?.candidateId || '';
  const managedProgram = programs.find((p) => p.id === managedProgramId) || null;

  const syncProgramIntoList = (savedProg) => {
    setPrograms((prev) => {
      const updated = prev.map((p) => (p.id === savedProg.id ? savedProg : p));
      if (onUpdateProgram) onUpdateProgram(savedProg, updated);
      return updated;
    });
  };

  const fetchPrograms = useCallback(
    async (signal) => {
      if (!candidateId) {
        setPrograms([]);
        setIsLoadingPrograms(false);
        return;
      }
      setIsLoadingPrograms(true);
      setLoadError(null);
      try {
        const data = await getCampaignProgramsApi(candidateId, { signal });
        setPrograms(Array.isArray(data.programs) ? data.programs : []);
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setLoadError(err.message || 'Failed to load campaign programs from PostgreSQL.');
      } finally {
        setIsLoadingPrograms(false);
      }
    },
    [candidateId]
  );

  const fetchEligibleAssignees = useCallback(
    async (signal) => {
      if (!candidateId) return;
      setAssigneesLoading(true);
      try {
        const data = await getEligibleProgramAssigneesApi(candidateId, { signal });
        if (Array.isArray(data.managers)) setEligibleManagers(data.managers);
        if (Array.isArray(data.volunteers)) setEligibleVolunteers(data.volunteers);
      } catch (err) {
        if (err?.name === 'AbortError') return;
        console.warn('[Eligible Assignees Warning]', err.message);
      } finally {
        setAssigneesLoading(false);
      }
    },
    [candidateId]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchPrograms(controller.signal);
    fetchEligibleAssignees(controller.signal);
    return () => controller.abort();
  }, [fetchPrograms, fetchEligibleAssignees]);

  const loadManagedProgramDetails = useCallback(async (progId) => {
    if (!progId) return;
    setProgressLoading(true);
    setAuditLoading(true);
    try {
      const [progRes, auditRes] = await Promise.all([
        getProgramProgressApi(progId),
        getProgramAuditApi(progId)
      ]);
      setProgressUpdates(Array.isArray(progRes.updates) ? progRes.updates : []);
      setAuditLogs(Array.isArray(auditRes.auditLogs) ? auditRes.auditLogs : []);
    } catch (err) {
      setManageError(err.message || 'Failed to load program operational history.');
    } finally {
      setProgressLoading(false);
      setAuditLoading(false);
    }
  }, []);

  const openManageModal = (prog, initialTab = 'schedule') => {
    setManagedProgramId(prog.id);
    setManageTab(initialTab);
    setManageError(null);
    setManageSuccess(null);
    setRescheduleForm({
      date: prog.date || '',
      time: prog.time || '',
      location: prog.location || '',
      reason: ''
    });
    setSelectedManagerId(prog.responsibleManagerId || '');
    setSelectedVolunteerId('');
    setSelectedVolunteerRole('');
    setVolunteerSearch('');
    setProgressForm({
      progressNotes: '',
      activitiesPerformed: '',
      responsiblePersonName: prog.responsibleManagerName || '',
      plannedParticipants:
        prog.expectedParticipants !== null && prog.expectedParticipants !== undefined
          ? String(prog.expectedParticipants)
          : '',
      actualParticipants: '',
      attendanceEvidenceType: '',
      attendanceEvidenceRef: '',
      evidenceRefInput: ''
    });
    setCompletionForm({
      completionNotes: '',
      completionEvidenceRef: '',
      actualParticipants: '',
      attendanceEvidenceType: '',
      attendanceEvidenceRef: ''
    });
    setCancellationReason('');
    loadManagedProgramDetails(prog.id);
  };

  const closeManageModal = () => {
    if (manageBusy) return;
    setManagedProgramId(null);
    setManageError(null);
    setManageSuccess(null);
  };

  const openCreateModal = () => {
    setEditingProgramId(null);
    setEditingOriginalSchedule(null);
    setFormError(null);
    setProgramForm(buildEmptyProgramForm(campaign));
    setIsModalOpen(true);
  };

  const openEditModal = (prog) => {
    setEditingProgramId(prog.id);
    setEditingOriginalSchedule({
      date: prog.date || '',
      time: prog.time || '',
      location: prog.location || ''
    });
    setFormError(null);
    setProgramForm({
      name: prog.name || '',
      type: prog.type || 'Door-to-Door',
      date: prog.date || '',
      time: prog.time || '',
      location: prog.location || '',
      candidate: prog.candidate || campaign?.candidate?.name || '',
      campaignTeam: prog.campaignTeam || '',
      responsibleManagerId: prog.responsibleManagerId || '',
      volunteers: prog.volunteers !== null && prog.volunteers !== undefined ? String(prog.volunteers) : '',
      objective: prog.objective || '',
      expectedParticipants:
        prog.expectedParticipants !== null && prog.expectedParticipants !== undefined
          ? String(prog.expectedParticipants)
          : '',
      status: prog.status || 'Scheduled',
      rescheduleReason: ''
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    setEditingProgramId(null);
    setEditingOriginalSchedule(null);
    setFormError(null);
  };

  const isEditingScheduleChanged = Boolean(
    editingProgramId &&
      editingOriginalSchedule &&
      (programForm.date.trim() !== editingOriginalSchedule.date ||
        programForm.time.trim() !== editingOriginalSchedule.time ||
        programForm.location.trim() !== editingOriginalSchedule.location)
  );

  const handleSaveProgram = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = programForm.name.trim();
    const cleanTeam = programForm.campaignTeam.trim();
    const cleanDate = programForm.date.trim();
    const cleanTime = programForm.time.trim();
    const cleanLocation = programForm.location.trim();

    if (!cleanName || !cleanTeam || !cleanDate || !cleanTime || !cleanLocation) {
      setFormError('Please fill in all required fields: Program Name, Type, Assigned Team, Date, Time, and Location.');
      return;
    }

    if (programForm.volunteers !== '') {
      const v = Number(programForm.volunteers);
      if (!Number.isInteger(v) || v < 0) {
        setFormError('Planned Volunteers headcount must be a valid non-negative whole number.');
        return;
      }
    }

    if (programForm.expectedParticipants !== '') {
      const ep = Number(programForm.expectedParticipants);
      if (!Number.isInteger(ep) || ep < 0) {
        setFormError('Expected Attendees must be a valid non-negative whole number.');
        return;
      }
    }

    if (!candidateId) {
      setFormError('Active candidate context is missing. Reload the dashboard and try again.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    setBannerMessage(null);

    const payload = {
      name: cleanName,
      type: programForm.type,
      date: cleanDate,
      time: cleanTime,
      location: cleanLocation,
      candidate: programForm.candidate.trim() || campaign?.candidate?.name || null,
      campaignTeam: cleanTeam,
      responsibleManagerId: programForm.responsibleManagerId || null,
      volunteers: programForm.volunteers !== '' ? Number(programForm.volunteers) : null,
      objective: programForm.objective.trim() || null,
      expectedParticipants: programForm.expectedParticipants !== '' ? Number(programForm.expectedParticipants) : null,
      status: programForm.status || 'Scheduled',
      campaignId: campaign?.dbId || null,
      ...(isEditingScheduleChanged && programForm.rescheduleReason.trim()
        ? { rescheduleReason: programForm.rescheduleReason.trim() }
        : {})
    };

    try {
      if (editingProgramId) {
        const data = await updateCampaignProgramApi(editingProgramId, payload);
        const saved = data.program;
        syncProgramIntoList(saved);
        setBannerMessage(`Program "${saved.name}" updated and persisted.`);
      } else {
        const data = await createCampaignProgramApi(candidateId, payload);
        const created = data.program;
        const updatedList = [created, ...programs];
        setPrograms(updatedList);
        if (onAddProgram) onAddProgram(created, updatedList);
        setBannerMessage(`Program "${created.name}" saved to PostgreSQL.`);
      }

      setIsModalOpen(false);
      setEditingProgramId(null);
      setEditingOriginalSchedule(null);
      setProgramForm(buildEmptyProgramForm(campaign));
    } catch (err) {
      setFormError(err.message || 'Failed to save campaign program to PostgreSQL.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Batch 4 Handlers inside Manage Modal
  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!managedProgram || manageBusy) return;
    setManageBusy(true);
    setManageError(null);
    setManageSuccess(null);
    try {
      const data = await rescheduleCampaignProgramApi(managedProgram.id, {
        date: rescheduleForm.date.trim(),
        time: rescheduleForm.time.trim(),
        location: rescheduleForm.location.trim(),
        reason: rescheduleForm.reason.trim() || null
      });
      syncProgramIntoList(data.program);
      setRescheduleForm({
        date: data.program.date,
        time: data.program.time,
        location: data.program.location,
        reason: ''
      });
      setManageSuccess('Program rescheduled and recorded in audit history.');
      await loadManagedProgramDetails(managedProgram.id);
    } catch (err) {
      setManageError(err.message || 'Failed to reschedule program.');
    } finally {
      setManageBusy(false);
    }
  };

  const handleAssignManager = async () => {
    if (!managedProgram || manageBusy) return;
    setManageBusy(true);
    setManageError(null);
    setManageSuccess(null);
    try {
      const data = await assignProgramManagerApi(managedProgram.id, selectedManagerId || null);
      syncProgramIntoList(data.program);
      setSelectedManagerId(data.program.responsibleManagerId || '');
      setManageSuccess(data.message || 'Manager assignment updated.');
      await loadManagedProgramDetails(managedProgram.id);
    } catch (err) {
      setManageError(err.message || 'Failed to update manager assignment.');
    } finally {
      setManageBusy(false);
    }
  };

  const handleAssignVolunteer = async () => {
    if (!managedProgram || manageBusy || !selectedVolunteerId) return;
    setManageBusy(true);
    setManageError(null);
    setManageSuccess(null);
    try {
      const data = await assignProgramVolunteerApi(managedProgram.id, {
        volunteerId: selectedVolunteerId,
        assignedRole: selectedVolunteerRole.trim() || undefined
      });
      syncProgramIntoList(data.program);
      setSelectedVolunteerId('');
      setSelectedVolunteerRole('');
      setManageSuccess(data.message || 'Volunteer assigned to program.');
      await loadManagedProgramDetails(managedProgram.id);
    } catch (err) {
      setManageError(err.message || 'Failed to assign volunteer.');
    } finally {
      setManageBusy(false);
    }
  };

  const handleRemoveVolunteer = async (volunteerId) => {
    if (!managedProgram || manageBusy) return;
    setManageBusy(true);
    setManageError(null);
    setManageSuccess(null);
    try {
      const data = await removeProgramVolunteerApi(managedProgram.id, volunteerId);
      syncProgramIntoList(data.program);
      setManageSuccess(data.message || 'Volunteer removed from program.');
      await loadManagedProgramDetails(managedProgram.id);
    } catch (err) {
      setManageError(err.message || 'Failed to remove volunteer.');
    } finally {
      setManageBusy(false);
    }
  };

  const handleMarkAttendance = async (volunteerId, attendanceStatus) => {
    if (!managedProgram || manageBusy) return;
    setManageBusy(true);
    setManageError(null);
    setManageSuccess(null);
    try {
      const data = await markProgramVolunteerAttendanceApi(managedProgram.id, volunteerId, attendanceStatus);
      syncProgramIntoList(data.program);
      setManageSuccess(data.message || `Volunteer attendance marked ${attendanceStatus}.`);
      await loadManagedProgramDetails(managedProgram.id);
    } catch (err) {
      setManageError(err.message || 'Failed to mark volunteer attendance.');
    } finally {
      setManageBusy(false);
    }
  };

  const handleRecordProgress = async (e) => {
    e.preventDefault();
    if (!managedProgram || manageBusy) return;
    setManageBusy(true);
    setManageError(null);
    setManageSuccess(null);
    try {
      const payload = {
        progressNotes: progressForm.progressNotes.trim(),
        activitiesPerformed: progressForm.activitiesPerformed.trim() || null,
        responsiblePersonName: progressForm.responsiblePersonName.trim() || null,
        plannedParticipants: progressForm.plannedParticipants !== '' ? Number(progressForm.plannedParticipants) : null,
        actualParticipants: progressForm.actualParticipants !== '' ? Number(progressForm.actualParticipants) : null,
        attendanceEvidenceType: progressForm.attendanceEvidenceType.trim() || null,
        attendanceEvidenceRef: progressForm.attendanceEvidenceRef.trim() || null,
        evidenceItems: progressForm.evidenceRefInput.trim()
          ? [{ label: 'Field Evidence', reference: progressForm.evidenceRefInput.trim() }]
          : []
      };
      const data = await recordProgramProgressApi(managedProgram.id, payload);
      syncProgramIntoList(data.program);
      setProgressForm((prev) => ({
        ...prev,
        progressNotes: '',
        activitiesPerformed: '',
        actualParticipants: '',
        attendanceEvidenceType: '',
        attendanceEvidenceRef: '',
        evidenceRefInput: ''
      }));
      setManageSuccess('Progress update saved to PostgreSQL.');
      await loadManagedProgramDetails(managedProgram.id);
    } catch (err) {
      setManageError(err.message || 'Failed to record progress update.');
    } finally {
      setManageBusy(false);
    }
  };

  const handleStartProgram = async (prog) => {
    if (manageBusy) return;
    setManageBusy(true);
    setManageError(null);
    setManageSuccess(null);
    setBannerMessage(null);
    try {
      const data = await startCampaignProgramApi(prog.id);
      syncProgramIntoList(data.program);
      if (managedProgramId === prog.id) {
        setManageSuccess(data.message);
        await loadManagedProgramDetails(prog.id);
      } else {
        setBannerMessage(data.message);
      }
    } catch (err) {
      if (managedProgramId === prog.id) setManageError(err.message);
      else setLoadError(err.message);
    } finally {
      setManageBusy(false);
    }
  };

  const handleCompleteProgram = async (e) => {
    e.preventDefault();
    if (!managedProgram || manageBusy) return;
    setManageBusy(true);
    setManageError(null);
    setManageSuccess(null);
    try {
      const data = await completeCampaignProgramApi(managedProgram.id, {
        completionNotes: completionForm.completionNotes.trim() || null,
        completionEvidence: completionForm.completionEvidenceRef.trim()
          ? [{ label: 'Completion Evidence', reference: completionForm.completionEvidenceRef.trim() }]
          : [],
        actualParticipants:
          completionForm.actualParticipants !== '' ? Number(completionForm.actualParticipants) : null,
        attendanceEvidenceType: completionForm.attendanceEvidenceType.trim() || null,
        attendanceEvidenceRef: completionForm.attendanceEvidenceRef.trim() || null
      });
      syncProgramIntoList(data.program);
      setManageSuccess(data.message || 'Program marked Completed.');
      await loadManagedProgramDetails(managedProgram.id);
    } catch (err) {
      setManageError(err.message || 'Failed to complete program.');
    } finally {
      setManageBusy(false);
    }
  };

  const handleCancelProgram = async (e) => {
    e.preventDefault();
    if (!managedProgram || manageBusy) return;
    if (!cancellationReason.trim()) {
      setManageError('Cancellation reason is required.');
      return;
    }
    setManageBusy(true);
    setManageError(null);
    setManageSuccess(null);
    try {
      const data = await cancelCampaignProgramApi(managedProgram.id, cancellationReason.trim());
      syncProgramIntoList(data.program);
      setCancellationReason('');
      setManageSuccess(data.message || 'Program cancelled.');
      await loadManagedProgramDetails(managedProgram.id);
    } catch (err) {
      setManageError(err.message || 'Failed to cancel program.');
    } finally {
      setManageBusy(false);
    }
  };

  const filteredPrograms = programs.filter((p) => {
    const matchesType = selectedTypeFilter === 'All' || p.type === selectedTypeFilter;
    const matchesStatus =
      selectedStatusFilter === 'All'
        ? true
        : selectedStatusFilter === 'Overdue'
        ? Boolean(p.isOverdue)
        : p.status === selectedStatusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.location || '').toLowerCase().includes(q) ||
      (p.objective || '').toLowerCase().includes(q) ||
      (p.campaignTeam || '').toLowerCase().includes(q) ||
      (p.responsibleManagerName || '').toLowerCase().includes(q);
    return matchesType && matchesStatus && matchesSearch;
  });

  const assignedVolIdsForManaged = new Set(
    (managedProgram?.assignedVolunteers || []).map((v) => v.volunteerId)
  );
  const availableVolunteersToAssign = eligibleVolunteers.filter((v) => {
    if (assignedVolIdsForManaged.has(v.id)) return false;
    const q = volunteerSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (v.name || '').toLowerCase().includes(q) ||
      (v.assignedBooth || '').toLowerCase().includes(q) ||
      (v.ward || '').toLowerCase().includes(q) ||
      (v.role || '').toLowerCase().includes(q)
    );
  });

  const statusCounts = {
    All: programs.length,
    Scheduled: programs.filter((p) => p.status === 'Scheduled').length,
    'In Progress': programs.filter((p) => p.status === 'In Progress').length,
    Completed: programs.filter((p) => p.status === 'Completed').length,
    Cancelled: programs.filter((p) => p.status === 'Cancelled').length,
    Overdue: programs.filter((p) => p.isOverdue).length
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header & Controls */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Ground Events & Outreach</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-500 font-normal">Scheduling, Assignments & Tracking</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Programs</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Schedule events, assign eligible managers and volunteers, track verified attendance, and audit every milestone.
            </p>
          </div>

          <div className="flex items-center space-x-2.5">
            <button
              type="button"
              onClick={() => {
                fetchPrograms();
                fetchEligibleAssignees();
              }}
              disabled={isLoadingPrograms}
              className="px-3 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center space-x-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingPrograms ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'cards' ? 'table' : 'cards')}
              className="px-3 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              {viewMode === 'cards' ? 'Table View' : 'Card View'}
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Program</span>
            </button>
          </div>
        </div>

        {/* Success / Error Notifications */}
        {bannerMessage && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-3.5 py-2.5 rounded-xl flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{bannerMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              className="text-emerald-600 hover:text-emerald-800 p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {loadError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs px-3.5 py-2.5 rounded-xl flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-semibold">{loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchPrograms()}
              className="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-900 rounded-lg font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Status Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
          {['All', 'Scheduled', 'In Progress', 'Completed', 'Cancelled', 'Overdue'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setSelectedStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer transition-colors ${
                selectedStatusFilter === st
                  ? st === 'Overdue'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-900 text-white'
                  : st === 'Overdue' && statusCounts.Overdue > 0
                  ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st} ({statusCounts[st]})
            </button>
          ))}
        </div>

        {/* Search & Program Type Filter Bar */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search programs by name, location, team, manager, or objective..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs">
            <button
              type="button"
              onClick={() => setSelectedTypeFilter('All')}
              className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-colors ${
                selectedTypeFilter === 'All'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Types ({programs.length})
            </button>
            {PREDEFINED_PROGRAM_TYPES.map((type) => {
              const count = programs.filter((p) => p.type === type).length;
              return (
                <button
                  type="button"
                  key={type}
                  onClick={() => setSelectedTypeFilter(type)}
                  className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    selectedTypeFilter === type
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {type} {count > 0 && `(${count})`}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoadingPrograms && programs.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-3 shadow-2xs">
          <Loader2 className="w-6 h-6 text-blue-600 animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-600">Loading campaign programs from PostgreSQL...</p>
        </div>
      )}

      {/* Honest Empty State */}
      {!isLoadingPrograms && filteredPrograms.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-3 shadow-2xs">
          <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="font-bold text-slate-800 text-sm">
            {programs.length === 0
              ? 'No campaign programs scheduled yet'
              : 'No programs match your current filter'}
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {programs.length === 0
              ? 'Create your first campaign program to schedule rallies, door-to-door drives, or booth meetings in PostgreSQL.'
              : 'Adjust your search query, status tab, or selected program type filter.'}
          </p>
          {programs.length === 0 && (
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer inline-flex items-center space-x-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Program</span>
            </button>
          )}
        </div>
      )}

      {/* Cards View */}
      {viewMode === 'cards' && filteredPrograms.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPrograms.map((prog) => (
            <div
              key={prog.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:shadow-xs transition-all space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 rounded-md text-[11px] font-bold">
                        {prog.type}
                      </span>
                      {prog.isOverdue && (
                        <span className="px-2 py-0.5 bg-rose-100 text-rose-800 rounded-md text-[10px] font-black uppercase">
                          Overdue
                        </span>
                      )}
                      {prog.rescheduleCount > 0 && (
                        <span className="px-2 py-0.5 bg-amber-50 text-amber-800 rounded-md text-[10px] font-bold">
                          Rescheduled ×{prog.rescheduleCount}
                        </span>
                      )}
                    </div>
                    <h3 className="font-black text-slate-900 text-base mt-1.5">{prog.name}</h3>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                      STATUS_BADGE_MAP[prog.status] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {prog.status}
                  </span>
                </div>

                {/* Date & Location */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 bg-slate-50 rounded-xl flex items-center space-x-2 text-slate-700">
                    <Clock className="w-4 h-4 text-blue-500 shrink-0" />
                    <div>
                      <div className="font-bold">{prog.date}</div>
                      <div className="text-[10px] text-slate-400">{prog.time}</div>
                    </div>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl flex items-center space-x-2 text-slate-700">
                    <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                    <div className="truncate">
                      <div className="font-bold truncate">{prog.location}</div>
                      <div className="text-[10px] text-slate-400">Venue</div>
                    </div>
                  </div>
                </div>

                {/* Objective */}
                {prog.objective && (
                  <div className="p-2.5 bg-blue-50/40 rounded-xl border border-blue-100/80 text-xs text-slate-700 flex items-start space-x-2">
                    <Target className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <div className="font-medium">
                      <strong className="text-slate-900">Objective:</strong> {prog.objective}
                    </div>
                  </div>
                )}

                {/* Operational Metrics Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-2 bg-slate-50 rounded-xl">
                    <div className="text-[10px] text-slate-400">Manager</div>
                    <div className="font-bold text-slate-800 truncate mt-0.5">
                      {prog.responsibleManagerName || 'Unassigned'}
                    </div>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-xl">
                    <div className="text-[10px] text-slate-400">Assigned Vols</div>
                    <div className="font-bold text-blue-600 mt-0.5">
                      {prog.assignedVolunteersCount || 0} Assigned
                      {prog.presentVolunteersCount > 0 ? ` (${prog.presentVolunteersCount} Present)` : ''}
                    </div>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-xl">
                    <div className="text-[10px] text-slate-400">Planned Headcount</div>
                    <div className="font-bold text-slate-700 mt-0.5">
                      {prog.volunteers !== null && prog.volunteers !== undefined ? `${prog.volunteers} Planned` : '—'}
                    </div>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-xl">
                    <div className="text-[10px] text-slate-400">Participants</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {prog.actualParticipants !== null && prog.actualParticipants !== undefined
                        ? `${prog.actualParticipants} Actual`
                        : prog.expectedParticipants !== null && prog.expectedParticipants !== undefined
                        ? `${prog.expectedParticipants} Exp.`
                        : '—'}
                    </div>
                  </div>
                </div>

                {/* Status / Cancellation / Completion Note Preview */}
                {prog.status === 'Cancelled' && prog.cancellationReason && (
                  <div className="p-2.5 bg-rose-50/70 border border-rose-200 rounded-xl text-[11px] text-rose-800">
                    <strong>Cancelled:</strong> {prog.cancellationReason}
                  </div>
                )}
                {prog.status === 'Completed' && prog.completedAt && (
                  <div className="p-2.5 bg-emerald-50/70 border border-emerald-200 rounded-xl text-[11px] text-emerald-800">
                    <strong>Completed:</strong> {formatDateTime(prog.completedAt)}
                    {prog.completedBy ? ` by ${prog.completedBy}` : ''}
                    {prog.completionNotes ? ` — ${prog.completionNotes}` : ''}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="text-slate-500 text-[11px] truncate">
                  Team: <strong className="text-slate-800">{prog.campaignTeam}</strong>
                </div>
                <div className="flex items-center space-x-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(prog)}
                    className="px-2.5 py-1.5 rounded-xl font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center space-x-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  {prog.status === 'Scheduled' && (
                    <button
                      type="button"
                      disabled={manageBusy}
                      onClick={() => handleStartProgram(prog)}
                      className="px-2.5 py-1.5 rounded-xl font-bold bg-amber-500 hover:bg-amber-600 text-white cursor-pointer flex items-center space-x-1 disabled:opacity-50"
                    >
                      <Play className="w-3 h-3" />
                      <span>Start</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openManageModal(prog, 'assignments')}
                    className="px-3 py-1.5 rounded-xl font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer flex items-center space-x-1 shadow-2xs"
                  >
                    <ClipboardList className="w-3 h-3" />
                    <span>Manage</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' && filteredPrograms.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Program Name</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Manager</th>
                  <th className="py-3.5 px-4">Assigned Vols</th>
                  <th className="py-3.5 px-4">Participants (Exp/Act)</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {filteredPrograms.map((prog) => (
                  <tr key={prog.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      <div>{prog.name}</div>
                      {prog.rescheduleCount > 0 && (
                        <span className="text-[10px] text-amber-700 font-semibold">
                          Rescheduled ×{prog.rescheduleCount}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-bold rounded">{prog.type}</span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {prog.date} • {prog.time}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{prog.location}</td>
                    <td className="py-3.5 px-4 text-slate-700">{prog.responsibleManagerName || 'Unassigned'}</td>
                    <td className="py-3.5 px-4 text-blue-700 font-bold">
                      {prog.assignedVolunteersCount || 0} Assigned
                    </td>
                    <td className="py-3.5 px-4 font-bold">
                      {prog.expectedParticipants ?? '—'} / {prog.actualParticipants ?? '—'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          STATUS_BADGE_MAP[prog.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {prog.status}
                      </span>
                      {prog.isOverdue && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-black">
                          OVERDUE
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(prog)}
                        className="text-xs text-slate-600 hover:text-slate-900 font-bold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => openManageModal(prog, 'schedule')}
                        className="text-xs text-blue-600 hover:text-blue-800 font-bold cursor-pointer"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Program Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>{editingProgramId ? 'Edit Campaign Program' : 'Create Campaign Program'}</span>
              </h3>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={closeModal}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs px-3 py-2.5 rounded-xl flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-medium">{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveProgram} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Program Name *</label>
                <input
                  type="text"
                  required
                  maxLength={255}
                  placeholder="e.g., Door-to-Door Voter Drive, Ward 4 Townhall"
                  value={programForm.name}
                  onChange={(e) => setProgramForm({ ...programForm, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Program Type *</label>
                  <select
                    value={programForm.type}
                    onChange={(e) => setProgramForm({ ...programForm, type: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium"
                  >
                    {PREDEFINED_PROGRAM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Assigned Team *</label>
                  <input
                    type="text"
                    required
                    maxLength={255}
                    placeholder="e.g., Ward 4 Mobilization Team"
                    value={programForm.campaignTeam}
                    onChange={(e) => setProgramForm({ ...programForm, campaignTeam: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Responsible Campaign Manager {assigneesLoading ? '(Loading...)' : '(Eligible Only)'}
                </label>
                <select
                  value={programForm.responsibleManagerId}
                  onChange={(e) => {
                    const mgrId = e.target.value;
                    const mgr = eligibleManagers.find((m) => (m.managerId || m.id) === mgrId);
                    setProgramForm({
                      ...programForm,
                      responsibleManagerId: mgrId,
                      campaignTeam: programForm.campaignTeam || (mgr ? mgr.name : '')
                    });
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium"
                >
                  <option value="">-- Unassigned (Optional) --</option>
                  {eligibleManagers.map((m) => (
                    <option key={m.managerId || m.id} value={m.managerId || m.id}>
                      {m.name} ({m.role || 'Campaign Manager'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Date *</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    placeholder="e.g., 2026-11-20 or 15 September 2026"
                    value={programForm.date}
                    onChange={(e) => setProgramForm({ ...programForm, date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Time *</label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    placeholder="e.g., 10:00 AM"
                    value={programForm.time}
                    onChange={(e) => setProgramForm({ ...programForm, time: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Venue / Location *</label>
                <input
                  type="text"
                  required
                  maxLength={255}
                  placeholder="e.g., Community Hall, Ward 4"
                  value={programForm.location}
                  onChange={(e) => setProgramForm({ ...programForm, location: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                />
              </div>

              {isEditingScheduleChanged && (
                <div>
                  <label className="block text-amber-800 font-bold mb-1">
                    Reschedule Reason (Schedule Change Detected)
                  </label>
                  <input
                    type="text"
                    placeholder="Optional reason for changing date, time, or venue"
                    value={programForm.rescheduleReason}
                    onChange={(e) => setProgramForm({ ...programForm, rescheduleReason: e.target.value })}
                    className="w-full bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Planned Volunteer Headcount</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="Optional"
                    value={programForm.volunteers}
                    onChange={(e) => setProgramForm({ ...programForm, volunteers: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Expected Attendees</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="Optional"
                    value={programForm.expectedParticipants}
                    onChange={(e) => setProgramForm({ ...programForm, expectedParticipants: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Program Objective</label>
                <textarea
                  rows={2}
                  placeholder="e.g., Increase voter outreach and distribute candidate manifesto"
                  value={programForm.objective}
                  onChange={(e) => setProgramForm({ ...programForm, objective: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={closeModal}
                  className="px-4 py-2 border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl cursor-pointer shadow-xs flex items-center space-x-1.5 disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {isSubmitting
                      ? 'Saving...'
                      : editingProgramId
                      ? 'Save Changes'
                      : 'Create Program'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Program Operations Modal (Schedule, Managers/Volunteers, Progress/Completion/Cancel, Audit) */}
      {managedProgram && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${STATUS_BADGE_MAP[managedProgram.status] || 'bg-slate-100 text-slate-700'}`}>
                    {managedProgram.status}
                  </span>
                  {managedProgram.isOverdue && (
                    <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 text-[10px] font-black uppercase">
                      Overdue
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400">Program #{managedProgram.id}</span>
                </div>
                <h3 className="font-black text-slate-900 text-lg mt-1">{managedProgram.name}</h3>
                <p className="text-xs text-slate-500">
                  {managedProgram.date} • {managedProgram.time} • {managedProgram.location}
                </p>
              </div>
              <button
                type="button"
                disabled={manageBusy}
                onClick={closeManageModal}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-navigation Tabs */}
            <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3 text-xs">
              {[
                { id: 'schedule', label: 'Schedule & Reschedule', icon: Calendar },
                {
                  id: 'assignments',
                  label: `Managers & Volunteers (${managedProgram.assignedVolunteersCount || 0})`,
                  icon: Users
                },
                { id: 'progress', label: 'Progress & Workflow', icon: ClipboardList },
                { id: 'audit', label: `Audit Trail (${auditLogs.length})`, icon: History }
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setManageTab(t.id)}
                    className={`px-3 py-1.5 rounded-xl font-bold flex items-center space-x-1.5 cursor-pointer transition-colors ${
                      manageTab === t.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {manageError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs px-3.5 py-2.5 rounded-xl flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-semibold">{manageError}</span>
              </div>
            )}

            {manageSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-3.5 py-2.5 rounded-xl flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span className="font-semibold">{manageSuccess}</span>
              </div>
            )}

            {/* TAB 1: SCHEDULE & RESCHEDULE */}
            {manageTab === 'schedule' && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Current Date</div>
                    <div className="font-bold text-slate-900 mt-0.5">{managedProgram.date}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Current Time</div>
                    <div className="font-bold text-slate-900 mt-0.5">{managedProgram.time}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Reschedules Recorded</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {managedProgram.rescheduleCount || 0}
                      {managedProgram.lastRescheduledAt && (
                        <span className="text-[10px] text-slate-500 font-normal block">
                          Last: {formatDateTime(managedProgram.lastRescheduledAt)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {managedProgram.status === 'Completed' || managedProgram.status === 'Cancelled' ? (
                  <div className="p-3 bg-slate-100 rounded-xl text-slate-600 font-medium">
                    Rescheduling is locked because this program is <strong>{managedProgram.status}</strong>.
                  </div>
                ) : (
                  <form onSubmit={handleRescheduleSubmit} className="space-y-3 bg-white border border-slate-200 rounded-xl p-4">
                    <h4 className="font-black text-slate-900 text-sm">Reschedule Program</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">New Date *</label>
                        <input
                          type="text"
                          required
                          value={rescheduleForm.date}
                          onChange={(e) => setRescheduleForm({ ...rescheduleForm, date: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">New Time *</label>
                        <input
                          type="text"
                          required
                          value={rescheduleForm.time}
                          onChange={(e) => setRescheduleForm({ ...rescheduleForm, time: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Venue / Location *</label>
                      <input
                        type="text"
                        required
                        value={rescheduleForm.location}
                        onChange={(e) => setRescheduleForm({ ...rescheduleForm, location: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Reschedule Reason</label>
                      <input
                        type="text"
                        placeholder="Reason for updating date, time, or venue"
                        value={rescheduleForm.reason}
                        onChange={(e) => setRescheduleForm({ ...rescheduleForm, reason: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={manageBusy}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl cursor-pointer disabled:opacity-50"
                      >
                        {manageBusy ? 'Saving...' : 'Confirm Reschedule'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* TAB 2: MANAGERS & VOLUNTEERS */}
            {manageTab === 'assignments' && (
              <div className="space-y-5 text-xs">
                {/* Responsible Manager Section */}
                <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-black text-slate-900 text-sm">Responsible Campaign Manager</h4>
                      <p className="text-[11px] text-slate-500">
                        Eligible managers scoped strictly to this candidate&apos;s campaign in PostgreSQL.
                      </p>
                    </div>
                    {managedProgram.managerAssignedAt && (
                      <span className="text-[10px] text-slate-400">
                        Assigned: {formatDateTime(managedProgram.managerAssignedAt)}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={selectedManagerId}
                      onChange={(e) => setSelectedManagerId(e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium"
                    >
                      <option value="">-- Unassigned --</option>
                      {eligibleManagers.map((m) => (
                        <option key={m.managerId || m.id} value={m.managerId || m.id}>
                          {m.name} ({m.role || 'Campaign Manager'})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={manageBusy}
                      onClick={handleAssignManager}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl cursor-pointer disabled:opacity-50"
                    >
                      {selectedManagerId ? 'Save Manager Assignment' : 'Unassign Manager'}
                    </button>
                  </div>
                </div>

                {/* Actual Volunteer Assignments Section */}
                <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-black text-slate-900 text-sm">
                        Assigned Volunteers ({managedProgram.assignedVolunteersCount || 0})
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Actual volunteer records assigned from PostgreSQL (distinct from planned headcount{' '}
                        {managedProgram.volunteers !== null && managedProgram.volunteers !== undefined
                          ? managedProgram.volunteers
                          : '—'}
                        ).
                      </p>
                    </div>
                  </div>

                  {managedProgram.status !== 'Cancelled' && (
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Filter eligible volunteers by name, booth, or ward..."
                          value={volunteerSearch}
                          onChange={(e) => setVolunteerSearch(e.target.value)}
                          className="bg-white border border-slate-200 rounded-xl p-2 text-slate-900"
                        />
                        <input
                          type="text"
                          placeholder="Assignment role (optional, e.g., Booth Lead)"
                          value={selectedVolunteerRole}
                          onChange={(e) => setSelectedVolunteerRole(e.target.value)}
                          className="bg-white border border-slate-200 rounded-xl p-2 text-slate-900"
                        />
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <select
                          value={selectedVolunteerId}
                          onChange={(e) => setSelectedVolunteerId(e.target.value)}
                          className="flex-1 bg-white border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium"
                        >
                          <option value="">
                            -- Select Eligible Volunteer ({availableVolunteersToAssign.length} available) --
                          </option>
                          {availableVolunteersToAssign.slice(0, 100).map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name} {v.assignedBooth ? `• ${v.assignedBooth}` : ''}{' '}
                              {v.ward ? `(${v.ward})` : ''}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={manageBusy || !selectedVolunteerId}
                          onClick={handleAssignVolunteer}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-1"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Assign Volunteer</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Assigned Volunteers List */}
                  {!managedProgram.assignedVolunteers || managedProgram.assignedVolunteers.length === 0 ? (
                    <div className="p-4 text-center text-slate-500 bg-slate-50 rounded-xl">
                      No actual volunteers assigned to this program yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                      {managedProgram.assignedVolunteers.map((av) => (
                        <div
                          key={av.id}
                          className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-2">
                              <span>{av.volunteerName}</span>
                              <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px]">
                                {av.assignedRole || 'Volunteer'}
                              </span>
                              {av.attendanceStatus && (
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    av.attendanceStatus === 'Present'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : av.attendanceStatus === 'Absent'
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {av.attendanceStatus}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {av.assignedBooth || 'No booth'} • Assigned {formatDateTime(av.assignedAt)} by{' '}
                              {av.assignedByEmail || av.assignedBy}
                            </div>
                          </div>

                          {managedProgram.status !== 'Cancelled' && (
                            <div className="flex items-center space-x-1.5">
                              <button
                                type="button"
                                disabled={manageBusy}
                                onClick={() => handleMarkAttendance(av.volunteerId, 'Present')}
                                className={`px-2 py-1 rounded-lg font-bold cursor-pointer border ${
                                  av.attendanceStatus === 'Present'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                }`}
                              >
                                Present
                              </button>
                              <button
                                type="button"
                                disabled={manageBusy}
                                onClick={() => handleMarkAttendance(av.volunteerId, 'Absent')}
                                className={`px-2 py-1 rounded-lg font-bold cursor-pointer border ${
                                  av.attendanceStatus === 'Absent'
                                    ? 'bg-rose-600 text-white border-rose-600'
                                    : 'border-rose-200 text-rose-700 hover:bg-rose-50'
                                }`}
                              >
                                Absent
                              </button>
                              <button
                                type="button"
                                disabled={manageBusy}
                                onClick={() => handleRemoveVolunteer(av.volunteerId)}
                                className="px-2 py-1 rounded-lg font-bold border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer flex items-center space-x-1"
                              >
                                <UserMinus className="w-3 h-3" />
                                <span>Remove</span>
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: PROGRESS & WORKFLOW */}
            {manageTab === 'progress' && (
              <div className="space-y-5 text-xs">
                {/* Workflow Actions Panel */}
                <div className="border border-slate-200 rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-black text-slate-900 text-sm">Program Execution & Lifecycle</h4>
                      <p className="text-[11px] text-slate-500">
                        Verified Present Volunteers: <strong>{managedProgram.presentVolunteersCount || 0}</strong> •
                        Recorded Actual Participants:{' '}
                        <strong>
                          {managedProgram.actualParticipants !== null && managedProgram.actualParticipants !== undefined
                            ? managedProgram.actualParticipants
                            : 'Not recorded'}
                        </strong>
                      </p>
                    </div>
                    {managedProgram.status === 'Scheduled' && (
                      <button
                        type="button"
                        disabled={manageBusy}
                        onClick={() => handleStartProgram(managedProgram)}
                        className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl cursor-pointer flex items-center space-x-1.5 disabled:opacity-50"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Start Program</span>
                      </button>
                    )}
                  </div>

                  {/* Lifecycle Timestamps */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Started</span>
                      <span className="font-semibold text-slate-800">
                        {managedProgram.startedAt ? `${formatDateTime(managedProgram.startedAt)} (${managedProgram.startedBy || '—'})` : '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Completed</span>
                      <span className="font-semibold text-emerald-700">
                        {managedProgram.completedAt ? `${formatDateTime(managedProgram.completedAt)} (${managedProgram.completedBy || '—'})` : '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Cancelled</span>
                      <span className="font-semibold text-rose-700">
                        {managedProgram.cancelledAt ? `${formatDateTime(managedProgram.cancelledAt)} (${managedProgram.cancelledBy || '—'})` : '—'}
                      </span>
                    </div>
                  </div>

                  {(managedProgram.status === 'Scheduled' || managedProgram.status === 'In Progress') && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      {/* Complete Form */}
                      <form onSubmit={handleCompleteProgram} className="p-3.5 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-2.5">
                        <h5 className="font-black text-emerald-900">Complete Program</h5>
                        <textarea
                          rows={2}
                          placeholder="Completion summary / notes (optional)"
                          value={completionForm.completionNotes}
                          onChange={(e) => setCompletionForm({ ...completionForm, completionNotes: e.target.value })}
                          className="w-full bg-white border border-emerald-200 rounded-xl p-2 text-slate-900"
                        />
                        <input
                          type="text"
                          placeholder="Completion evidence ref / URL (optional)"
                          value={completionForm.completionEvidenceRef}
                          onChange={(e) => setCompletionForm({ ...completionForm, completionEvidenceRef: e.target.value })}
                          className="w-full bg-white border border-emerald-200 rounded-xl p-2 text-slate-900"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            min={0}
                            placeholder="Actual attendees (optional)"
                            value={completionForm.actualParticipants}
                            onChange={(e) => setCompletionForm({ ...completionForm, actualParticipants: e.target.value })}
                            className="bg-white border border-emerald-200 rounded-xl p-2 text-slate-900"
                          />
                          <input
                            type="text"
                            placeholder="Attendance evidence ref"
                            value={completionForm.attendanceEvidenceRef}
                            onChange={(e) =>
                              setCompletionForm({
                                ...completionForm,
                                attendanceEvidenceRef: e.target.value,
                                attendanceEvidenceType: e.target.value ? 'verified_attendance_sheet' : ''
                              })
                            }
                            className="bg-white border border-emerald-200 rounded-xl p-2 text-slate-900"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={manageBusy}
                          className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl cursor-pointer disabled:opacity-50"
                        >
                          Confirm Program Completion
                        </button>
                      </form>

                      {/* Cancel Form */}
                      <form onSubmit={handleCancelProgram} className="p-3.5 bg-rose-50/50 border border-rose-200 rounded-xl space-y-2.5 flex flex-col justify-between">
                        <div className="space-y-2.5">
                          <h5 className="font-black text-rose-900 flex items-center space-x-1">
                            <Ban className="w-3.5 h-3.5" />
                            <span>Cancel Program</span>
                          </h5>
                          <textarea
                            rows={3}
                            required
                            placeholder="Mandatory cancellation reason (e.g., Weather alert / Permission rescheduled)"
                            value={cancellationReason}
                            onChange={(e) => setCancellationReason(e.target.value)}
                            className="w-full bg-white border border-rose-200 rounded-xl p-2 text-slate-900"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={manageBusy}
                          className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl cursor-pointer disabled:opacity-50"
                        >
                          Confirm Cancellation
                        </button>
                      </form>
                    </div>
                  )}
                </div>

                {/* Progress Update Form */}
                {managedProgram.status !== 'Cancelled' && (
                  <form onSubmit={handleRecordProgress} className="border border-slate-200 rounded-xl p-4 space-y-3">
                    <h4 className="font-black text-slate-900 text-sm">Record Progress Update</h4>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Progress Notes *</label>
                      <textarea
                        rows={2}
                        required
                        placeholder="Describe ground execution progress, turnout quality, or field observations..."
                        value={progressForm.progressNotes}
                        onChange={(e) => setProgressForm({ ...progressForm, progressNotes: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Activities Performed</label>
                        <input
                          type="text"
                          placeholder="e.g., Pamphlet distribution, household check-ins"
                          value={progressForm.activitiesPerformed}
                          onChange={(e) => setProgressForm({ ...progressForm, activitiesPerformed: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Responsible Person</label>
                        <input
                          type="text"
                          placeholder="Coordinator / Manager name"
                          value={progressForm.responsiblePersonName}
                          onChange={(e) => setProgressForm({ ...progressForm, responsiblePersonName: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Planned Participants</label>
                        <input
                          type="number"
                          min={0}
                          placeholder="Optional"
                          value={progressForm.plannedParticipants}
                          onChange={(e) => setProgressForm({ ...progressForm, plannedParticipants: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Actual Participants (Verified Only)</label>
                        <input
                          type="number"
                          min={0}
                          placeholder="Requires attendance evidence"
                          value={progressForm.actualParticipants}
                          onChange={(e) => setProgressForm({ ...progressForm, actualParticipants: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Attendance / Evidence Ref</label>
                        <input
                          type="text"
                          placeholder="e.g., Sign-in Sheet #14 / Log ID"
                          value={progressForm.attendanceEvidenceRef}
                          onChange={(e) =>
                            setProgressForm({
                              ...progressForm,
                              attendanceEvidenceRef: e.target.value,
                              attendanceEvidenceType: e.target.value ? 'verified_attendance_sheet' : ''
                            })
                          }
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={manageBusy}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl cursor-pointer disabled:opacity-50"
                      >
                        {manageBusy ? 'Saving...' : 'Save Progress Update'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Progress Updates History */}
                <div className="space-y-2">
                  <h4 className="font-black text-slate-900 text-sm">Recorded Progress Log ({progressUpdates.length})</h4>
                  {progressLoading ? (
                    <div className="p-4 text-center text-slate-500">Loading progress updates...</div>
                  ) : progressUpdates.length === 0 ? (
                    <div className="p-4 text-center text-slate-500 bg-slate-50 rounded-xl">
                      No progress updates recorded yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {progressUpdates.map((pu) => (
                        <div key={pu.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900">{pu.progressNotes}</span>
                            <span className="text-[10px] text-slate-400">{formatDateTime(pu.recordedAt)}</span>
                          </div>
                          {pu.activitiesPerformed && (
                            <div className="text-[11px] text-slate-700">
                              <strong>Activities:</strong> {pu.activitiesPerformed}
                            </div>
                          )}
                          <div className="text-[11px] text-slate-500 flex flex-wrap gap-3">
                            <span>By: {pu.recordedByName || pu.recordedByEmail || pu.recordedBy}</span>
                            {pu.responsiblePersonName && <span>Lead: {pu.responsiblePersonName}</span>}
                            {pu.actualParticipants !== null && (
                              <span className="text-emerald-700 font-semibold">
                                Verified Actual: {pu.actualParticipants} ({pu.attendanceEvidenceRef || pu.attendanceEvidenceType || 'Verified'})
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: AUDIT TRAIL */}
            {manageTab === 'audit' && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-slate-900 text-sm">Immutable PostgreSQL Audit Trail</h4>
                  <button
                    type="button"
                    onClick={() => loadManagedProgramDetails(managedProgram.id)}
                    className="px-2.5 py-1 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-bold cursor-pointer"
                  >
                    Refresh
                  </button>
                </div>

                {auditLoading ? (
                  <div className="p-6 text-center text-slate-500">Loading audit trail...</div>
                ) : auditLogs.length === 0 ? (
                  <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl">
                    No audit entries recorded for this program yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="p-3 bg-white space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 bg-slate-900 text-white rounded text-[10px] font-bold">
                            {log.action}
                          </span>
                          <span className="text-[11px] text-slate-400">{formatDateTime(log.createdAt)}</span>
                        </div>
                        <div className="text-[11px] text-slate-600">
                          Actor: <strong>{log.userName}</strong> {log.userEmail ? `(${log.userEmail})` : ''}
                        </div>
                        {log.details && Object.keys(log.details).length > 0 && (
                          <pre className="text-[10px] bg-slate-50 p-2 rounded-lg text-slate-700 overflow-x-auto">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
