import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar,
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
  Square
} from 'lucide-react';
import {
  getStoredRoadmapEvents,
  saveRoadmapEvent,
  deleteRoadmapEvent,
  toggleRoadmapEventStatus,
  resetRoadmapToDefaults,
  calculateEventCountdown,
  exportRoadmapToCsv,
  ROADMAP_EVENT_CATEGORIES
} from '../../services/roadmapService';
import { useAuth } from '../../context/AuthContext.jsx';

export function CampaignRoadmapTimeline({ compact = false }) {
  const { role, currentUser, authorizedConstituency, isCandidateRestricted } = useAuth();
  const isCandidate = role === 'candidate' || isCandidateRestricted;
  const candidateScopeConstituency = authorizedConstituency || currentUser?.constituencyName || 'Varanasi';

  const [events, setEvents] = useState([]);
  const [activeTab, setActiveTab] = useState('timeline'); // 'timeline' | 'gantt' | 'phases'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showPlotForm, setShowPlotForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedEventDetails, setSelectedEventDetails] = useState(null);
  const [successToast, setSuccessToast] = useState('');

  // Form State for Plotting New Event / Deadline
  const [form, setForm] = useState({
    id: '',
    title: '',
    category: 'filing_deadline',
    date: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
    time: '11:00',
    location: '',
    speakers: '',
    priority: 'Critical',
    status: 'Upcoming',
    phase: 'Phase 1: Legal & Nominations',
    description: '',
    checklistText: '',
    isEcMandatory: false
  });

  // Load events
  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = () => {
    const data = getStoredRoadmapEvents();
    setEvents(data);
  };

  const showNotification = (msg) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(''), 4000);
  };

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

    // Find next filing deadline
    const upcomingDeadlines = events
      .filter(e => e.category === 'filing_deadline' && e.status !== 'Completed')
      .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));
    const nextDeadline = upcomingDeadlines[0] || null;

    // Find next debate
    const upcomingDebates = events
      .filter(e => e.category === 'debate_date' && e.status !== 'Completed')
      .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));
    const nextDebate = upcomingDebates[0] || null;

    return {
      total,
      completed,
      pctCompleted: total > 0 ? Math.round((completed / total) * 100) : 0,
      deadlines,
      debates,
      rallies,
      critical,
      nextDeadline,
      nextDebate
    };
  }, [events]);

  // Group events by phases
  const phaseGroups = useMemo(() => {
    const phases = [
      'Phase 1: Legal & Nominations',
      'Phase 2: Public Mobilization',
      'Phase 3: Debates & Outreach',
      'Phase 4: Final Campaign Sprint',
      'Phase 5: Polling & Counting'
    ];

    const grouped = {};
    phases.forEach(p => {
      grouped[p] = filteredEvents.filter(e => (e.phase || 'Phase 1: Legal & Nominations') === p);
    });

    return grouped;
  }, [filteredEvents]);

  // Handlers
  const handleOpenCreateForm = () => {
    setIsEditing(false);
    setForm({
      id: '',
      title: '',
      category: 'filing_deadline',
      date: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
      time: '11:00',
      location: 'Collectorate / Election Office',
      speakers: 'Candidate & Legal Team',
      priority: 'Critical',
      status: 'Upcoming',
      phase: 'Phase 1: Legal & Nominations',
      description: '',
      checklistText: 'Verify official papers\nObtain stamp acknowledgement\nBrief campaign media desk',
      isEcMandatory: true
    });
    setShowPlotForm(true);
  };

  const handleOpenEditForm = (ev) => {
    setIsEditing(true);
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
      isEcMandatory: !!ev.isEcMandatory
    });
    setShowPlotForm(true);
  };

  const handleSaveForm = (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      alert('Please enter an event or deadline title.');
      return;
    }

    const checklist = form.checklistText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);

    const eventPayload = {
      ...form,
      checklist
    };

    const res = saveRoadmapEvent(eventPayload);
    if (res.success) {
      setEvents(res.allEvents);
      setShowPlotForm(false);
      showNotification(isEditing ? 'Roadmap event successfully updated.' : 'New key milestone / deadline plotted on visual timeline!');
    }
  };

  const handleDelete = (id, title) => {
    if (window.confirm(`Are you sure you want to remove "${title}" from the roadmap?`)) {
      const updated = deleteRoadmapEvent(id);
      setEvents(updated);
      showNotification('Roadmap event removed.');
      if (selectedEventDetails?.id === id) setSelectedEventDetails(null);
    }
  };

  const handleToggleStatus = (id) => {
    const updated = toggleRoadmapEventStatus(id);
    setEvents(updated);
  };

  const handleResetDefaults = () => {
    if (window.confirm('Reset all roadmap events to standard comprehensive election campaign milestones?')) {
      const defs = resetRoadmapToDefaults();
      setEvents(defs);
      showNotification('Roadmap reset to default timeline template.');
    }
  };

  // Quick preset adder
  const handleQuickAddPreset = (presetType) => {
    const now = Date.now();
    let newPreset = null;

    if (presetType === 'nomination') {
      newPreset = {
        title: 'ECI Nomination Filing Day & Paper Submission',
        category: 'filing_deadline',
        date: new Date(now + 86400000 * 7).toISOString().slice(0, 10),
        time: '11:00',
        location: 'District Magistrate Collectorate Office',
        speakers: 'Candidate & Chief Legal Counsel',
        priority: 'Critical',
        status: 'Upcoming',
        phase: 'Phase 1: Legal & Nominations',
        description: 'Mandatory filing of nomination papers, Form 26 Sworn Affidavit, and security deposit receipt.',
        checklist: ['Form 26 notarized affidavit', 'Certified electoral roll copy', 'Security deposit challan'],
        isEcMandatory: true
      };
    } else if (presetType === 'debate') {
      newPreset = {
        title: 'All-Party Prime Time Televised Candidates Debate',
        category: 'debate_date',
        date: new Date(now + 86400000 * 12).toISOString().slice(0, 10),
        time: '20:00',
        location: 'Doordarshan UP State Studio',
        speakers: 'Lead Candidate vs. 3 Contenders',
        priority: 'Critical',
        status: 'Upcoming',
        phase: 'Phase 4: Final Campaign Sprint',
        description: 'Live broadcast prime-time debate on state economy, local employment, youth policies, and public safety.',
        checklist: ['Review speechwriter rebuttals', 'Fact check opposition track record', 'War room real-time clip cut setup'],
        isEcMandatory: false
      };
    } else if (presetType === 'rally') {
      newPreset = {
        title: 'Mega Victory Public Rally & Vehicle Roadshow',
        category: 'key_event',
        date: new Date(now + 86400000 * 14).toISOString().slice(0, 10),
        time: '16:00',
        location: 'City Central Grounds & Main Corridor',
        speakers: 'National Party Leader, Candidate & Coalition Allies',
        priority: 'Critical',
        status: 'Upcoming',
        phase: 'Phase 4: Final Campaign Sprint',
        description: 'Mass mobilization rally with over 20,000 attendees and live broadcast coverage.',
        checklist: ['Police permission & sound license', 'Deploy 100 volunteer marshals', 'Social live streaming'],
        isEcMandatory: false
      };
    } else if (presetType === 'silence') {
      newPreset = {
        title: 'ECI Mandatory 48-Hour Campaign Silence Period Begins',
        category: 'filing_deadline',
        date: new Date(now + 86400000 * 18).toISOString().slice(0, 10),
        time: '17:00',
        location: 'Constituency Wide',
        speakers: 'ECI Observers & Flying Squads',
        priority: 'Critical',
        status: 'Upcoming',
        phase: 'Phase 5: Polling & Counting',
        description: 'Under RPA Section 126, all public speeches, loudspeakers, rallies, and media advertisements cease 48 hours prior to poll close.',
        checklist: ['Stop all loudspeaker vans', 'Transition team to GOTV & booth slips distribution'],
        isEcMandatory: true
      };
    }

    if (newPreset) {
      const res = saveRoadmapEvent(newPreset);
      if (res.success) {
        setEvents(res.allEvents);
        showNotification(`Added "${newPreset.title}" to timeline!`);
      }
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

      {/* Main Header & Telemetry Dashboard */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/20 via-transparent to-transparent pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center space-x-2 px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-full text-xs font-bold uppercase tracking-wider border border-indigo-500/30">
                <Calendar className="w-3.5 h-3.5" />
                <span>Interactive Campaign Roadmap & Visual Timeline</span>
              </div>
              {isCandidate && (
                <span className="inline-flex items-center space-x-1 px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-full text-xs font-bold border border-emerald-500/30">
                  <span>🔒 Scoped: {candidateScopeConstituency}</span>
                </span>
              )}
            </div>
            <h1 className="text-2xl lg:text-3xl font-black text-white tracking-tight">
              Electoral Roadmap & Event Tracker
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl">
              Plot and manage critical election milestones, statutory ECI filing deadlines, prime-time candidate debate dates, and mega rally mobilizations on a visual chronological timeline.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleOpenCreateForm}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center space-x-2 transition-all cursor-pointer hover:shadow-indigo-500/25"
            >
              <Plus className="w-4 h-4" />
              <span>Plot Event / Deadline</span>
            </button>

            <button
              onClick={() => exportRoadmapToCsv(events)}
              className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => window.print()}
              className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Timeline</span>
            </button>
          </div>
        </div>

        {/* Live Countdown Widgets */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-6 pt-6 border-t border-slate-800">
          {/* Next Filing Deadline */}
          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-rose-500/30 backdrop-blur-xs flex items-start space-x-3">
            <div className="w-9 h-9 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-bold text-rose-300 uppercase tracking-wider block">Next Filing Deadline</span>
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

          {/* Next Candidate Debate */}
          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-indigo-500/30 backdrop-blur-xs flex items-start space-x-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
              <Radio className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider block">Next Candidate Debate</span>
              {metrics.nextDebate ? (
                <>
                  <p className="text-xs font-bold text-white truncate mt-0.5" title={metrics.nextDebate.title}>
                    {metrics.nextDebate.title}
                  </p>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className="text-[10px] font-mono text-indigo-200 bg-indigo-900/60 px-1.5 py-0.5 rounded font-bold">
                      📅 {metrics.nextDebate.date}
                    </span>
                    <span className="text-[10px] font-bold text-indigo-300">
                      {calculateEventCountdown(metrics.nextDebate.date, metrics.nextDebate.time).text}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-400 mt-1">No pending debates</p>
              )}
            </div>
          </div>

          {/* Progress Tracker */}
          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 backdrop-blur-xs flex items-start space-x-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">Milestone Progress</span>
                <span className="text-xs font-mono font-black text-emerald-400">{metrics.pctCompleted}%</span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                <strong className="text-white">{metrics.completed}</strong> of {metrics.total} events completed
              </p>
              <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden mt-1.5">
                <div className="bg-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: `${metrics.pctCompleted}%` }} />
              </div>
            </div>
          </div>

          {/* Critical Priority Count */}
          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-amber-500/30 backdrop-blur-xs flex items-start space-x-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
              <Flame className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider block">Critical Priorities</span>
              <p className="text-lg font-black text-amber-400 font-mono mt-0.5">
                {metrics.critical} <span className="text-xs font-normal text-slate-300">urgent items</span>
              </p>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {metrics.deadlines} filing deadlines | {metrics.debates} debates | {metrics.rallies} rallies
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Event Presets Bar */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-indigo-600" />
          <span className="text-xs font-bold text-slate-700">Quick-Plot Standard Milestones:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleQuickAddPreset('nomination')}
            className="px-2.5 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold rounded-lg shadow-2xs flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-rose-600" />
            <span>+ ECI Nomination Deadline</span>
          </button>

          <button
            onClick={() => handleQuickAddPreset('debate')}
            className="px-2.5 py-1.5 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold rounded-lg shadow-2xs flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <Radio className="w-3.5 h-3.5 text-indigo-600" />
            <span>+ TV Candidate Debate</span>
          </button>

          <button
            onClick={() => handleQuickAddPreset('rally')}
            className="px-2.5 py-1.5 bg-white hover:bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold rounded-lg shadow-2xs flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5 text-amber-600" />
            <span>+ Mega Public Rally</span>
          </button>

          <button
            onClick={() => handleQuickAddPreset('silence')}
            className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold rounded-lg shadow-2xs flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5 text-slate-600" />
            <span>+ 48h Silence Period</span>
          </button>

          <button
            onClick={handleResetDefaults}
            className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg flex items-center space-x-1 transition-all cursor-pointer ml-auto"
            title="Reset to default template"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {/* Interactive Event Plotter Form (Collapsible or Modal) */}
      {showPlotForm && (
        <div className="bg-white p-6 rounded-2xl border-2 border-indigo-500 shadow-xl space-y-4 animate-fade-in">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                <Calendar className="w-4 h-4" />
              </div>
              <h2 className="text-base font-black text-slate-900">
                {isEditing ? 'Edit Roadmap Event / Milestone' : 'Plot New Event, Debate Date, or Filing Deadline'}
              </h2>
            </div>
            <button
              onClick={() => setShowPlotForm(false)}
              className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSaveForm} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Title */}
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Event / Deadline Title <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Mandatory Nomination Paper Filing & Form 26 Affidavit"
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              {/* Category */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Category / Type</label>
                <select
                  value={form.category}
                  onChange={e => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                >
                  {ROADMAP_EVENT_CATEGORIES.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Date</label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={e => setForm({ ...form, date: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              {/* Time */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Time</label>
                <input
                  type="time"
                  value={form.time}
                  onChange={e => setForm({ ...form, time: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              {/* Priority */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Priority Level</label>
                <select
                  value={form.priority}
                  onChange={e => setForm({ ...form, priority: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                >
                  <option value="Critical">🔴 Critical (Must-Attend / Strict Legal)</option>
                  <option value="High">🟠 High Priority</option>
                  <option value="Medium">🟡 Medium Priority</option>
                  <option value="Normal">🟢 Normal</option>
                </select>
              </div>

              {/* Phase */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Campaign Phase</label>
                <select
                  value={form.phase}
                  onChange={e => setForm({ ...form, phase: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                >
                  <option value="Phase 1: Legal & Nominations">Phase 1: Legal & Nominations</option>
                  <option value="Phase 2: Public Mobilization">Phase 2: Public Mobilization</option>
                  <option value="Phase 3: Debates & Outreach">Phase 3: Debates & Outreach</option>
                  <option value="Phase 4: Final Campaign Sprint">Phase 4: Final Campaign Sprint</option>
                  <option value="Phase 5: Polling & Counting">Phase 5: Polling & Counting</option>
                </select>
              </div>

              {/* Location */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Location / Venue</label>
                <input
                  type="text"
                  placeholder="e.g. Collectorate Chamber, Assi Ghat, or Doordarshan Studio"
                  value={form.location}
                  onChange={e => setForm({ ...form, location: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              {/* Speakers / Participants */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Key Speakers / Participants</label>
                <input
                  type="text"
                  placeholder="e.g. Lead Candidate, Legal Counsel, Party State President"
                  value={form.speakers}
                  onChange={e => setForm({ ...form, speakers: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Description & Strategic Objectives</label>
              <textarea
                rows={2}
                placeholder="Key goals, rules, statutory compliance points, or media talking points..."
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden"
              />
            </div>

            {/* Checklist Items */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                Action Checklist (One item per line)
              </label>
              <textarea
                rows={2}
                placeholder="Collect Form 26 Sworn Affidavit&#10;Verify 10 electors signatures&#10;Pay ECI security deposit"
                value={form.checklistText}
                onChange={e => setForm({ ...form, checklistText: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-hidden font-mono"
              />
            </div>

            {/* Checkbox and Submit Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200">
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
                  <span>{isEditing ? 'Update Event' : 'Plot Event on Roadmap'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Filter and View Selector Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Milestones ({events.length})
          </button>

          {ROADMAP_EVENT_CATEGORIES.map(cat => {
            const count = events.filter(e => e.category === cat.id).length;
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
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${isSelected ? 'bg-white/30 text-white' : 'bg-white text-slate-800'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Secondary Filters & Search */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search input */}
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

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 focus:bg-white focus:outline-hidden"
          >
            <option value="all">All Priorities</option>
            <option value="Critical">🔴 Critical Only</option>
            <option value="High">🟠 High Priority</option>
            <option value="Medium">🟡 Medium Priority</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 focus:bg-white focus:outline-hidden"
          >
            <option value="all">All Statuses</option>
            <option value="Upcoming">⏳ Upcoming</option>
            <option value="Completed">✅ Completed</option>
          </select>
        </div>
      </div>

      {/* Main Visual Chronological Timeline */}
      <div className="space-y-8">
        {Object.entries(phaseGroups).map(([phaseTitle, phaseEvents], pIdx) => {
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
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                  {phaseEvents.length} {phaseEvents.length === 1 ? 'Milestone' : 'Milestones'}
                </span>
              </div>

              {/* Connected Timeline Track */}
              {phaseEvents.length === 0 ? (
                <div className="bg-slate-50 p-6 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-600">
                  No matching events plotted for this campaign phase.
                </div>
              ) : (
                <div className="relative pl-6 lg:pl-8 space-y-4 before:absolute before:left-2.5 lg:before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {phaseEvents.map((ev, eIdx) => {
                    const catMeta = getCategoryMeta(ev.category);
                    const countdown = calculateEventCountdown(ev.date, ev.time);
                    const isCompleted = ev.status === 'Completed';

                    return (
                      <div
                        key={ev.id}
                        className={`relative bg-white rounded-2xl border transition-all duration-200 shadow-xs hover:shadow-md ${
                          isCompleted
                            ? 'border-slate-200 bg-slate-50/50 opacity-85'
                            : ev.priority === 'Critical'
                            ? 'border-l-4 border-l-rose-500 border-slate-200'
                            : 'border-slate-200'
                        }`}
                      >
                        {/* Timeline Node Icon */}
                        <div
                          onClick={() => handleToggleStatus(ev.id)}
                          className={`absolute -left-6 lg:-left-8 top-5 -translate-x-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform hover:scale-110 ${
                            isCompleted
                              ? 'bg-emerald-500 border-white text-white shadow-xs'
                              : ev.category === 'filing_deadline'
                              ? 'bg-rose-600 border-white text-white shadow-xs'
                              : ev.category === 'debate_date'
                              ? 'bg-indigo-600 border-white text-white shadow-xs'
                              : 'bg-amber-500 border-white text-white shadow-xs'
                          }`}
                          title="Click to toggle completed status"
                        >
                          {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="w-2 h-2 rounded-full bg-white" />}
                        </div>

                        {/* Card Content */}
                        <div className="p-5 space-y-3">
                          {/* Top Tag Row */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {/* Category Badge */}
                              <span className={`px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider ${catMeta.lightBg} ${catMeta.text} border ${catMeta.border}`}>
                                {catMeta.label}
                              </span>

                              {/* Priority Badge */}
                              {ev.priority === 'Critical' && (
                                <span className="px-2 py-0.5 bg-rose-100 text-rose-800 border border-rose-200 rounded text-[10px] font-black uppercase tracking-wider flex items-center space-x-1">
                                  <Flame className="w-3 h-3 text-rose-600" />
                                  <span>Critical Deadline</span>
                                </span>
                              )}

                              {ev.isEcMandatory && (
                                <span className="px-2 py-0.5 bg-slate-900 text-white rounded text-[10px] font-bold tracking-wider">
                                  ⚖️ ECI Statutory
                                </span>
                              )}
                            </div>

                            {/* Date, Time & Countdown */}
                            <div className="flex items-center space-x-2">
                              <div className="flex items-center space-x-1 text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded-lg">
                                <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                                <span>{ev.date}</span>
                                {ev.time && <span className="text-slate-600">@ {ev.time}</span>}
                              </div>

                              <span
                                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${
                                  isCompleted
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : countdown.isPast
                                    ? 'bg-slate-200 text-slate-700'
                                    : 'bg-indigo-100 text-indigo-800 font-mono'
                                }`}
                              >
                                {isCompleted ? '✓ Completed' : countdown.text}
                              </span>
                            </div>
                          </div>

                          {/* Title & Description */}
                          <div className="space-y-1">
                            <h3 className={`text-base font-black text-slate-900 tracking-tight ${isCompleted ? 'line-through text-slate-500' : ''}`}>
                              {ev.title}
                            </h3>
                            {ev.description && (
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {ev.description}
                              </p>
                            )}
                          </div>

                          {/* Location & Speakers Info */}
                          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
                            {ev.location && (
                              <div className="flex items-center space-x-1.5 font-medium">
                                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                <span>{ev.location}</span>
                              </div>
                            )}
                            {ev.speakers && (
                              <div className="flex items-center space-x-1.5 font-medium">
                                <Users className="w-3.5 h-3.5 text-slate-400" />
                                <span>{ev.speakers}</span>
                              </div>
                            )}
                          </div>

                          {/* Action Checklist */}
                          {ev.checklist && ev.checklist.length > 0 && (
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5 mt-2">
                              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                                Operational Checklist & Deliverables:
                              </span>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                                {ev.checklist.map((item, cIdx) => (
                                  <div key={cIdx} className="flex items-start space-x-2 text-xs text-slate-700">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                    <span>{item}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Action Buttons Footer */}
                          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                            <button
                              onClick={() => handleToggleStatus(ev.id)}
                              className={`px-3 py-1 rounded-lg font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
                                isCompleted
                                  ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                  : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-2xs'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{isCompleted ? 'Mark Incomplete' : 'Mark as Completed'}</span>
                            </button>

                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => handleOpenEditForm(ev)}
                                className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all cursor-pointer"
                                title="Edit Event"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(ev.id, ev.title)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                                title="Delete Event"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default CampaignRoadmapTimeline;
