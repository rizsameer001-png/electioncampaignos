import React, { useState, useMemo, useEffect } from 'react';
import UserElectionCountdown from './UserElectionCountdown.jsx';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Edit2,
  Download,
  Printer,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Filter,
  Search,
  Flag,
  Radio,
  FileText,
  ShieldCheck,
  Zap,
  TrendingUp,
  X,
  RefreshCw,
  Award,
  Layers,
  ArrowRight,
  Flame,
  CheckSquare,
  Square,
  Landmark,
  Building,
  Vote,
  CalendarDays,
  GanttChartSquare,
  ListOrdered,
  FileBadge,
  Check,
  AlertTriangle,
  MoveHorizontal
} from 'lucide-react';
import {
  getStoredRoadmapEvents,
  saveRoadmapEvent,
  updateRoadmapEventDate,
  deleteRoadmapEvent,
  toggleRoadmapEventStatus,
  calculateEventCountdown,
  exportRoadmapToCsv,
  ROADMAP_EVENT_CATEGORIES
} from '../../services/roadmapService';
import electoralHubService from '../../services/electoralHubService';
import { useAuth } from '../../context/AuthContext.jsx';

export function CampaignRoadmapTimeline({ compact = false, activeViewId = 'campaign-roadmap' }) {
  const { role, currentUser, authorizedConstituency, isCandidateRestricted } = useAuth();
  const isCandidate = role === 'candidate' || isCandidateRestricted;
  const isSuperAdmin = role === 'super_admin' || role === 'superadmin';
  const candidateScopeConstituency = authorizedConstituency || currentUser?.constituencyName || 'Varanasi';

  // Determine initial tab from activeViewId
  const getInitialTab = (viewId) => {
    switch (viewId) {
      case 'election-dashboard': return 'dashboard';
      case 'elections-directory':
      case 'elections':
      case 'elections-master': return 'directory';
      case 'polling-phases': return 'phases';
      case 'phase-timeline': return 'timeline';
      case 'election-calendar': return 'calendar';
      case 'statutory-calendar': return 'statutory';
      case 'audit':
      case 'schedule-audit':
      case 'electoral-audit': return 'audit';
      default: return 'dashboard';
    }
  };

  // Primary Active Tab: 'dashboard' | 'directory' | 'phases' | 'timeline' | 'calendar' | 'statutory' | 'audit' | 'add-phase'
  const [activeTab, setActiveTab] = useState(() => getInitialTab(activeViewId));

  // Sync tab if activeViewId changes
  useEffect(() => {
    setActiveTab(getInitialTab(activeViewId));
  }, [activeViewId]);

  // Master Data State from PostgreSQL
  const [loading, setLoading] = useState(true);
  const [elections, setElections] = useState([]);
  const [selectedElectionId, setSelectedElectionId] = useState('');
  const [phases, setPhases] = useState([]);
  const [events, setEvents] = useState([]);
  const [states, setStates] = useState([]);
  const [pcs, setPcs] = useState([]);
  const [acs, setAcs] = useState([]);

  // UI State
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showPlotForm, setShowPlotForm] = useState(false);
  const [isEditingEvent, setIsEditingEvent] = useState(false);
  const [showAddElectionModal, setShowAddElectionModal] = useState(false);
  const [editingElection, setEditingElection] = useState(null);
  const [showEditElectionModal, setShowEditElectionModal] = useState(false);
  const [showAddPhaseModal, setShowAddPhaseModal] = useState(false);
  const [editingPhase, setEditingPhase] = useState(null);
  const [showEditPhaseModal, setShowEditPhaseModal] = useState(false);
  const [selectedEventDetails, setSelectedEventDetails] = useState(null);
  const [successToast, setSuccessToast] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [timelineMode, setTimelineMode] = useState('timeline'); // 'timeline' | 'gantt'
  const [auditData, setAuditData] = useState(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState(null);

  // Calendar State (Year & Month)
  const [calendarDate, setCalendarDate] = useState(() => new Date(2026, 1, 1)); // Feb 2026

  // Form State for Plotting New Event / Deadline
  const [form, setForm] = useState({
    id: '',
    title: '',
    category: 'filing_deadline',
    date: '2026-02-18',
    time: '11:00',
    location: '',
    speakers: '',
    priority: 'Critical',
    status: 'Upcoming',
    phase: 'Phase 1: Legal & Nominations',
    description: '',
    checklistText: '',
    isEcMandatory: false,
    state_id: '',
    pc_id: '',
    ac_id: '',
    election_id: ''
  });

  // Form State for Creating / Editing an Election
  const [electionForm, setElectionForm] = useState({
    id: '',
    title: '',
    election_type_id: 'Vidhan Sabha (Assembly)',
    election_year: 2026,
    state_id: 1,
    total_seats: 403,
    status: 'UNDER_PREPARATION',
    nomination_start_date: '2026-02-10',
    nomination_end_date: '2026-02-17',
    scrutiny_date: '2026-02-18',
    withdrawal_end_date: '2026-02-20',
    polling_start_date: '2026-03-05',
    polling_end_date: '2026-03-28',
    counting_date: '2026-04-02',
    result_declaration_date: '2026-04-02',
    code_of_conduct_date: '2026-01-15',
    description: ''
  });

  // Form State for Creating a Polling Phase
  const [phaseForm, setPhaseForm] = useState({
    id: '',
    election_id: '',
    phase_number: 1,
    phase_name: '',
    state_id: 1,
    notification_date: '2026-02-10',
    nomination_last_date: '2026-02-17',
    scrutiny_date: '2026-02-18',
    withdrawal_last_date: '2026-02-20',
    poll_date: '2026-03-05',
    counting_date: '2026-04-02',
    total_constituencies: 50,
    status: 'Scheduled',
    assigned_pcs: [],
    assigned_acs: [],
    description: ''
  });

  // Initial Data Fetch from PostgreSQL
  useEffect(() => {
    loadAllMasterData();
  }, []);

  // When selected election changes, load its phases & events
  useEffect(() => {
    if (selectedElectionId) {
      loadElectionScopedData(selectedElectionId);
    }
  }, [selectedElectionId]);

  const showNotification = (msg) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(''), 4500);
  };

  const showError = (err) => {
    setErrorMessage(err);
    setTimeout(() => setErrorMessage(''), 5500);
  };

  const normalizeArray = (res) => {
    if (Array.isArray(res)) return res;
    if (res && typeof res === 'object') {
      if (Array.isArray(res.data)) return res.data;
      if (Array.isArray(res.states)) return res.states;
      if (Array.isArray(res.pcs)) return res.pcs;
      if (Array.isArray(res.acs)) return res.acs;
      if (Array.isArray(res.phases)) return res.phases;
      if (Array.isArray(res.events)) return res.events;
      if (Array.isArray(res.elections)) return res.elections;
      if (Array.isArray(res.results)) return res.results;
      if (Array.isArray(res.items)) return res.items;
    }
    return [];
  };

  const loadAllMasterData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Elections
      const elRes = await electoralHubService.getElections();
      const loadedElections = normalizeArray(elRes);
      setElections(loadedElections);

      // Default to first active or 2026 election
      const defaultEl = loadedElections.find(e => e.id === 'ELEC-2026-UP-AE') || loadedElections[0];
      const targetId = defaultEl ? defaultEl.id : '';
      setSelectedElectionId(targetId);

      // 2. Fetch States from Electoral Data Hub
      const stRes = await electoralHubService.getStates();
      setStates(normalizeArray(stRes));

      // 3. Fetch PCs & ACs for assignment helpers
      const pcsRes = await electoralHubService.getPcs();
      setPcs(normalizeArray(pcsRes));

      const acsRes = await electoralHubService.getAcs({ limit: 100 });
      setAcs(normalizeArray(acsRes));

      if (targetId) {
        await loadElectionScopedData(targetId);
      }
    } catch (err) {
      console.error('Error initializing Elections & Schedule Master:', err);
      showError('Failed to load authoritative election data from PostgreSQL.');
    } finally {
      setLoading(false);
    }
  };

  const loadElectionScopedData = async (electionId) => {
    try {
      // Load Phases from PostgreSQL
      const phRes = await electoralHubService.getPollingPhases({ electionId });
      setPhases(normalizeArray(phRes));

      // Load Roadmap Events from PostgreSQL
      const evData = await getStoredRoadmapEvents({ electionId });
      setEvents(normalizeArray(evData));

      // Update Phase Form default election
      setPhaseForm(prev => ({
        ...prev,
        election_id: electionId
      }));
    } catch (err) {
      console.error('Error loading election-scoped data:', err);
    }
  };

  // Currently Active Election object
  const activeElection = useMemo(() => {
    return elections.find(e => e.id === selectedElectionId) || elections[0] || null;
  }, [elections, selectedElectionId]);

  // Filtered Events
  const filteredEvents = useMemo(() => {
    return events.filter(e => {
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (priorityFilter !== 'all' && e.priority !== priorityFilter) return false;
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = (e.title || '').toLowerCase().includes(q);
        const matchLoc = (e.location || '').toLowerCase().includes(q);
        const matchSpeakers = (e.speakers || '').toLowerCase().includes(q);
        const matchDesc = (e.description || '').toLowerCase().includes(q);
        const matchPhase = (e.phase || '').toLowerCase().includes(q);
        if (!matchTitle && !matchLoc && !matchSpeakers && !matchDesc && !matchPhase) return false;
      }
      return true;
    });
  }, [events, categoryFilter, priorityFilter, statusFilter, searchQuery]);

  // Telemetry Metrics
  const metrics = useMemo(() => {
    const total = events.length;
    const completed = events.filter(e => e.status === 'Completed').length;
    const deadlines = events.filter(e => e.category === 'filing_deadline').length;
    const debates = events.filter(e => e.category === 'debate_date').length;
    const rallies = events.filter(e => e.category === 'key_event').length;
    const critical = events.filter(e => e.priority === 'Critical' && e.status !== 'Completed').length;

    const upcomingDeadlines = events
      .filter(e => e.category === 'filing_deadline' && e.status !== 'Completed')
      .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));
    const nextDeadline = upcomingDeadlines[0] || null;

    const upcomingDebates = events
      .filter(e => e.category === 'debate_date' && e.status !== 'Completed')
      .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));
    const nextDebate = upcomingDebates[0] || null;

    const totalPhases = phases.length;
    const completedPhases = phases.filter(p => p.status === 'Completed').length;
    const totalPhaseSeats = phases.reduce((acc, p) => acc + (parseInt(p.total_constituencies, 10) || 0), 0);

    return {
      total,
      completed,
      pctCompleted: total > 0 ? Math.round((completed / total) * 100) : 0,
      deadlines,
      debates,
      rallies,
      critical,
      nextDeadline,
      nextDebate,
      totalPhases,
      completedPhases,
      totalPhaseSeats
    };
  }, [events, phases]);

  // Group events by phases
  const phaseGroups = useMemo(() => {
    const standardPhases = [
      'Phase 1: Legal & Nominations',
      'Phase 2: Public Mobilization',
      'Phase 3: Debates & Outreach',
      'Phase 4: Final Campaign Sprint',
      'Phase 5: Polling & Counting'
    ];

    const grouped = {};
    standardPhases.forEach(p => {
      grouped[p] = filteredEvents.filter(e => (e.phase || 'Phase 1: Legal & Nominations') === p);
    });

    // Also include any other phases present in filteredEvents
    filteredEvents.forEach(e => {
      const p = e.phase || 'Phase 1: Legal & Nominations';
      if (!grouped[p]) {
        grouped[p] = [e];
      }
    });

    return grouped;
  }, [filteredEvents]);

  // Handlers for Events
  const handleOpenCreateEventForm = () => {
    setIsEditingEvent(false);
    setForm({
      id: '',
      title: '',
      category: 'filing_deadline',
      date: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
      time: '11:00',
      location: 'District Magistrate Collectorate Office',
      speakers: 'Candidate & Legal Advisory Team',
      priority: 'Critical',
      status: 'Upcoming',
      phase: 'Phase 1: Legal & Nominations',
      description: '',
      checklistText: 'Verify Form 26 Affidavit\nCheck 10 electors signatures\nSubmit Challan receipt',
      isEcMandatory: true,
      election_id: selectedElectionId,
      state_id: activeElection?.state_id || 1,
      pc_id: 1,
      ac_id: ''
    });
    setShowPlotForm(true);
  };

  const handleOpenEditEventForm = (ev) => {
    setIsEditingEvent(true);
    setForm({
      id: ev.id,
      title: ev.title || '',
      category: ev.category || 'filing_deadline',
      date: ev.date || new Date().toISOString().slice(0, 10),
      time: ev.time || '10:00',
      location: ev.location || '',
      speakers: ev.speakers || '',
      priority: ev.priority || 'Critical',
      status: ev.status || 'Upcoming',
      phase: ev.phase || 'Phase 1: Legal & Nominations',
      description: ev.description || '',
      checklistText: Array.isArray(ev.checklist) ? ev.checklist.join('\n') : '',
      isEcMandatory: !!ev.isEcMandatory,
      election_id: ev.election_id || selectedElectionId,
      state_id: ev.state_id || '',
      pc_id: ev.pc_id || '',
      ac_id: ev.ac_id || ''
    });
    setShowPlotForm(true);
  };

  const handleSaveEventForm = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showError('Please enter an event or milestone title.');
      return;
    }

    const checklist = form.checklistText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);

    const eventPayload = {
      ...form,
      checklist,
      election_id: form.election_id || selectedElectionId,
      state_id: form.state_id ? parseInt(form.state_id, 10) : null,
      pc_id: form.pc_id ? parseInt(form.pc_id, 10) : null,
      ac_id: form.ac_id ? parseInt(form.ac_id, 10) : null
    };

    try {
      const res = await saveRoadmapEvent(eventPayload);
      if (res.success) {
        setEvents(res.allEvents);
        setShowPlotForm(false);
        showNotification(isEditingEvent ? 'Roadmap milestone successfully updated in PostgreSQL!' : 'New milestone plotted and committed to PostgreSQL!');
      }
    } catch (err) {
      showError(err.message || 'Failed to save milestone to PostgreSQL database.');
    }
  };

  // Drag and Drop Date Re-scheduling Handler (Verified PostgreSQL Persistence)
  const handleDropEventOnDate = async (eventId, targetDate) => {
    if (!eventId || !targetDate) return;
    try {
      const res = await updateRoadmapEventDate(eventId, targetDate);
      if (res.success) {
        setEvents(res.allEvents);
        showNotification(`Event successfully rescheduled to ${targetDate} (committed to PostgreSQL)`);
      }
    } catch (err) {
      showError(err.message || 'Failed to update event date in PostgreSQL.');
    }
  };

  const handleDeleteEvent = async (id, title) => {
    if (window.confirm(`Are you sure you want to remove "${title}" from PostgreSQL database?`)) {
      try {
        const updated = await deleteRoadmapEvent(id, selectedElectionId);
        setEvents(updated);
        showNotification('Roadmap event deleted from PostgreSQL.');
        if (selectedEventDetails?.id === id) setSelectedEventDetails(null);
      } catch (err) {
        showError(err.message || 'Failed to delete event.');
      }
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      const updated = await toggleRoadmapEventStatus(id, selectedElectionId);
      setEvents(updated);
    } catch (err) {
      showError(err.message || 'Failed to toggle event status in PostgreSQL.');
    }
  };

  // ==========================================
  // ELECTION & PHASE CRUD + AUDIT HANDLERS
  // ==========================================

  // Open Create Election Modal with clean slate
  const handleOpenCreateElectionModal = () => {
    setElectionForm({
      id: '',
      title: '',
      election_type_id: 'Vidhan Sabha (Assembly)',
      election_year: new Date().getFullYear(),
      state_id: 1,
      total_seats: 403,
      status: 'UNDER_PREPARATION',
      nomination_start_date: '',
      nomination_end_date: '',
      scrutiny_date: '',
      withdrawal_end_date: '',
      polling_start_date: '',
      polling_end_date: '',
      counting_date: '',
      result_declaration_date: '',
      code_of_conduct_date: '',
      description: ''
    });
    setShowAddElectionModal(true);
  };

  // Open Edit Election Modal
  const handleOpenEditElectionModal = (el) => {
    setEditingElection(el);
    setElectionForm({
      id: el.id,
      title: el.title || '',
      election_type_id: el.election_type_id || 'Vidhan Sabha (Assembly)',
      election_year: el.election_year || 2026,
      state_id: el.state_id || '',
      total_seats: el.total_seats || 403,
      status: el.status || 'UNDER_PREPARATION',
      nomination_start_date: el.nomination_start_date || '',
      nomination_end_date: el.nomination_end_date || '',
      scrutiny_date: el.scrutiny_date || '',
      withdrawal_end_date: el.withdrawal_end_date || '',
      polling_start_date: el.polling_start_date || '',
      polling_end_date: el.polling_end_date || '',
      counting_date: el.counting_date || '',
      result_declaration_date: el.result_declaration_date || '',
      code_of_conduct_date: el.code_of_conduct_date || '',
      description: el.description || ''
    });
    setShowEditElectionModal(true);
  };

  // Election Creation Handler
  const handleCreateElection = async (e) => {
    e.preventDefault();
    if (!electionForm.title.trim()) {
      showError('Election title is required.');
      return;
    }

    try {
      const payload = {
        ...electionForm,
        state_id: electionForm.state_id ? parseInt(electionForm.state_id, 10) : null,
        total_seats: parseInt(electionForm.total_seats, 10) || 0
      };

      const res = await electoralHubService.createElection(payload);
      if (res.success) {
        const reRead = await electoralHubService.getElections();
        const loaded = normalizeArray(reRead);
        setElections(loaded);
        if (res.data?.id) {
          setSelectedElectionId(res.data.id);
        }
        setShowAddElectionModal(false);
        showNotification(`Election "${res.data?.title || electionForm.title}" successfully created and saved in PostgreSQL!`);
      }
    } catch (err) {
      showError(err.message || 'Failed to create election in database.');
    }
  };

  // Election Update Handler
  const handleUpdateElection = async (e) => {
    e.preventDefault();
    if (!electionForm.title.trim()) {
      showError('Election title is required.');
      return;
    }
    if (!editingElection?.id) {
      showError('Target election ID missing.');
      return;
    }

    try {
      const payload = {
        ...electionForm,
        state_id: electionForm.state_id ? parseInt(electionForm.state_id, 10) : null,
        total_seats: parseInt(electionForm.total_seats, 10) || 0
      };

      const res = await electoralHubService.updateElection(editingElection.id, payload);
      if (res.success) {
        const reRead = await electoralHubService.getElections();
        setElections(normalizeArray(reRead));
        setShowEditElectionModal(false);
        showNotification(`Election "${electionForm.title}" successfully updated in PostgreSQL!`);
      }
    } catch (err) {
      showError(err.message || 'Failed to update election in database.');
    }
  };

  // Delete Election Handler
  const handleDeleteElection = async (el) => {
    if (!window.confirm(`Are you sure you want to delete election "${el.title}" (${el.id}) from PostgreSQL?`)) {
      return;
    }
    try {
      const res = await electoralHubService.deleteElection(el.id);
      if (res.success) {
        showNotification(`Election "${el.title}" deleted.`);
        await loadAllMasterData();
      }
    } catch (err) {
      if (err.message && err.message.includes('dependent records')) {
        if (window.confirm(`${err.message}\n\nWould you like to force delete this election along with all attached phases and roadmap events?`)) {
          try {
            const token = localStorage.getItem('campaign_os_token') || 'jwt-super_admin-eyJyb2xlIjoic3VwZXJfYWRtaW4ifQ==';
            const delRes = await fetch(`/api/elections/${encodeURIComponent(el.id)}?cascade=true`, {
              method: 'DELETE',
              headers: { 'Authorization': `Bearer ${token}` }
            });
            const delData = await delRes.json();
            if (delData.success) {
              showNotification(`Election "${el.title}" and dependencies deleted.`);
              await loadAllMasterData();
            } else {
              showError(delData.error || 'Failed to delete election.');
            }
          } catch (cErr) {
            showError(cErr.message || 'Cascade deletion failed.');
          }
        }
      } else {
        showError(err.message || 'Failed to delete election.');
      }
    }
  };

  // Open Create Phase Modal with clean defaults
  const handleOpenCreatePhaseModal = () => {
    const nextNum = phases.length > 0 ? Math.max(...phases.map(p => p.phase_number || 0)) + 1 : 1;
    setPhaseForm({
      id: '',
      election_id: selectedElectionId,
      phase_number: nextNum,
      phase_name: `Phase ${nextNum}: `,
      state_id: activeElection?.state_id || 1,
      notification_date: '',
      nomination_last_date: '',
      scrutiny_date: '',
      withdrawal_last_date: '',
      poll_date: '',
      counting_date: activeElection?.counting_date || '',
      total_constituencies: 50,
      status: 'Scheduled',
      assigned_pcs: [],
      assigned_acs: [],
      description: ''
    });
    setShowAddPhaseModal(true);
  };

  // Open Edit Phase Modal
  const handleOpenEditPhaseModal = (ph) => {
    setEditingPhase(ph);
    setPhaseForm({
      id: ph.id,
      election_id: ph.election_id || selectedElectionId,
      phase_number: ph.phase_number || 1,
      phase_name: ph.phase_name || '',
      state_id: ph.state_id || activeElection?.state_id || 1,
      notification_date: ph.notification_date || '',
      nomination_last_date: ph.nomination_last_date || '',
      scrutiny_date: ph.scrutiny_date || '',
      withdrawal_last_date: ph.withdrawal_last_date || '',
      poll_date: ph.poll_date || '',
      counting_date: ph.counting_date || '',
      total_constituencies: ph.total_constituencies || 0,
      status: ph.status || 'Scheduled',
      assigned_pcs: Array.isArray(ph.assigned_pcs) ? ph.assigned_pcs : [],
      assigned_acs: Array.isArray(ph.assigned_acs) ? ph.assigned_acs : [],
      description: ph.description || ''
    });
    setShowEditPhaseModal(true);
  };

  // Polling Phase Creation Handler
  const handleCreatePhase = async (e) => {
    e.preventDefault();
    if (!phaseForm.phase_name.trim()) {
      showError('Please enter a phase name.');
      return;
    }
    if (!phaseForm.poll_date) {
      showError('Please specify the polling date.');
      return;
    }

    try {
      const payload = {
        ...phaseForm,
        election_id: phaseForm.election_id || selectedElectionId,
        state_id: phaseForm.state_id ? parseInt(phaseForm.state_id, 10) : null,
        total_constituencies: parseInt(phaseForm.total_constituencies, 10) || 0
      };

      const res = await electoralHubService.createPollingPhase(payload);
      if (res.success) {
        await loadElectionScopedData(selectedElectionId);
        setShowAddPhaseModal(false);
        showNotification(`Polling Phase "${res.data?.phase_name || phaseForm.phase_name}" created & committed to PostgreSQL!`);
      }
    } catch (err) {
      showError(err.message || 'Failed to create polling phase.');
    }
  };

  // Polling Phase Update Handler
  const handleUpdatePhase = async (e) => {
    e.preventDefault();
    if (!phaseForm.phase_name.trim()) {
      showError('Please enter a phase name.');
      return;
    }
    if (!phaseForm.poll_date) {
      showError('Please specify the polling date.');
      return;
    }
    if (!editingPhase?.id) {
      showError('Target phase ID missing.');
      return;
    }

    try {
      const payload = {
        ...phaseForm,
        state_id: phaseForm.state_id ? parseInt(phaseForm.state_id, 10) : null,
        total_constituencies: parseInt(phaseForm.total_constituencies, 10) || 0
      };

      const res = await electoralHubService.updatePollingPhase(editingPhase.id, payload);
      if (res.success) {
        await loadElectionScopedData(selectedElectionId);
        setShowEditPhaseModal(false);
        showNotification(`Phase "${phaseForm.phase_name}" successfully updated in PostgreSQL!`);
      }
    } catch (err) {
      showError(err.message || 'Failed to update polling phase.');
    }
  };

  // Polling Phase Delete Handler
  const handleDeletePhase = async (ph) => {
    if (!window.confirm(`Are you sure you want to delete phase "${ph.phase_name}" (Phase ${ph.phase_number}) from PostgreSQL?`)) {
      return;
    }
    try {
      const res = await electoralHubService.deletePollingPhase(ph.id);
      if (res.success) {
        await loadElectionScopedData(selectedElectionId);
        showNotification(`Phase "${ph.phase_name}" removed from database.`);
      }
    } catch (err) {
      showError(err.message || 'Failed to delete polling phase.');
    }
  };

  // Schedule Audit Runner
  const runScheduleAudit = async () => {
    setAuditLoading(true);
    setAuditError(null);
    try {
      const res = await electoralHubService.auditSchedule();
      setAuditData(res);
    } catch (err) {
      console.error('Audit execution error:', err);
      setAuditError(err.message || 'Failed to run comprehensive schedule audit.');
    } finally {
      setAuditLoading(false);
    }
  };

  const getCategoryMeta = (catId) => {
    return ROADMAP_EVENT_CATEGORIES.find(c => c.id === catId) || ROADMAP_EVENT_CATEGORIES[0];
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-700 text-white px-5 py-3 rounded-xl shadow-xl flex items-center space-x-3 text-sm font-semibold animate-fade-in border border-emerald-500">
          <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Error Alert */}
      {errorMessage && (
        <div className="fixed top-4 right-4 z-50 bg-rose-700 text-white px-5 py-3 rounded-xl shadow-xl flex items-center space-x-3 text-sm font-semibold animate-fade-in border border-rose-500">
          <AlertTriangle className="w-5 h-5 text-rose-200 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main Header & Scoped Election Switcher */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/20 via-transparent to-transparent pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center space-x-2 px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-full text-xs font-bold uppercase tracking-wider border border-indigo-500/30">
                <Vote className="w-3.5 h-3.5" />
                <span>Elections & Schedule Master</span>
              </div>
              <span className="inline-flex items-center space-x-1 px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-full text-xs font-bold border border-emerald-500/30 font-mono">
                <Check className="w-3 h-3 text-emerald-400" />
                <span>PostgreSQL Canonical Hub</span>
              </span>
              {isCandidate && (
                <span className="inline-flex items-center space-x-1 px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs font-bold border border-blue-500/30">
                  <span>🔒 Scoped: {candidateScopeConstituency}</span>
                </span>
              )}
            </div>

            <h1 className="text-2xl lg:text-3xl font-black text-white tracking-tight">
              Election Operations & Schedule Master
            </h1>
            <p className="text-sm text-slate-300 max-w-3xl">
              PostgreSQL-backed statutory calendar, phased polling schedules, ECI regulatory compliance, and chronological campaign milestones mapped directly to the Universal Electoral Data Hub.
            </p>
          </div>

          {/* Scoped Election Switcher & Quick Actions */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Election Selector Dropdown */}
            <div className="bg-slate-800/90 border border-slate-700 rounded-xl p-1.5 flex items-center space-x-2">
              <Landmark className="w-4 h-4 text-indigo-400 ml-1.5 shrink-0" />
              <select
                value={selectedElectionId}
                onChange={e => setSelectedElectionId(e.target.value)}
                className="bg-transparent text-white text-xs font-bold focus:outline-hidden pr-2 cursor-pointer"
              >
                {elections.map(el => (
                  <option key={el.id} value={el.id} className="bg-slate-900 text-white">
                    {el.title} ({el.election_year})
                  </option>
                ))}
              </select>
            </div>

            {isSuperAdmin && (
              <button
                onClick={handleOpenCreateElectionModal}
                className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4 text-indigo-400" />
                <span>New Election</span>
              </button>
            )}

            {isSuperAdmin && (
              <button
                onClick={handleOpenCreateEventForm}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center space-x-2 transition-all cursor-pointer hover:shadow-indigo-500/25"
              >
                <Plus className="w-4 h-4" />
                <span>Plot Milestone</span>
              </button>
            )}

            <button
              onClick={() => exportRoadmapToCsv(events)}
              className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-all cursor-pointer"
              title="Export CSV"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Live Countdown & Compliance Widgets */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-6 pt-6 border-t border-slate-800">
          {/* Active Election Scope */}
          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-indigo-500/30 backdrop-blur-xs flex items-start space-x-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
              <Building className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider block">Active Election Scope</span>
              <p className="text-xs font-bold text-white truncate mt-0.5" title={activeElection?.title}>
                {activeElection?.title || 'Loading election...'}
              </p>
              <div className="flex items-center space-x-2 mt-1">
                <span className="text-[10px] font-mono text-indigo-200 bg-indigo-900/60 px-1.5 py-0.5 rounded font-bold">
                  {activeElection?.state_name || 'National'}
                </span>
                <span className="text-[10px] text-slate-300 font-bold">
                  {activeElection?.total_seats || 0} Total Seats
                </span>
              </div>
            </div>
          </div>

          {/* Next Statutory Deadline */}
          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-rose-500/30 backdrop-blur-xs flex items-start space-x-3">
            <div className="w-9 h-9 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-bold text-rose-300 uppercase tracking-wider block">ECI Statutory Deadline</span>
              {metrics.nextDeadline ? (
                <>
                  <p className="text-xs font-bold text-white truncate mt-0.5" title={metrics.nextDeadline.title}>
                    {metrics.nextDeadline.title}
                  </p>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className="text-[10px] font-mono text-rose-200 bg-rose-900/60 px-1.5 py-0.5 rounded font-bold">
                      📅 {metrics.nextDeadline.date}
                    </span>
                    <span className="text-[10px] font-bold text-rose-300">
                      {calculateEventCountdown(metrics.nextDeadline.date, metrics.nextDeadline.time).text}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-400 mt-1">All deadlines filed</p>
              )}
            </div>
          </div>

          {/* Polling Phases Progress */}
          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-emerald-500/30 backdrop-blur-xs flex items-start space-x-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
              <ListOrdered className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">Phased Polling Progress</span>
                <span className="text-xs font-mono font-black text-emerald-400">{metrics.totalPhases} Phases</span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                <strong className="text-white">{metrics.totalPhaseSeats}</strong> constituencies scheduled across phases
              </p>
              <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden mt-1.5">
                <div 
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${metrics.totalPhases > 0 ? (metrics.completedPhases / metrics.totalPhases) * 100 : 0}%` }} 
                />
              </div>
            </div>
          </div>

          {/* Milestone Progress */}
          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-amber-500/30 backdrop-blur-xs flex items-start space-x-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">Milestones Completed</span>
                <span className="text-xs font-mono font-black text-amber-400">{metrics.pctCompleted}%</span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                <strong className="text-white">{metrics.completed}</strong> of {metrics.total} events completed
              </p>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {metrics.deadlines} filing deadlines | {metrics.critical} critical
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ECI Statutory Authority & Delimitation Notice Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start space-x-3 text-amber-900 shadow-2xs">
        <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-amber-950">
              ECI Regulatory Compliance & Delimitation Authority Notice
            </span>
            <span className="px-2 py-0.5 bg-amber-200 text-amber-800 text-[10px] font-mono font-bold rounded">
              RPA 1951 Statutory Boundary
            </span>
          </div>
          <p className="text-xs text-amber-800 leading-relaxed">
            All election dates, nomination windows, and phased polling distributions displayed in this system are internal campaign-planning projections and must <strong>NOT</strong> be treated as official Election Commission of India (ECI) gazette data until formally notified by ECI. Under ECI delimitation orders, Uttar Pradesh has exactly <strong>403 Assembly Constituencies (AC-1 to AC-403)</strong>.
          </p>
        </div>
      </div>

      {/* Primary Section Navigation Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Election Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('directory')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'directory'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Building className="w-4 h-4" />
            <span>Elections Directory ({elections.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('phases')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'phases'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <ListOrdered className="w-4 h-4" />
            <span>Polling Phase Schedule ({phases.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('timeline')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'timeline'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Phase Timeline & Gantt</span>
          </button>

          <button
            onClick={() => setActiveTab('calendar')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'calendar'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <CalendarDays className="w-4 h-4" />
            <span>Election Calendar</span>
          </button>

          <button
            onClick={() => setActiveTab('statutory')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'statutory'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <FileBadge className="w-4 h-4" />
            <span>Statutory Calendar (ECI)</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('audit');
              runScheduleAudit();
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'audit'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Schedule Audit</span>
            {auditData?.summary?.errorCount > 0 && (
              <span className="px-1.5 py-0.2 bg-rose-500 text-white text-[10px] rounded-full font-bold">
                {auditData.summary.errorCount}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              loadAllMasterData();
              showNotification('Refreshing all electoral data from PostgreSQL...');
            }}
            className="p-2.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
            title="Refresh All Electoral Master Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleOpenCreatePhaseModal}
            className="ml-auto px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Polling Phase</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: ELECTION DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* User-Scoped Real-Time Election Countdown */}
          <UserElectionCountdown />

          {/* Active Election Scope Summary Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Selected Election Profile</span>
                <h2 className="text-xl font-black text-slate-900 mt-0.5">{activeElection?.title}</h2>
                <p className="text-xs text-slate-500 mt-1">{activeElection?.description}</p>
              </div>

              <div className="flex items-center space-x-2">
                <span className={`px-3 py-1 rounded-full text-xs font-black tracking-wide ${
                  activeElection?.status === 'CONCLUDED' ? 'bg-slate-100 text-slate-700' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                }`}>
                  ● {activeElection?.status || 'UNDER_PREPARATION'}
                </span>
                <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-bold">
                  Year: {activeElection?.election_year}
                </span>
              </div>
            </div>

            {/* Key Dates Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Code of Conduct</span>
                <span className="text-xs font-black text-slate-800 font-mono mt-0.5 block">
                  {activeElection?.code_of_conduct_date || 'N/A'}
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Nominations Open</span>
                <span className="text-xs font-black text-slate-800 font-mono mt-0.5 block">
                  {activeElection?.nomination_start_date || 'N/A'}
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Nominations Close</span>
                <span className="text-xs font-black text-rose-700 font-mono mt-0.5 block">
                  {activeElection?.nomination_end_date || 'N/A'}
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Paper Scrutiny</span>
                <span className="text-xs font-black text-slate-800 font-mono mt-0.5 block">
                  {activeElection?.scrutiny_date || 'N/A'}
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Withdrawal End</span>
                <span className="text-xs font-black text-slate-800 font-mono mt-0.5 block">
                  {activeElection?.withdrawal_end_date || 'N/A'}
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-indigo-200 bg-indigo-50/50">
                <span className="text-[10px] font-bold text-indigo-700 uppercase block">Polling Window</span>
                <span className="text-xs font-black text-indigo-900 font-mono mt-0.5 block">
                  {activeElection?.polling_start_date || 'N/A'}
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-emerald-200 bg-emerald-50/50">
                <span className="text-[10px] font-bold text-emerald-700 uppercase block">Counting Day</span>
                <span className="text-xs font-black text-emerald-900 font-mono mt-0.5 block">
                  {activeElection?.counting_date || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Phased Polling Schedule Quick View */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ListOrdered className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-black text-slate-900">Polling Phase Distribution</h3>
              </div>
              <button
                onClick={() => setActiveTab('phases')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center space-x-1 cursor-pointer"
              >
                <span>View Full Phase Details</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {phases.map(ph => (
                <div key={ph.id} className="p-4 rounded-xl border border-slate-200 hover:border-indigo-400 bg-slate-50/50 transition-all space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 bg-indigo-100 text-indigo-800 rounded-lg text-xs font-black">
                      Phase {ph.phase_number}
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                      📅 {ph.poll_date}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 line-clamp-1">{ph.phase_name}</h4>
                  <p className="text-[11px] text-slate-500 line-clamp-2">{ph.description || 'Constituency coverage'}</p>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-[11px]">
                    <span className="text-slate-600 font-bold">{ph.total_constituencies} Constituencies</span>
                    <span className="text-emerald-700 font-bold">Counting: {ph.counting_date || 'N/A'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: ELECTIONS DIRECTORY */}
      {activeTab === 'directory' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-slate-900">Elections Directory</h2>
              <p className="text-xs text-slate-500">Authoritative register of National, State Assembly, and Urban/Local Body elections in PostgreSQL.</p>
            </div>

            {isSuperAdmin && (
              <button
                onClick={handleOpenCreateElectionModal}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Election</span>
              </button>
            )}
          </div>

          {/* Elections Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 uppercase font-black tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5">Election Name</th>
                  <th className="p-3.5">Type & Tier</th>
                  <th className="p-3.5">State / Scope</th>
                  <th className="p-3.5 text-center">Total Seats</th>
                  <th className="p-3.5 text-center">Phases</th>
                  <th className="p-3.5">Nomination Window</th>
                  <th className="p-3.5">Polling Date</th>
                  <th className="p-3.5">Counting</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {elections.map(el => (
                  <tr key={el.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">
                      <div>
                        <span>{el.title}</span>
                        <span className="block text-[10px] text-slate-400 font-mono mt-0.5">{el.id}</span>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded font-bold border border-indigo-200">
                        {el.election_type_name || el.election_type_id}
                      </span>
                    </td>
                    <td className="p-3.5 font-semibold text-slate-700">
                      {el.state_name || 'National (All States)'}
                    </td>
                    <td className="p-3.5 text-center font-mono font-bold text-slate-900">
                      {el.total_seats}
                    </td>
                    <td className="p-3.5 text-center font-mono font-bold text-indigo-600">
                      {el.total_phases || 0}
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-slate-600">
                      {el.nomination_start_date} to {el.nomination_end_date}
                    </td>
                    <td className="p-3.5 font-mono text-[11px] font-bold text-indigo-700">
                      {el.polling_start_date}
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-emerald-700 font-bold">
                      {el.counting_date}
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                        el.status === 'CONCLUDED' ? 'bg-slate-100 text-slate-600' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {el.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          onClick={() => {
                            setSelectedElectionId(el.id);
                            setActiveTab('phases');
                          }}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 text-indigo-700 rounded-lg font-bold text-[11px] transition-colors cursor-pointer"
                          title="Select & View Phased Schedule"
                        >
                          Select & View
                        </button>
                        {isSuperAdmin && (
                          <>
                            <button
                              onClick={() => handleOpenEditElectionModal(el)}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                              title="Edit Election Parameters"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteElection(el)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete Election"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 3: POLLING PHASE SCHEDULE */}
      {activeTab === 'phases' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 bg-indigo-100 text-indigo-800 rounded text-xs font-black">
                  {activeElection?.title}
                </span>
                <span className="text-xs text-slate-500 font-bold font-mono">
                  ({phases.length} Phases Total)
                </span>
              </div>
              <h2 className="text-lg font-black text-slate-900 mt-1">Polling Phase Schedule</h2>
              <p className="text-xs text-slate-500">Phased polling dates and assigned canonical constituencies resolved directly from Universal Electoral Data Hub.</p>
            </div>

            {isSuperAdmin && (
              <button
                onClick={handleOpenCreatePhaseModal}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Polling Phase Schedule</span>
              </button>
            )}
          </div>

          {/* Phase Details Cards */}
          <div className="space-y-4">
            {phases.map(ph => (
              <div key={ph.id} className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 hover:border-indigo-300 transition-all space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black text-sm">
                      P{ph.phase_number}
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">{ph.phase_name}</h3>
                      <p className="text-xs text-slate-500">{ph.description || 'Standard polling phase window'}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="px-3 py-1 bg-indigo-100 text-indigo-800 rounded-lg text-xs font-black font-mono">
                      🗳️ Poll Day: {ph.poll_date}
                    </span>
                    <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-black font-mono">
                      Counting: {ph.counting_date}
                    </span>
                    {isSuperAdmin && (
                      <div className="flex items-center space-x-1 pl-2 border-l border-slate-200">
                        <button
                          onClick={() => handleOpenEditPhaseModal(ph)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-white rounded-lg transition-colors cursor-pointer"
                          title="Edit Phase"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeletePhase(ph)}
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-white rounded-lg transition-colors cursor-pointer"
                          title="Delete Phase"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Statutory Date Milestones for Phase */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs font-mono">
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 block font-sans">Notification</span>
                    <span className="font-bold text-slate-700">{ph.notification_date || 'N/A'}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 block font-sans">Nomination Deadline</span>
                    <span className="font-bold text-rose-700">{ph.nomination_last_date || 'N/A'}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 block font-sans">Scrutiny Date</span>
                    <span className="font-bold text-slate-700">{ph.scrutiny_date || 'N/A'}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 block font-sans">Withdrawal Deadline</span>
                    <span className="font-bold text-slate-700">{ph.withdrawal_last_date || 'N/A'}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 block font-sans">Total Seats</span>
                    <span className="font-bold text-indigo-600">{ph.total_constituencies} Seats</span>
                  </div>
                </div>

                {/* Resolved Canonical Constituencies */}
                <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Authoritative Assigned Constituencies (Electoral Data Hub):
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ph.assigned_acs_resolved && ph.assigned_acs_resolved.length > 0 ? (
                      ph.assigned_acs_resolved.map(ac => (
                        <span 
                          key={ac.id} 
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                            ac.is_unmapped 
                              ? 'bg-rose-50 text-rose-800 border-rose-300 font-bold' 
                              : 'bg-slate-100 text-slate-800 border-slate-200'
                          }`}
                          title={ac.is_unmapped ? 'Constituency ID not mapped in Universal Electoral Data Hub' : `AC #${ac.ac_number || ac.id}`}
                        >
                          {ac.is_unmapped ? `⚠️ ${ac.name}` : `${ac.name} (${ac.ac_code || `AC-${ac.id}`})`}
                        </span>
                      ))
                    ) : null}

                    {ph.assigned_pcs_resolved && ph.assigned_pcs_resolved.length > 0 ? (
                      ph.assigned_pcs_resolved.map(pc => (
                        <span key={pc.id} className="px-2 py-0.5 bg-indigo-50 text-indigo-800 rounded text-[11px] font-bold border border-indigo-200">
                          {pc.name} ({pc.pc_code || `PC-${pc.id}`})
                        </span>
                      ))
                    ) : null}

                    {(!ph.assigned_acs_resolved || ph.assigned_acs_resolved.length === 0) &&
                     (!ph.assigned_pcs_resolved || ph.assigned_pcs_resolved.length === 0) && (
                      <span className="text-xs text-slate-400 italic">No specific PCs/ACs allocated yet. Covers district clusters.</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 4: PHASE TIMELINE & GANTT */}
      {activeTab === 'timeline' && (
        <div className="space-y-6">
          {/* Controls & Filter Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* View Mode Switcher: Timeline vs Gantt */}
            <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setTimelineMode('timeline')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                  timelineMode === 'timeline'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Timeline View</span>
              </button>

              <button
                onClick={() => setTimelineMode('gantt')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                  timelineMode === 'gantt'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GanttChartSquare className="w-3.5 h-3.5" />
                <span>Gantt Chart</span>
              </button>
            </div>

            {/* Category Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All ({events.length})
              </button>

              {ROADMAP_EVENT_CATEGORIES.map(cat => {
                const isSelected = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                      isSelected
                        ? `${cat.bg} text-white shadow-2xs`
                        : `${cat.lightBg} ${cat.text} hover:opacity-80 border ${cat.border}`
                    }`}
                  >
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search events, venues..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:bg-white focus:outline-hidden w-48"
              />
            </div>
          </div>

          {/* Timeline View */}
          {timelineMode === 'timeline' && (
            <div className="space-y-8">
              {Object.entries(phaseGroups).map(([phaseTitle, phaseEvents]) => {
                if (phaseEvents.length === 0 && (categoryFilter !== 'all' || priorityFilter !== 'all' || searchQuery)) {
                  return null;
                }

                return (
                  <div key={phaseTitle} className="space-y-4">
                    {/* Phase Banner */}
                    <div className="flex items-center space-x-3">
                      <div className="px-3.5 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-black tracking-wide shadow-sm flex items-center space-x-2">
                        <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
                        <span>{phaseTitle}</span>
                      </div>
                      <div className="h-px bg-slate-200 flex-1" />
                    </div>

                    {/* Events in Phase */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {phaseEvents.map(ev => {
                        const catMeta = getCategoryMeta(ev.category);
                        const isCompleted = ev.status === 'Completed';

                        return (
                          <div
                            key={ev.id}
                            draggable={isSuperAdmin}
                            onDragStart={(e) => {
                              if (!isSuperAdmin) return;
                              e.dataTransfer.setData('text/plain', JSON.stringify({ id: ev.id, title: ev.title }));
                            }}
                            className={`p-5 rounded-2xl border transition-all space-y-3 cursor-grab active:cursor-grabbing relative overflow-hidden bg-white shadow-xs hover:shadow-md ${
                              isCompleted ? 'border-slate-200 opacity-80' : `border-slate-200 hover:${catMeta.border}`
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${catMeta.lightBg} ${catMeta.text} border ${catMeta.border}`}>
                                {catMeta.label}
                              </span>

                              {isSuperAdmin && (
                                <div className="flex items-center space-x-1">
                                  <button
                                    onClick={() => handleToggleStatus(ev.id)}
                                    className={`p-1 rounded-md transition-colors cursor-pointer ${
                                      isCompleted ? 'text-emerald-600 bg-emerald-50' : 'text-slate-400 hover:text-slate-600'
                                    }`}
                                    title="Toggle Status"
                                  >
                                    {isCompleted ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                                  </button>
                                  <button
                                    onClick={() => handleOpenEditEventForm(ev)}
                                    className="p-1 text-slate-400 hover:text-indigo-600 rounded-md cursor-pointer"
                                    title="Edit"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteEvent(ev.id, ev.title)}
                                    className="p-1 text-slate-400 hover:text-rose-600 rounded-md cursor-pointer"
                                    title="Delete"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>

                            <h4 className={`text-sm font-black tracking-tight leading-snug ${isCompleted ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                              {ev.title}
                            </h4>

                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                              <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700 font-bold">
                                📅 {ev.date}
                              </span>
                              <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700">
                                ⏰ {ev.time}
                              </span>
                              {ev.pc_name && (
                                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-bold border border-blue-200">
                                  🏛️ {ev.pc_name}
                                </span>
                              )}
                            </div>

                            {ev.location && (
                              <p className="text-xs text-slate-500 flex items-center space-x-1">
                                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="truncate">{ev.location}</span>
                              </p>
                            )}

                            {ev.isEcMandatory && (
                              <span className="inline-flex items-center space-x-1 px-2 py-0.5 bg-rose-100 text-rose-800 rounded text-[10px] font-black border border-rose-200">
                                <ShieldCheck className="w-3 h-3 text-rose-600" />
                                <span>ECI Statutory Requirement</span>
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Gantt View */}
          {timelineMode === 'gantt' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-base font-black text-slate-900">Campaign Schedule Gantt Projection</h3>
              <p className="text-xs text-slate-500">Horizontal milestone sequence spanning preparation to polling and counting.</p>

              <div className="overflow-x-auto">
                <div className="min-w-[800px] space-y-3">
                  {events.map((ev, i) => {
                    const catMeta = getCategoryMeta(ev.category);
                    return (
                      <div key={ev.id} className="flex items-center space-x-4 text-xs">
                        <div className="w-64 truncate font-bold text-slate-800" title={ev.title}>
                          {ev.title}
                        </div>
                        <div className="w-24 text-[11px] font-mono text-slate-500 shrink-0">
                          {ev.date}
                        </div>
                        <div className="flex-1 bg-slate-100 h-6 rounded-lg relative overflow-hidden flex items-center px-3">
                          <div
                            className={`h-full absolute left-0 top-0 rounded-lg ${catMeta.bg} opacity-80`}
                            style={{ width: `${Math.min(100, Math.max(15, (i + 1) * 6))}%` }}
                          />
                          <span className="relative z-10 text-[10px] font-bold text-white uppercase tracking-wider">
                            {catMeta.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 5: ELECTION CALENDAR (MONTH VIEW WITH DRAG & DROP RESCHEDULING) */}
      {activeTab === 'calendar' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          {/* Calendar Header with Month Navigation */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <h2 className="text-lg font-black text-slate-900">
                {calendarDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </h2>
              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                Drag events between days to reschedule
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1))}
                className="p-2 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer text-slate-700"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCalendarDate(new Date(2026, 1, 1))} // Feb 2026
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
              >
                Feb 2026
              </button>
              <button
                onClick={() => setCalendarDate(new Date(2026, 2, 1))} // Mar 2026
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
              >
                Mar 2026
              </button>
              <button
                onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1))}
                className="p-2 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer text-slate-700"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            {/* Day of Week Headers */}
            <div className="grid grid-cols-7 bg-slate-100 text-slate-700 font-bold text-xs uppercase text-center py-2.5 border-b border-slate-200">
              <span>Sun</span>
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
            </div>

            {/* Days Cells */}
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 min-h-[500px]">
              {Array.from({ length: 35 }).map((_, index) => {
                const year = calendarDate.getFullYear();
                const month = calendarDate.getMonth();
                const firstDayIndex = new Date(year, month, 1).getDay();
                const dayNumber = index - firstDayIndex + 1;
                const daysInMonth = new Date(year, month + 1, 0).getDate();
                const isCurrentMonthDay = dayNumber > 0 && dayNumber <= daysInMonth;

                const dayString = isCurrentMonthDay
                  ? `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`
                  : null;

                const dayEvents = isCurrentMonthDay
                  ? events.filter(e => e.date === dayString)
                  : [];

                const dayPhases = isCurrentMonthDay
                  ? phases.filter(p => p.poll_date === dayString)
                  : [];

                return (
                  <div
                    key={index}
                    onDragOver={(e) => {
                      if (isCurrentMonthDay) e.preventDefault();
                    }}
                    onDrop={(e) => {
                      if (!isCurrentMonthDay || !dayString) return;
                      e.preventDefault();
                      try {
                        const data = JSON.parse(e.dataTransfer.getData('text/plain'));
                        if (data && data.id) {
                          handleDropEventOnDate(data.id, dayString);
                        }
                      } catch (err) {
                        console.error('Drop error:', err);
                      }
                    }}
                    className={`p-2 min-h-[100px] flex flex-col justify-between transition-colors ${
                      isCurrentMonthDay ? 'bg-white hover:bg-slate-50/50' : 'bg-slate-50/40 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold font-mono ${isCurrentMonthDay ? 'text-slate-800' : 'text-slate-300'}`}>
                        {isCurrentMonthDay ? dayNumber : ''}
                      </span>

                      {dayPhases.length > 0 && (
                        <span className="px-1.5 py-0.5 bg-rose-600 text-white rounded text-[9px] font-black tracking-wider uppercase">
                          🗳️ Poll Day
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 mt-1 flex-1">
                      {dayPhases.map(p => (
                        <div key={p.id} className="p-1 bg-rose-100 text-rose-900 rounded text-[10px] font-black border border-rose-300">
                          P{p.phase_number} Voting
                        </div>
                      ))}

                      {dayEvents.map(ev => {
                        const catMeta = getCategoryMeta(ev.category);
                        return (
                          <div
                            key={ev.id}
                            draggable={isSuperAdmin}
                            onDragStart={(e) => {
                              if (!isSuperAdmin) return;
                              e.dataTransfer.setData('text/plain', JSON.stringify({ id: ev.id, title: ev.title }));
                            }}
                            onClick={() => setSelectedEventDetails(ev)}
                            className={`p-1 rounded text-[10px] font-bold cursor-grab active:cursor-grabbing truncate border ${catMeta.lightBg} ${catMeta.text} ${catMeta.border}`}
                            title={`${ev.title} (${ev.time})`}
                          >
                            ● {ev.title}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 6: STATUTORY CALENDAR (ECI COMPLIANCE MATRIX) */}
      {activeTab === 'statutory' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-rose-600" />
              <h2 className="text-lg font-black text-slate-900">Election Commission of India (ECI) Statutory Calendar</h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Statutory deadlines governed by the Representation of the People Act, 1951, Model Code of Conduct (MCC), and Conduct of Elections Rules, 1961.
            </p>
          </div>

          <div className="space-y-4">
            {events.filter(e => e.isEcMandatory || e.category === 'filing_deadline').map(ev => {
              const countdown = calculateEventCountdown(ev.date, ev.time);
              const isPassed = countdown.isPast;

              return (
                <div
                  key={ev.id}
                  className={`p-5 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    isPassed ? 'bg-slate-50 border-slate-200' : 'bg-rose-50/40 border-rose-200 shadow-xs'
                  }`}
                >
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex items-center space-x-2">
                      <span className="px-2.5 py-0.5 bg-rose-600 text-white rounded text-[10px] font-black uppercase tracking-wider">
                        Statutory Compliance
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                        Section 126 RPA / Rule 24
                      </span>
                    </div>

                    <h3 className="text-sm font-black text-slate-900">{ev.title}</h3>
                    <p className="text-xs text-slate-600">{ev.description || 'Statutory legal mandate requiring compliance filing.'}</p>

                    {Array.isArray(ev.checklist) && ev.checklist.length > 0 && (
                      <div className="pt-2">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block">Required Checklist:</span>
                        <ul className="mt-1 list-disc list-inside text-xs text-slate-700 space-y-0.5">
                          {ev.checklist.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="text-right shrink-0 space-y-2">
                    <div className="text-xs font-mono font-black text-slate-900 bg-white px-3 py-1.5 rounded-xl border border-slate-200 inline-block">
                      📅 {ev.date} @ {ev.time}
                    </div>
                    <div className="block">
                      <span className={`px-3 py-1 rounded-full text-xs font-black ${
                        isPassed ? 'bg-slate-200 text-slate-700' : 'bg-rose-600 text-white animate-pulse'
                      }`}>
                        {countdown.text}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT ROADMAP EVENT */}
      {isSuperAdmin && showPlotForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white p-6 rounded-2xl border-2 border-indigo-500 shadow-2xl max-w-2xl w-full space-y-4 animate-fade-in my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <CalendarIcon className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-black text-slate-900">
                  {isEditingEvent ? 'Edit Roadmap Milestone' : 'Plot Key Milestone, Debate, or Filing Deadline'}
                </h3>
              </div>
              <button
                onClick={() => setShowPlotForm(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEventForm} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-700">Milestone Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Mandatory Nomination Paper Filing & Form 26 Affidavit"
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Category</label>
                  <select
                    value={form.category}
                    onChange={e => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    {ROADMAP_EVENT_CATEGORIES.map(c => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Phase Window</label>
                  <select
                    value={form.phase}
                    onChange={e => setForm({ ...form, phase: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    <option value="Phase 1: Legal & Nominations">Phase 1: Legal & Nominations</option>
                    <option value="Phase 2: Public Mobilization">Phase 2: Public Mobilization</option>
                    <option value="Phase 3: Debates & Outreach">Phase 3: Debates & Outreach</option>
                    <option value="Phase 4: Final Campaign Sprint">Phase 4: Final Campaign Sprint</option>
                    <option value="Phase 5: Polling & Counting">Phase 5: Polling & Counting</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Date *</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={e => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Time</label>
                  <input
                    type="time"
                    value={form.time}
                    onChange={e => setForm({ ...form, time: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Location / Venue</label>
                  <input
                    type="text"
                    placeholder="e.g., District Magistrate Collectorate Office"
                    value={form.location}
                    onChange={e => setForm({ ...form, location: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Key Speakers / Officials</label>
                  <input
                    type="text"
                    placeholder="e.g., Lead Candidate, Legal Counsel"
                    value={form.speakers}
                    onChange={e => setForm({ ...form, speakers: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Canonical Parliamentary Constituency (PC)</label>
                  <select
                    value={form.pc_id}
                    onChange={e => {
                      const newPcId = e.target.value;
                      // Clear ac_id if it does not belong to new PC
                      const belongs = acs.some(a => String(a.id) === String(form.ac_id) && String(a.pc_id) === String(newPcId));
                      setForm({
                        ...form,
                        pc_id: newPcId,
                        ac_id: belongs ? form.ac_id : ''
                      });
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    <option value="">Select PC (Optional)...</option>
                    {pcs.map(pc => (
                      <option key={pc.id} value={pc.id}>{pc.name} ({pc.pc_code})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Canonical Assembly Constituency (AC)</label>
                  <select
                    value={form.ac_id}
                    onChange={e => setForm({ ...form, ac_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    <option value="">Select Assembly Constituency...</option>
                    {acs
                      .filter(ac => !form.pc_id || String(ac.pc_id) === String(form.pc_id))
                      .map(ac => (
                        <option key={ac.id} value={ac.id}>{ac.name} ({ac.ac_code})</option>
                      ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Priority Level</label>
                  <select
                    value={form.priority}
                    onChange={e => setForm({ ...form, priority: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Action Checklist (One per line)</label>
                <textarea
                  rows={2}
                  placeholder="Form 26 sworn affidavit&#10;Verify voter list extract"
                  value={form.checklistText}
                  onChange={e => setForm({ ...form, checklistText: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                <label className="flex items-center space-x-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isEcMandatory}
                    onChange={e => setForm({ ...form, isEcMandatory: e.target.checked })}
                    className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500"
                  />
                  <span>Mandatory ECI / Statutory Compliance Deadline</span>
                </label>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowPlotForm(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isEditingEvent ? 'Update Milestone' : 'Commit to PostgreSQL'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD POLLING PHASE SCHEDULE */}
      {showAddPhaseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white p-6 rounded-2xl border-2 border-emerald-500 shadow-2xl max-w-2xl w-full space-y-4 animate-fade-in my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <ListOrdered className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-black text-slate-900">Add Polling Phase Schedule</h3>
              </div>
              <button
                onClick={() => setShowAddPhaseModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePhase} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Target Election *</label>
                  <select
                    value={phaseForm.election_id || selectedElectionId}
                    onChange={e => setPhaseForm({ ...phaseForm, election_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    {elections.map(el => (
                      <option key={el.id} value={el.id}>{el.title}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Phase Number *</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    required
                    value={phaseForm.phase_number}
                    onChange={e => setPhaseForm({ ...phaseForm, phase_number: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-700">Phase Name / Description *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Phase 1: Western UP (Rohilkhand & Upper Doab)"
                    value={phaseForm.phase_name}
                    onChange={e => setPhaseForm({ ...phaseForm, phase_name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Notification Date</label>
                  <input
                    type="date"
                    value={phaseForm.notification_date}
                    onChange={e => setPhaseForm({ ...phaseForm, notification_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Nomination Deadline</label>
                  <input
                    type="date"
                    value={phaseForm.nomination_last_date}
                    onChange={e => setPhaseForm({ ...phaseForm, nomination_last_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Poll Date (Voting) *</label>
                  <input
                    type="date"
                    required
                    value={phaseForm.poll_date}
                    onChange={e => setPhaseForm({ ...phaseForm, poll_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Counting Date</label>
                  <input
                    type="date"
                    value={phaseForm.counting_date}
                    onChange={e => setPhaseForm({ ...phaseForm, counting_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Total Constituencies</label>
                  <input
                    type="number"
                    min="1"
                    value={phaseForm.total_constituencies}
                    onChange={e => setPhaseForm({ ...phaseForm, total_constituencies: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Canonical State (Electoral Data Hub)</label>
                  <select
                    value={phaseForm.state_id}
                    onChange={e => setPhaseForm({ ...phaseForm, state_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    {Array.isArray(states) && states.length > 0 ? (
                      states.map(s => (
                        <option key={s.id} value={s.id}>{s.name} ({s.state_code})</option>
                      ))
                    ) : (
                      <option value="">No states loaded from database</option>
                    )}
                  </select>
                </div>

                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-700">Assign Canonical Parliamentary Constituencies (PCs)</label>
                  <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl">
                    {pcs
                      .filter(pc => !phaseForm.state_id || String(pc.state_id) === String(phaseForm.state_id))
                      .map(pc => {
                        const isAssigned = Array.isArray(phaseForm.assigned_pcs) && phaseForm.assigned_pcs.includes(pc.id);
                        return (
                          <button
                            key={pc.id}
                            type="button"
                            onClick={() => {
                              const cur = Array.isArray(phaseForm.assigned_pcs) ? [...phaseForm.assigned_pcs] : [];
                              const next = isAssigned ? cur.filter(x => x !== pc.id) : [...cur, pc.id];
                              setPhaseForm({ ...phaseForm, assigned_pcs: next });
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                              isAssigned
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {isAssigned ? '✓ ' : '+ '}{pc.name} ({pc.pc_code})
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddPhaseModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Commit Phase to Database</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SECTION 7: SCHEDULE AUDIT & CONSISTENCY */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                <h2 className="text-lg font-black text-slate-900">Comprehensive Electoral Schedule & Consistency Audit</h2>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Automated validation of database relationships, state boundaries, chronological date sequences, and 403-seat Uttar Pradesh legislative constraints.
              </p>
            </div>

            <button
              onClick={runScheduleAudit}
              disabled={auditLoading}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black flex items-center space-x-2 transition-all shadow-sm cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${auditLoading ? 'animate-spin' : ''}`} />
              <span>{auditLoading ? 'Running Audit...' : 'Re-Run Schedule Audit'}</span>
            </button>
          </div>

          {auditError && (
            <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
              ⚠️ {auditError}
            </div>
          )}

          {auditData?.summary && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-bold block">Total Checks Run</span>
                <span className="text-xl font-black text-slate-900 font-mono mt-1 block">{auditData.summary.totalChecks}</span>
              </div>
              <div className="p-4 bg-rose-50 rounded-xl border border-rose-200">
                <span className="text-[10px] text-rose-600 uppercase font-bold block">Errors Found</span>
                <span className="text-xl font-black text-rose-700 font-mono mt-1 block">{auditData.summary.errorCount}</span>
              </div>
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
                <span className="text-[10px] text-amber-600 uppercase font-bold block">Warnings</span>
                <span className="text-xl font-black text-amber-700 font-mono mt-1 block">{auditData.summary.warningCount}</span>
              </div>
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                <span className="text-[10px] text-emerald-600 uppercase font-bold block">Passed</span>
                <span className="text-xl font-black text-emerald-700 font-mono mt-1 block">{auditData.summary.passCount}</span>
              </div>
              <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-200">
                <span className="text-[10px] text-indigo-600 uppercase font-bold block">Elections / Phases</span>
                <span className="text-xl font-black text-indigo-700 font-mono mt-1 block">{auditData.summary.totalElections} / {auditData.summary.totalPhases}</span>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h3 className="text-xs font-black text-slate-700 uppercase tracking-wider">Audit Findings & Verification Log</h3>
            {Array.isArray(auditData?.findings) && auditData.findings.length > 0 ? (
              auditData.findings.map((f, idx) => (
                <div key={idx} className={`p-4 rounded-xl border text-xs space-y-2 ${
                  f.severity === 'ERROR' ? 'bg-rose-50/60 border-rose-200 text-rose-900' :
                  f.severity === 'WARNING' ? 'bg-amber-50/60 border-amber-200 text-amber-900' :
                  'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        f.severity === 'ERROR' ? 'bg-rose-600 text-white' :
                        f.severity === 'WARNING' ? 'bg-amber-600 text-white' :
                        'bg-emerald-600 text-white'
                      }`}>
                        {f.severity}
                      </span>
                      <span className="font-bold text-slate-900">Entity: {f.entity} (ID: {f.databaseId})</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-500">Field: {f.affectedField}</span>
                  </div>
                  <p className="text-slate-700 font-semibold">{f.problem}</p>
                  <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                    <span className="text-slate-600"><strong>Remediation:</strong> {f.remediation}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-slate-400 text-xs">
                Click "Re-Run Schedule Audit" above to execute database integrity checks.
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: ADD ELECTION */}
      {showAddElectionModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white p-6 rounded-2xl border-2 border-indigo-500 shadow-2xl max-w-2xl w-full space-y-4 animate-fade-in my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <Building className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-black text-slate-900">Create & Configure New Election Master</h3>
              </div>
              <button
                onClick={() => setShowAddElectionModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateElection} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-700">Election Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Uttar Pradesh Legislative Assembly General Election 2027"
                    value={electionForm.title}
                    onChange={e => setElectionForm({ ...electionForm, title: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Election Type *</label>
                  <select
                    value={electionForm.election_type_id}
                    onChange={e => setElectionForm({ ...electionForm, election_type_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    <option value="Vidhan Sabha (Assembly)">Vidhan Sabha (Assembly)</option>
                    <option value="Lok Sabha (Parliament)">Lok Sabha (Parliament)</option>
                    <option value="Municipal / Ward">Municipal / Ward</option>
                    <option value="Panchayat / Zilla Parishad">Panchayat / Zilla Parishad</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Year *</label>
                  <input
                    type="number"
                    required
                    value={electionForm.election_year}
                    onChange={e => setElectionForm({ ...electionForm, election_year: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Canonical State (Electoral Hub)</label>
                  <select
                    value={electionForm.state_id}
                    onChange={e => setElectionForm({ ...electionForm, state_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    {states.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.state_code})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Total Seats</label>
                  <input
                    type="number"
                    value={electionForm.total_seats}
                    onChange={e => setElectionForm({ ...electionForm, total_seats: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Status</label>
                  <select
                    value={electionForm.status}
                    onChange={e => setElectionForm({ ...electionForm, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    <option value="UNDER_PREPARATION">UNDER_PREPARATION</option>
                    <option value="PROPOSED">PROPOSED</option>
                    <option value="GAZETTED_ECI">GAZETTED_ECI</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="CONCLUDED">CONCLUDED</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Polling Start Date</label>
                  <input
                    type="date"
                    value={electionForm.polling_start_date}
                    onChange={e => setElectionForm({ ...electionForm, polling_start_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Counting Date</label>
                  <input
                    type="date"
                    value={electionForm.counting_date}
                    onChange={e => setElectionForm({ ...electionForm, counting_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Result Declaration Date</label>
                  <input
                    type="date"
                    value={electionForm.result_declaration_date}
                    onChange={e => setElectionForm({ ...electionForm, result_declaration_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-700">Description / Statutory Notes</label>
                  <textarea
                    rows={2}
                    placeholder="Statutory delimitation notes, gazette notification details..."
                    value={electionForm.description}
                    onChange={e => setElectionForm({ ...electionForm, description: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddElectionModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Create Election in Database</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT ELECTION */}
      {showEditElectionModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white p-6 rounded-2xl border-2 border-indigo-500 shadow-2xl max-w-2xl w-full space-y-4 animate-fade-in my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <Building className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-black text-slate-900">Edit Election ({editingElection?.id})</h3>
              </div>
              <button
                onClick={() => setShowEditElectionModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateElection} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-700">Election Title *</label>
                  <input
                    type="text"
                    required
                    value={electionForm.title}
                    onChange={e => setElectionForm({ ...electionForm, title: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Election Type *</label>
                  <select
                    value={electionForm.election_type_id}
                    onChange={e => setElectionForm({ ...electionForm, election_type_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    <option value="Vidhan Sabha (Assembly)">Vidhan Sabha (Assembly)</option>
                    <option value="Lok Sabha (Parliament)">Lok Sabha (Parliament)</option>
                    <option value="Municipal / Ward">Municipal / Ward</option>
                    <option value="Panchayat / Zilla Parishad">Panchayat / Zilla Parishad</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Year *</label>
                  <input
                    type="number"
                    required
                    value={electionForm.election_year}
                    onChange={e => setElectionForm({ ...electionForm, election_year: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Total Seats</label>
                  <input
                    type="number"
                    value={electionForm.total_seats}
                    onChange={e => setElectionForm({ ...electionForm, total_seats: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Status</label>
                  <select
                    value={electionForm.status}
                    onChange={e => setElectionForm({ ...electionForm, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    <option value="UNDER_PREPARATION">UNDER_PREPARATION</option>
                    <option value="PROPOSED">PROPOSED</option>
                    <option value="GAZETTED_ECI">GAZETTED_ECI</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="CONCLUDED">CONCLUDED</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Polling Start Date</label>
                  <input
                    type="date"
                    value={electionForm.polling_start_date}
                    onChange={e => setElectionForm({ ...electionForm, polling_start_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Counting Date</label>
                  <input
                    type="date"
                    value={electionForm.counting_date}
                    onChange={e => setElectionForm({ ...electionForm, counting_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowEditElectionModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Update Election in PostgreSQL</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT POLLING PHASE */}
      {showEditPhaseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white p-6 rounded-2xl border-2 border-emerald-500 shadow-2xl max-w-2xl w-full space-y-4 animate-fade-in my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <ListOrdered className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-black text-slate-900">Edit Polling Phase (P{phaseForm.phase_number})</h3>
              </div>
              <button
                onClick={() => setShowEditPhaseModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdatePhase} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Phase Number *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={phaseForm.phase_number}
                    onChange={e => setPhaseForm({ ...phaseForm, phase_number: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Status</label>
                  <select
                    value={phaseForm.status}
                    onChange={e => setPhaseForm({ ...phaseForm, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-700">Phase Name / Description *</label>
                  <input
                    type="text"
                    required
                    value={phaseForm.phase_name}
                    onChange={e => setPhaseForm({ ...phaseForm, phase_name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Poll Date (Voting) *</label>
                  <input
                    type="date"
                    required
                    value={phaseForm.poll_date}
                    onChange={e => setPhaseForm({ ...phaseForm, poll_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Counting Date</label>
                  <input
                    type="date"
                    value={phaseForm.counting_date}
                    onChange={e => setPhaseForm({ ...phaseForm, counting_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Total Constituencies</label>
                  <input
                    type="number"
                    min="1"
                    value={phaseForm.total_constituencies}
                    onChange={e => setPhaseForm({ ...phaseForm, total_constituencies: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-hidden font-mono"
                  />
                </div>

                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-700">Assign Canonical Parliamentary Constituencies (PCs)</label>
                  <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl">
                    {pcs
                      .filter(pc => !phaseForm.state_id || String(pc.state_id) === String(phaseForm.state_id))
                      .map(pc => {
                        const isAssigned = Array.isArray(phaseForm.assigned_pcs) && phaseForm.assigned_pcs.includes(pc.id);
                        return (
                          <button
                            key={pc.id}
                            type="button"
                            onClick={() => {
                              const cur = Array.isArray(phaseForm.assigned_pcs) ? [...phaseForm.assigned_pcs] : [];
                              const next = isAssigned ? cur.filter(x => x !== pc.id) : [...cur, pc.id];
                              setPhaseForm({ ...phaseForm, assigned_pcs: next });
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                              isAssigned
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {isAssigned ? '✓ ' : '+ '}{pc.name} ({pc.pc_code})
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowEditPhaseModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Update Phase in Database</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
export default CampaignRoadmapTimeline;
