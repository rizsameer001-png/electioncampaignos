import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Vote,
  FileText,
  Search,
  Users,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Award,
  Megaphone,
  X,
  Layers,
  Sparkles,
  Building,
  Flag,
  ArrowRight,
  Filter,
  Eye,
  CalendarDays,
  ListOrdered
} from 'lucide-react';
import electoralHubService from '../../services/electoralHubService.js';
import { getStoredRoadmapEvents } from '../../services/roadmapService.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function PublicElectionCalendar({ onNavigateHome }) {
  const { platformBranding } = useAuth();
  const isCalendarPublished = platformBranding?.showElectionCalendar !== false;

  // Data States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [elections, setElections] = useState([]);
  const [selectedElectionId, setSelectedElectionId] = useState('');
  const [phases, setPhases] = useState([]);
  const [events, setEvents] = useState([]);
  const [pcs, setPcs] = useState([]);
  const [acs, setAcs] = useState([]);

  // UI View States
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' | 'timeline' | 'phases'
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedPhaseDetails, setSelectedPhaseDetails] = useState(null);
  const [selectedEventDetails, setSelectedEventDetails] = useState(null);
  const [filterCategory, setFilterCategory] = useState('all');

  // Load All Authoritative Election Data from PostgreSQL
  useEffect(() => {
    let mounted = true;

    async function loadAuthoritativeData() {
      setLoading(true);
      setError(null);
      try {
        // 1. Fetch Elections
        const elRes = await electoralHubService.getElections();
        const loadedElections = Array.isArray(elRes) ? elRes : (elRes?.data || []);
        
        if (!mounted) return;
        setElections(loadedElections);

        // Determine active or default election
        const activeEl = loadedElections.find(e => e.status === 'ACTIVE') ||
          loadedElections.find(e => e.id === 'ELEC-2026-UP-AE') ||
          loadedElections[0];

        const targetId = activeEl ? activeEl.id : '';
        setSelectedElectionId(targetId);

        // Fetch Canonical PCs and ACs for detailed phase resolution
        const [pcsRes, acsRes] = await Promise.all([
          electoralHubService.getPcs(),
          electoralHubService.getAcs({ limit: 500 })
        ]);

        if (!mounted) return;
        setPcs(Array.isArray(pcsRes) ? pcsRes : (pcsRes?.data || []));
        setAcs(Array.isArray(acsRes) ? acsRes : (acsRes?.data || []));

        if (targetId) {
          await loadElectionSpecificData(targetId);
        }
      } catch (err) {
        console.error('Error loading public election calendar:', err);
        if (mounted) setError('Election calendar could not be loaded. Please try again later.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadAuthoritativeData();

    return () => {
      mounted = false;
    };
  }, []);

  // Load election-scoped phases & roadmap events when selected election changes
  const loadElectionSpecificData = async (electionId) => {
    try {
      const [phRes, evRes] = await Promise.all([
        electoralHubService.getPollingPhases({ electionId }),
        getStoredRoadmapEvents({ electionId })
      ]);

      const loadedPhases = Array.isArray(phRes) ? phRes : (phRes?.data || []);
      const loadedEvents = Array.isArray(evRes) ? evRes : (evRes?.data || []);

      setPhases(loadedPhases);
      setEvents(loadedEvents);

      // Auto-jump calendar date to election's first polling date or first event date
      const firstDateStr = loadedPhases[0]?.poll_date || loadedEvents[0]?.date || loadedEvents[0]?.event_date;
      if (firstDateStr && !isNaN(new Date(firstDateStr).getTime())) {
        setCalendarDate(new Date(firstDateStr));
      }
    } catch (err) {
      console.error('Failed to load election specific phases/events:', err);
    }
  };

  const handleSelectElection = async (eId) => {
    setSelectedElectionId(eId);
    setSelectedDate(null);
    setSelectedPhaseDetails(null);
    setSelectedEventDetails(null);
    await loadElectionSpecificData(eId);
  };

  // Selected Election Object
  const currentElection = useMemo(() => {
    return elections.find(e => e.id === selectedElectionId) || elections[0] || null;
  }, [elections, selectedElectionId]);

  // Combined and sorted chronological list of all milestones and polling phases
  const combinedChronologicalItems = useMemo(() => {
    const items = [];

    // Add milestones & statutory events
    events.forEach(ev => {
      const d = ev.date || ev.event_date;
      if (d) {
        items.push({
          id: ev.id,
          type: 'event',
          category: ev.category || 'filing_deadline',
          title: ev.title,
          date: d,
          time: ev.time || ev.event_time || '10:00 AM',
          location: ev.location,
          speakers: ev.speakers,
          priority: ev.priority || 'High',
          status: ev.status || 'Upcoming',
          phase: ev.phase,
          description: ev.description,
          checklist: ev.checklist,
          isEcMandatory: !!ev.is_ec_mandatory || !!ev.isEcMandatory,
          state_id: ev.state_id,
          pc_id: ev.pc_id,
          ac_id: ev.ac_id
        });
      }
    });

    // Add polling phases
    phases.forEach(ph => {
      if (ph.poll_date) {
        items.push({
          id: ph.id,
          type: 'phase',
          category: 'polling',
          title: `Polling — Phase ${ph.phase_number}: ${ph.phase_name}`,
          date: ph.poll_date,
          time: '07:00 AM - 06:00 PM',
          location: ph.state_name || 'Designated Polling Booths',
          priority: 'Critical',
          status: ph.status || 'Scheduled',
          phase: `Phase ${ph.phase_number}`,
          description: ph.description || `Official voting day for Phase ${ph.phase_number} constituencies.`,
          isEcMandatory: true,
          phaseData: ph
        });
      }

      if (ph.counting_date) {
        items.push({
          id: `${ph.id}-counting`,
          type: 'counting',
          category: 'counting',
          title: `Vote Counting — Phase ${ph.phase_number}`,
          date: ph.counting_date,
          time: '08:00 AM Onwards',
          location: 'Designated EVM Counting Centers',
          priority: 'Critical',
          status: 'Scheduled',
          phase: `Phase ${ph.phase_number}`,
          description: 'Official EVM collation and tabulation of votes.',
          isEcMandatory: true,
          phaseData: ph
        });
      }
    });

    // Sort ascending by date
    return items.sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [events, phases]);

  // Next Upcoming Event / Polling Day
  const nextUpcomingEvent = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = combinedChronologicalItems.filter(item => {
      const itemDate = new Date(item.date);
      return !isNaN(itemDate.getTime()) && itemDate >= today;
    });

    if (upcoming.length > 0) return upcoming[0];
    return combinedChronologicalItems[0] || null;
  }, [combinedChronologicalItems]);

  // Calculate days remaining to next event
  const nextEventCountdownDays = useMemo(() => {
    if (!nextUpcomingEvent?.date) return null;
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const target = new Date(nextUpcomingEvent.date);
    const diffTime = target.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }, [nextUpcomingEvent]);

  // Month Navigation Helpers
  const handlePrevMonth = () => {
    setCalendarDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCalendarDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const monthYearLabel = useMemo(() => {
    return calendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [calendarDate]);

  // Calendar Grid Cells Computation
  const calendarGridCells = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sun, 1 = Mon ...
    // Adjust to Monday-first: Mon=0, Tue=1 ... Sun=6
    const adjustedFirstDay = (firstDayIndex + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    const totalSlots = Math.ceil((adjustedFirstDay + daysInMonth) / 7) * 7;

    for (let i = 0; i < totalSlots; i++) {
      const dayNum = i - adjustedFirstDay + 1;
      const isCurrentMonth = dayNum > 0 && dayNum <= daysInMonth;
      const dateStr = isCurrentMonth
        ? `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
        : null;

      const dayItems = dateStr
        ? combinedChronologicalItems.filter(item => item.date === dateStr)
        : [];

      cells.push({
        index: i,
        dayNum: isCurrentMonth ? dayNum : null,
        dateStr,
        isCurrentMonth,
        items: dayItems
      });
    }

    return cells;
  }, [calendarDate, combinedChronologicalItems]);

  // Category Icon & Color Mapping
  const getCategoryMeta = (cat) => {
    switch (cat?.toLowerCase()) {
      case 'polling':
        return { icon: Vote, label: 'Polling Day', color: 'bg-emerald-600 text-white', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
      case 'counting':
        return { icon: BarChart3, label: 'Vote Counting', color: 'bg-indigo-600 text-white', badge: 'bg-indigo-100 text-indigo-800 border-indigo-300' };
      case 'filing_deadline':
      case 'nomination':
        return { icon: FileText, label: 'Filing & Nomination', color: 'bg-amber-600 text-white', badge: 'bg-amber-100 text-amber-800 border-amber-300' };
      case 'scrutiny':
        return { icon: Search, label: 'Nomination Scrutiny', color: 'bg-sky-600 text-white', badge: 'bg-sky-100 text-sky-800 border-sky-300' };
      case 'campaign_rally':
      case 'debate':
        return { icon: Megaphone, label: 'Campaign & Rally', color: 'bg-purple-600 text-white', badge: 'bg-purple-100 text-purple-800 border-purple-300' };
      case 'result':
        return { icon: Award, label: 'Result Declaration', color: 'bg-rose-600 text-white', badge: 'bg-rose-100 text-rose-800 border-rose-300' };
      default:
        return { icon: CalendarIcon, label: 'Statutory Event', color: 'bg-slate-700 text-white', badge: 'bg-slate-100 text-slate-800 border-slate-300' };
    }
  };

  // Resolve assigned PCs and ACs for a given Polling Phase
  const getPhaseConstituencies = (ph) => {
    if (!ph) return { assignedPcsList: [], assignedAcsList: [] };
    const rawPcIds = Array.isArray(ph.assigned_pcs) ? ph.assigned_pcs : [];
    const rawAcIds = Array.isArray(ph.assigned_acs) ? ph.assigned_acs : [];

    const assignedPcsList = pcs.filter(p => rawPcIds.includes(p.id));
    const assignedAcsList = acs.filter(a => rawAcIds.includes(a.id) || (rawPcIds.includes(a.pc_id) && rawAcIds.length === 0));

    return { assignedPcsList, assignedAcsList };
  };

  // If calendar publication is disabled by Super Admin
  if (!isCalendarPublished) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white p-8 rounded-3xl border border-slate-200 shadow-xl space-y-4">
          <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto text-slate-400">
            <CalendarIcon className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-slate-900">Election Calendar Unpublished</h2>
          <p className="text-xs text-slate-500">
            The public election calendar is currently set to private by the campaign administration. Please check back soon or contact official support.
          </p>
          {onNavigateHome && (
            <button
              onClick={onNavigateHome}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-all"
            >
              Return to Home
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-sans">
      
      {/* 1. HEADER & ELECTION SELECTOR BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <CalendarDays className="w-6 h-6" />
            </span>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Official Electoral Calendar & Timeline
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Authoritative ECI statutory milestones, gazette deadlines, polling schedules, and constituency mapping.
              </p>
            </div>
          </div>
        </div>

        {/* Election Selector Dropdown */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="space-y-1 w-full sm:w-auto">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Active Election Schedule
            </label>
            <select
              value={selectedElectionId}
              onChange={(e) => handleSelectElection(e.target.value)}
              className="w-full sm:w-72 px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-xl text-xs font-black text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 cursor-pointer transition-all"
            >
              {elections.length > 0 ? (
                elections.map(el => (
                  <option key={el.id} value={el.id}>
                    {el.title} ({el.election_year})
                  </option>
                ))
              ) : (
                <option value="">No published election schedules</option>
              )}
            </select>
          </div>

          {/* View Mode Buttons (Touch-friendly, >=44px height) */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl self-end">
            <button
              onClick={() => setViewMode('calendar')}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                viewMode === 'calendar' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
              aria-label="Calendar Grid View"
            >
              <CalendarIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Calendar</span>
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                viewMode === 'timeline' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
              aria-label="Milestone Timeline View"
            >
              <ListOrdered className="w-4 h-4" />
              <span className="hidden sm:inline">Timeline</span>
            </button>
            <button
              onClick={() => setViewMode('phases')}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                viewMode === 'phases' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
              aria-label="Polling Phases View"
            >
              <Vote className="w-4 h-4" />
              <span className="hidden sm:inline">Phases ({phases.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. NEXT EVENT HERO CARD (Responsive: Desktop Horizontal, Mobile Stacked) */}
      {nextUpcomingEvent && (
        <section
          className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden border border-blue-800"
          aria-label="Next Electoral Milestone"
        >
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-400/30 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center space-x-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Next Electoral Event</span>
                </span>
                {nextUpcomingEvent.isEcMandatory && (
                  <span className="px-2.5 py-0.5 bg-rose-500/20 text-rose-300 border border-rose-400/30 rounded-full text-[10px] font-bold">
                    ECI Mandatory
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white flex items-center gap-2.5">
                  {nextUpcomingEvent.category === 'polling' ? <Vote className="w-7 h-7 text-emerald-400" /> : <Megaphone className="w-7 h-7 text-amber-400" />}
                  <span>{nextUpcomingEvent.title}</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  {nextUpcomingEvent.description || 'Statutory compliance milestone under the Model Code of Conduct.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-300 pt-1">
                <div className="flex items-center space-x-1.5">
                  <CalendarIcon className="w-4 h-4 text-blue-400" />
                  <span>
                    {new Date(nextUpcomingEvent.date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </span>
                </div>
                {nextUpcomingEvent.time && (
                  <div className="flex items-center space-x-1.5">
                    <Clock className="w-4 h-4 text-blue-400" />
                    <span>{nextUpcomingEvent.time}</span>
                  </div>
                )}
                {nextUpcomingEvent.location && (
                  <div className="flex items-center space-x-1.5">
                    <MapPin className="w-4 h-4 text-blue-400" />
                    <span>{nextUpcomingEvent.location}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Countdown Badge */}
            <div className="bg-white/10 backdrop-blur-md border border-white/20 p-4 sm:p-6 rounded-2xl text-center md:min-w-[200px] shrink-0 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-300 block">
                Time Remaining
              </span>
              <div className="text-2xl sm:text-3xl font-black font-mono text-white">
                {nextEventCountdownDays !== null ? (
                  nextEventCountdownDays > 0 ? (
                    `${nextEventCountdownDays} Days`
                  ) : nextEventCountdownDays === 0 ? (
                    'Today'
                  ) : (
                    'Completed'
                  )
                ) : (
                  'Scheduled'
                )}
              </div>
              <span className="text-[11px] text-slate-300 block">
                {nextEventCountdownDays > 0 ? 'until scheduled polling / deadline' : 'Active milestone'}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* 3. LOADING & ERROR STATES */}
      {loading && (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-600">Loading authoritative electoral schedule from PostgreSQL...</p>
        </div>
      )}

      {error && (
        <div className="p-6 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-semibold flex items-center space-x-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && combinedChronologicalItems.length === 0 && (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <CalendarIcon className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-black text-slate-800">No Election Calendar Published</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            No active polling phases or statutory milestones are currently recorded for this election master.
          </p>
        </div>
      )}

      {/* 4. VIEW MODE 1: CALENDAR VIEW */}
      {!loading && !error && viewMode === 'calendar' && combinedChronologicalItems.length > 0 && (
        <div className="space-y-6">
          
          {/* Month Navigation Controls */}
          <div className="flex items-center justify-between bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
            <button
              onClick={handlePrevMonth}
              className="min-h-[44px] min-w-[44px] p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer flex items-center justify-center space-x-1 text-xs font-bold"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-5 h-5" />
              <span className="hidden sm:inline">Previous</span>
            </button>

            <div className="text-center">
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                {monthYearLabel}
              </h2>
              <span className="text-[11px] font-bold text-slate-500">
                {combinedChronologicalItems.filter(i => {
                  const d = new Date(i.date);
                  return d.getMonth() === calendarDate.getMonth() && d.getFullYear() === calendarDate.getFullYear();
                }).length} events this month
              </span>
            </div>

            <button
              onClick={handleNextMonth}
              className="min-h-[44px] min-w-[44px] p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer flex items-center justify-center space-x-1 text-xs font-bold"
              aria-label="Next month"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* DESKTOP & LAPTOP: FULL 7-DAY CALENDAR GRID (Hidden on mobile <768px) */}
          <div className="hidden md:block bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 bg-slate-100 border-b border-slate-200 text-slate-700 text-xs font-black uppercase text-center py-3 tracking-wider">
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
              <span>Sun</span>
            </div>

            {/* Grid Days */}
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 min-h-[500px]">
              {calendarGridCells.map((cell, idx) => {
                const isSelected = selectedDate === cell.dateStr;
                const hasEvents = cell.items.length > 0;

                return (
                  <div
                    key={idx}
                    onClick={() => cell.isCurrentMonth && setSelectedDate(cell.dateStr)}
                    className={`p-2.5 min-h-[110px] flex flex-col justify-between transition-colors ${
                      !cell.isCurrentMonth
                        ? 'bg-slate-50/50 text-slate-300'
                        : isSelected
                        ? 'bg-blue-50/80 ring-2 ring-blue-500 ring-inset cursor-pointer'
                        : 'bg-white hover:bg-slate-50 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-black font-mono ${
                        cell.isCurrentMonth ? (hasEvents ? 'text-blue-600 font-extrabold' : 'text-slate-700') : 'text-slate-300'
                      }`}>
                        {cell.dayNum || ''}
                      </span>
                      {hasEvents && (
                        <span className="w-2 h-2 rounded-full bg-blue-600" />
                      )}
                    </div>

                    {/* Event Badges in Cell */}
                    <div className="space-y-1 my-1 overflow-hidden">
                      {cell.items.slice(0, 2).map((item, i) => {
                        const meta = getCategoryMeta(item.category);
                        return (
                          <div
                            key={i}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (item.type === 'phase') {
                                setSelectedPhaseDetails(item.phaseData);
                              } else {
                                setSelectedEventDetails(item);
                              }
                            }}
                            className={`text-[10px] px-1.5 py-0.5 rounded font-bold truncate flex items-center space-x-1 ${meta.color} hover:opacity-90 shadow-2xs`}
                            title={item.title}
                          >
                            <meta.icon className="w-2.5 h-2.5 shrink-0" />
                            <span className="truncate">{item.title}</span>
                          </div>
                        );
                      })}
                      {cell.items.length > 2 && (
                        <span className="text-[9px] font-bold text-slate-500 block">
                          +{cell.items.length - 2} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* MOBILE: RESPONSIVE EVENT & POLLING DATE LIST (< 768px) */}
          <div className="md:hidden space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 px-1">
              Events for {monthYearLabel}
            </h3>

            {combinedChronologicalItems
              .filter(i => {
                const d = new Date(i.date);
                return d.getMonth() === calendarDate.getMonth() && d.getFullYear() === calendarDate.getFullYear();
              })
              .map((item, idx) => {
                const meta = getCategoryMeta(item.category);
                const d = new Date(item.date);

                return (
                  <div
                    key={idx}
                    className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center space-x-3">
                        <div className="p-2.5 bg-slate-100 rounded-xl text-center min-w-[50px] shrink-0">
                          <span className="text-[10px] font-bold uppercase text-slate-500 block">
                            {d.toLocaleDateString('en-US', { month: 'short' })}
                          </span>
                          <span className="text-base font-black text-slate-900 font-mono block">
                            {d.getDate()}
                          </span>
                        </div>

                        <div>
                          <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider mb-1 ${meta.badge}`}>
                            <meta.icon className="w-3 h-3" />
                            <span>{meta.label}</span>
                          </span>
                          <h4 className="text-sm font-bold text-slate-900 leading-snug">
                            {item.title}
                          </h4>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1 border-t border-slate-100">
                      {item.time && (
                        <span className="flex items-center space-x-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{item.time}</span>
                        </span>
                      )}
                      {item.location && (
                        <span className="flex items-center space-x-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span className="truncate max-w-[200px]">{item.location}</span>
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        if (item.type === 'phase') {
                          setSelectedPhaseDetails(item.phaseData);
                        } else {
                          setSelectedEventDetails(item);
                        }
                      }}
                      className="min-h-[44px] w-full py-2 bg-slate-50 hover:bg-blue-50 text-blue-600 text-xs font-bold rounded-xl border border-slate-200 transition-colors cursor-pointer flex items-center justify-center space-x-1"
                    >
                      <span>View Full Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}

            {combinedChronologicalItems.filter(i => {
              const d = new Date(i.date);
              return d.getMonth() === calendarDate.getMonth() && d.getFullYear() === calendarDate.getFullYear();
            }).length === 0 && (
              <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
                No events scheduled for {monthYearLabel}. Use month controls above to view other months.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. VIEW MODE 2: TIMELINE VIEW */}
      {!loading && !error && viewMode === 'timeline' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-black text-slate-900">Chronological Electoral Roadmap</h2>
              <p className="text-xs text-slate-500">Statutory step-by-step path from gazette notification to results declaration.</p>
            </div>
            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-xl">
              {combinedChronologicalItems.length} Total Milestones
            </span>
          </div>

          <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
            {combinedChronologicalItems.map((item, idx) => {
              const meta = getCategoryMeta(item.category);
              const d = new Date(item.date);

              return (
                <div key={idx} className="relative group">
                  {/* Timeline Node Dot */}
                  <div className={`absolute -left-6 sm:-left-8 top-1.5 w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center ${meta.color} shadow-md`}>
                    <meta.icon className="w-3.5 h-3.5" />
                  </div>

                  <div className="bg-slate-50 hover:bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 hover:border-blue-300 transition-all shadow-2xs space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${meta.badge}`}>
                          {meta.label}
                        </span>
                        {item.phase && (
                          <span className="text-[10px] font-bold text-slate-500 bg-slate-200/60 px-2 py-0.5 rounded">
                            {item.phase}
                          </span>
                        )}
                      </div>

                      <span className="text-xs font-bold text-slate-600 font-mono">
                        {d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900">
                      {item.title}
                    </h3>

                    {item.description && (
                      <p className="text-xs text-slate-600">
                        {item.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60 text-xs">
                      <div className="flex items-center space-x-3 text-slate-500">
                        {item.time && <span>🕒 {item.time}</span>}
                        {item.location && <span>📍 {item.location}</span>}
                      </div>

                      <button
                        onClick={() => {
                          if (item.type === 'phase') setSelectedPhaseDetails(item.phaseData);
                          else setSelectedEventDetails(item);
                        }}
                        className="text-blue-600 hover:text-blue-800 font-bold flex items-center space-x-1 cursor-pointer"
                      >
                        <span>Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. VIEW MODE 3: POLLING PHASES GRID */}
      {!loading && !error && viewMode === 'phases' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {phases.map((ph, idx) => {
              const { assignedPcsList, assignedAcsList } = getPhaseConstituencies(ph);

              return (
                <div
                  key={idx}
                  className="bg-white p-6 rounded-3xl border border-slate-200 hover:border-emerald-500 transition-all shadow-sm hover:shadow-md space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 bg-emerald-100 text-emerald-800 font-black text-xs rounded-full uppercase tracking-wider">
                        Phase {ph.phase_number}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        ph.status === 'Completed' ? 'bg-slate-100 text-slate-600' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {ph.status || 'Scheduled'}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {ph.phase_name}
                    </h3>

                    <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Poll Date (Voting):</span>
                        <span className="font-bold font-mono text-slate-900">
                          {new Date(ph.poll_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                      {ph.counting_date && (
                        <div className="flex items-center justify-between text-slate-600">
                          <span>Counting Date:</span>
                          <span className="font-bold font-mono text-slate-900">
                            {new Date(ph.counting_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Geography Stats */}
                    <div className="grid grid-cols-2 gap-2 text-center text-xs">
                      <div className="p-2 bg-blue-50/60 rounded-lg border border-blue-100">
                        <span className="text-[10px] text-blue-600 font-bold block">Assigned PCs</span>
                        <span className="text-sm font-black text-blue-900 font-mono">
                          {assignedPcsList.length || (Array.isArray(ph.assigned_pcs) ? ph.assigned_pcs.length : 0)} PCs
                        </span>
                      </div>
                      <div className="p-2 bg-emerald-50/60 rounded-lg border border-emerald-100">
                        <span className="text-[10px] text-emerald-600 font-bold block">Assigned ACs</span>
                        <span className="text-sm font-black text-emerald-900 font-mono">
                          {assignedAcsList.length || (Array.isArray(ph.assigned_acs) ? ph.assigned_acs.length : 0)} ACs
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedPhaseDetails(ph)}
                    className="min-h-[44px] w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center justify-center space-x-1.5"
                  >
                    <Eye className="w-4 h-4" />
                    <span>View Constituency Breakdown</span>
                  </button>
                </div>
              );
            })}
          </div>

          {phases.length === 0 && (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 text-xs">
              No polling phase schedule published for this election master.
            </div>
          )}
        </div>
      )}

      {/* 7. RESPONSIVE MODAL / BOTTOM SHEET: POLLING PHASE DETAILS (PC / AC BREAKDOWN) */}
      {selectedPhaseDetails && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full space-y-6 animate-in fade-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center space-x-2">
                <Vote className="w-6 h-6 text-emerald-600" />
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    Phase {selectedPhaseDetails.phase_number}: {selectedPhaseDetails.phase_name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Canonical Parliamentary & Assembly Constituencies (Universal Electoral Data Hub)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPhaseDetails(null)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
                aria-label="Close details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Phase Date Metadata */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Polling Date</span>
                <span className="font-bold text-slate-900 font-mono">
                  {selectedPhaseDetails.poll_date ? new Date(selectedPhaseDetails.poll_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Counting Date</span>
                <span className="font-bold text-slate-900 font-mono">
                  {selectedPhaseDetails.counting_date ? new Date(selectedPhaseDetails.counting_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Status</span>
                <span className="font-bold text-emerald-700">
                  {selectedPhaseDetails.status || 'Scheduled'}
                </span>
              </div>
            </div>

            {/* Resolved PCs List */}
            {(() => {
              const { assignedPcsList, assignedAcsList } = getPhaseConstituencies(selectedPhaseDetails);

              return (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center justify-between">
                      <span>Parliamentary Constituencies ({assignedPcsList.length})</span>
                      <span className="text-[11px] text-blue-600 font-normal">Universal Data Hub</span>
                    </h4>

                    <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-3 bg-slate-50 rounded-xl border border-slate-200">
                      {assignedPcsList.length > 0 ? (
                        assignedPcsList.map(pc => (
                          <span
                            key={pc.id}
                            className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-800 shadow-2xs"
                          >
                            {pc.name} ({pc.pc_code})
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-400">All regional parliamentary seats in designated phase.</span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center justify-between">
                      <span>Assembly Constituencies ({assignedAcsList.length})</span>
                      <span className="text-[11px] text-emerald-600 font-normal">Delimited Seats</span>
                    </h4>

                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-3 bg-slate-50 rounded-xl border border-slate-200">
                      {assignedAcsList.length > 0 ? (
                        assignedAcsList.map(ac => (
                          <span
                            key={ac.id}
                            className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg text-xs font-bold"
                          >
                            {ac.name} ({ac.ac_code})
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-400">State assembly constituencies polling in this phase.</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="flex justify-end pt-4 border-t border-slate-200">
              <button
                onClick={() => setSelectedPhaseDetails(null)}
                className="min-h-[44px] px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. RESPONSIVE MODAL: MILESTONE EVENT DETAILS */}
      {selectedEventDetails && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full space-y-5 animate-in fade-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <CalendarIcon className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-black text-slate-900">
                  {selectedEventDetails.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedEventDetails(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Scheduled Date:</span>
                  <span className="font-bold text-slate-900 font-mono">
                    {new Date(selectedEventDetails.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </span>
                </div>
                {selectedEventDetails.time && (
                  <div className="flex justify-between text-slate-600">
                    <span>Time:</span>
                    <span className="font-bold text-slate-900">{selectedEventDetails.time}</span>
                  </div>
                )}
                {selectedEventDetails.location && (
                  <div className="flex justify-between text-slate-600">
                    <span>Venue / Location:</span>
                    <span className="font-bold text-slate-900">{selectedEventDetails.location}</span>
                  </div>
                )}
              </div>

              {selectedEventDetails.description && (
                <div className="space-y-1">
                  <span className="font-bold text-slate-700 block">Description:</span>
                  <p className="text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                    {selectedEventDetails.description}
                  </p>
                </div>
              )}

              {Array.isArray(selectedEventDetails.checklist) && selectedEventDetails.checklist.length > 0 && (
                <div className="space-y-1.5">
                  <span className="font-bold text-slate-700 block">Compliance Action Items:</span>
                  <div className="space-y-1">
                    {selectedEventDetails.checklist.map((item, idx) => (
                      <div key={idx} className="flex items-center space-x-2 text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-200">
              <button
                onClick={() => setSelectedEventDetails(null)}
                className="min-h-[44px] px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default PublicElectionCalendar;
