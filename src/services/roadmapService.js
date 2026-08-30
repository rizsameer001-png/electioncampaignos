/**
 * Campaign Roadmap & Interactive Visual Timeline Service
 * Manages key campaign events, debate dates, ECI filing deadlines, and milestone schedules.
 */

export const ROADMAP_EVENT_CATEGORIES = [
  { id: 'filing_deadline', label: 'Filing Deadline & ECI', color: 'rose', bg: 'bg-rose-500', text: 'text-rose-700', border: 'border-rose-300', lightBg: 'bg-rose-50' },
  { id: 'debate_date', label: 'Debate Date & Town Hall', color: 'indigo', bg: 'bg-indigo-600', text: 'text-indigo-700', border: 'border-indigo-300', lightBg: 'bg-indigo-50' },
  { id: 'key_event', label: 'Key Event & Mega Rally', color: 'amber', bg: 'bg-amber-500', text: 'text-amber-700', border: 'border-amber-300', lightBg: 'bg-amber-50' },
  { id: 'media_blitz', label: 'Media & Digital Window', color: 'blue', bg: 'bg-blue-600', text: 'text-blue-700', border: 'border-blue-300', lightBg: 'bg-blue-50' },
  { id: 'ground_strategy', label: 'Ground Strategy & Outreach', color: 'emerald', bg: 'bg-emerald-600', text: 'text-emerald-700', border: 'border-emerald-300', lightBg: 'bg-emerald-50' }
];

export const INITIAL_ROADMAP_EVENTS = [
  {
    id: 'RDM-001',
    title: 'ECI Official Election Notification & Nomination Window Opens',
    category: 'filing_deadline',
    date: '2026-08-18',
    time: '10:00',
    location: 'District Election Officer (DEO) Office & ECI Portal',
    speakers: 'Campaign Legal Head, Authorized Representative',
    priority: 'Critical',
    status: 'Upcoming',
    phase: 'Phase 1: Legal & Nominations',
    description: 'ECI gazette notification published. Nomination form issuance starts for all candidate filings.',
    checklist: [
      'Collect Form 2A / 2B nomination forms',
      'Verify voter list entry in designated constituency',
      'Ensure 10 registered electors proposer signatures ready'
    ],
    isEcMandatory: true
  },
  {
    id: 'RDM-002',
    title: 'Mega Campaign Kickoff Rally & Flag Off at Assi Ghat',
    category: 'key_event',
    date: '2026-08-20',
    time: '17:30',
    location: 'Assi Ghat Riverfront Grounds, Varanasi',
    speakers: 'Lead Candidate, Senior Party State Leadership, Youth Wing Head',
    priority: 'Critical',
    status: 'Upcoming',
    phase: 'Phase 2: Public Mobilization',
    description: 'Mass public kickoff gathering with 15,000+ citizens, volunteers, handloom weavers, and booth workers.',
    checklist: [
      'Police permission & sound license approval',
      'Deploy 150 marshals & volunteer guide teams',
      'Broadcast live stream setup on YouTube & Facebook'
    ],
    isEcMandatory: false
  },
  {
    id: 'RDM-003',
    title: 'Mandatory Candidate Nomination Filing & Affidavit Submission',
    category: 'filing_deadline',
    date: '2026-08-25',
    time: '14:00',
    location: 'District Magistrate Collectorate Office (Courtroom 2)',
    speakers: 'Lead Candidate, Legal Counsel, Chief Election Agent',
    priority: 'Critical',
    status: 'Upcoming',
    phase: 'Phase 1: Legal & Nominations',
    description: 'Final submission deadline for Form 26 Sworn Asset/Liability Affidavit, criminal history disclosures, and security deposit.',
    checklist: [
      'Form 26 notarized asset and liabilities affidavit',
      'Certified copy of electoral roll extract',
      'ECI security deposit challan receipt (₹25,000 / ₹10,000)',
      'Party symbol authorization Form A & Form B'
    ],
    isEcMandatory: true
  },
  {
    id: 'RDM-004',
    title: 'ECI Formal Scrutiny of Nomination Papers',
    category: 'filing_deadline',
    date: '2026-08-27',
    time: '11:00',
    location: 'Returning Officer (RO) Chamber, Collectorate',
    speakers: 'Chief Election Agent, Legal Attorney',
    priority: 'Critical',
    status: 'Upcoming',
    phase: 'Phase 1: Legal & Nominations',
    description: 'Returning Officer scrutinizes all received nominations for validity and hears objections from opposing parties.',
    checklist: [
      'Legal team present with duplicate affidavit bundles',
      'Objection rebuttal kit ready for rival filings'
    ],
    isEcMandatory: true
  },
  {
    id: 'RDM-005',
    title: 'Release of 10-Point "People\'s Prosperity" Manifesto',
    category: 'key_event',
    date: '2026-08-28',
    time: '11:30',
    location: 'Press Club Auditorium & Live Media Centre',
    speakers: 'Lead Candidate, Manifesto Committee Convenor, Policy Experts',
    priority: 'High',
    status: 'Upcoming',
    phase: 'Phase 2: Public Mobilization',
    description: 'Formal launch of official vision document covering weaver yarn subsidies, youth tech jobs, women safety, and heritage tourism.',
    checklist: [
      'Print 5,000 pocket manifesto booklets',
      'Distribute digital PDF & WhatsApp summary infographics',
      'Press kit delivery to all accredited media correspondents'
    ],
    isEcMandatory: false
  },
  {
    id: 'RDM-006',
    title: 'Last Date for Candidature Withdrawal & Official Symbol Allotment',
    category: 'filing_deadline',
    date: '2026-08-29',
    time: '15:00',
    location: 'Returning Officer Office',
    speakers: 'Chief Election Agent',
    priority: 'Critical',
    status: 'Upcoming',
    phase: 'Phase 1: Legal & Nominations',
    description: 'ECI locks final contested candidate list and allots free and reserved election party symbols.',
    checklist: [
      'Receive official Form 7A list of contesting candidates',
      'Order final ballot paper sequence proof'
    ],
    isEcMandatory: true
  },
  {
    id: 'RDM-007',
    title: 'University & Youth Student Leaders Debate Forum',
    category: 'debate_date',
    date: '2026-08-30',
    time: '16:00',
    location: 'Banaras Hindu University (BHU) Swatantrata Bhavan',
    speakers: 'Candidate vs. 3 Rival Party Contenders',
    priority: 'High',
    status: 'Upcoming',
    phase: 'Phase 3: Debates & Outreach',
    description: 'Public debate on higher education funding, hostel infrastructure, competitive exam centers, and campus recruitment.',
    checklist: [
      'Brief candidate on university placement stats & youth survey data',
      'Mobilize 300 student supporters for auditorium seating'
    ],
    isEcMandatory: false
  },
  {
    id: 'RDM-008',
    title: '5-Day Constituency Mega Padyatra & Canvassing Surge',
    category: 'ground_strategy',
    date: '2026-09-01',
    time: '08:00',
    location: 'Across all 40 Municipal Wards & 280 Polling Booths',
    speakers: 'Candidate, Ward Councilors, 400+ Canvassing Volunteers',
    priority: 'High',
    status: 'Upcoming',
    phase: 'Phase 3: Debates & Outreach',
    description: 'Intense door-to-door constituent outreach covering over 45,000 households with voter slips and manifesto cards.',
    checklist: [
      'Distribute ward-wise route maps & volunteer kits',
      'Log voter contact logs in Campaign OS Voter Database',
      'Identify swing voter households for second-pass follow-up'
    ],
    isEcMandatory: false
  },
  {
    id: 'RDM-009',
    title: 'Digital Ad Blitz & Multi-Channel Video Campaign Flight',
    category: 'media_blitz',
    date: '2026-09-02',
    time: '06:00',
    location: 'Meta (FB/Insta), YouTube Ads, Local Cable TV & WhatsApp',
    speakers: 'Digital Media War Room',
    priority: 'Medium',
    status: 'Upcoming',
    phase: 'Phase 3: Debates & Outreach',
    description: 'Targeted high-frequency advertising burst across 18-35 youth and 35-55 working family demographic cohorts.',
    checklist: [
      'ECI Pre-certification clearance for digital video ads',
      'Allocate ₹4,50,000 digital spend budget across verified ad accounts'
    ],
    isEcMandatory: false
  },
  {
    id: 'RDM-010',
    title: 'Chamber of Commerce & Merchants Association Town Hall Debate',
    category: 'debate_date',
    date: '2026-09-04',
    time: '18:30',
    location: 'Varanasi Merchants Chamber Hall, Godowlia',
    speakers: 'Candidate, Opposition Nominees, Traders Federation Board',
    priority: 'High',
    status: 'Upcoming',
    phase: 'Phase 3: Debates & Outreach',
    description: 'Live cross-questioning on GST streamlining, commercial electricity tariffs, road decongestion, and parking infrastructure.',
    checklist: [
      'Review local trader memorandum demands',
      'Prepare policy stance on mandi tax & small retail protection'
    ],
    isEcMandatory: false
  },
  {
    id: 'RDM-011',
    title: 'State Prime-Time Televised Live Candidate Debate',
    category: 'debate_date',
    date: '2026-09-08',
    time: '20:00',
    location: 'Doordarshan UP & National News Live Broadcast Studio',
    speakers: 'Lead Candidate vs. Chief Opponent & Regional Nominees',
    priority: 'Critical',
    status: 'Upcoming',
    phase: 'Phase 4: Final Campaign Sprint',
    description: 'The defining prime-time live broadcast debate viewed by over 1.2 Million constituency voters.',
    checklist: [
      'Conduct 2 mock debate sparring sessions with AI speechwriter rebuttals',
      'Prepare rapid fact-check card for rival attack vectors',
      'Social media war room ready for real-time video clips & punchlines'
    ],
    isEcMandatory: false
  },
  {
    id: 'RDM-012',
    title: 'Star Campaigner Mega Public Address & Grand Vehicle Roadshow',
    category: 'key_event',
    date: '2026-09-09',
    time: '16:00',
    location: 'Lahurabir to Godowlia Chowk Grand Corridor',
    speakers: 'National Party Leader, Candidate, State Chief Minister / Star Orator',
    priority: 'Critical',
    status: 'Upcoming',
    phase: 'Phase 4: Final Campaign Sprint',
    description: 'Largest ground mobilization of the campaign. 5 km grand vehicle roadshow and concluding mass address.',
    checklist: [
      'Traffic police route sanitization & vehicle convoy permits',
      'Deploy 30 sound trucks, drone camera crews & floral shower points'
    ],
    isEcMandatory: false
  },
  {
    id: 'RDM-013',
    title: 'ECI Mandatory Campaign Expenditure Interim Inspection',
    category: 'filing_deadline',
    date: '2026-09-10',
    time: '11:00',
    location: 'ECI Expenditure Observer Camp Office',
    speakers: 'Treasurer, Chartered Accountant, Election Agent',
    priority: 'Critical',
    status: 'Upcoming',
    phase: 'Phase 4: Final Campaign Sprint',
    description: 'Statutory submission and physical inspection of candidate campaign expenditure registers, bills, and payment vouchers.',
    checklist: [
      'Match Campaign OS budget ledger with ECI Shadow Observation Register',
      'Produce signed vouchers for stage, vehicle, and digital expenses'
    ],
    isEcMandatory: true
  },
  {
    id: 'RDM-014',
    title: 'Mandatory 48-Hour Campaign Silence Period Enacted (No Public Rallies)',
    category: 'filing_deadline',
    date: '2026-09-14',
    time: '17:00',
    location: 'Constituency Wide (All Media, Loudspeakers & Public Gatherings)',
    speakers: 'ECI Surveillance & Flying Squads',
    priority: 'Critical',
    status: 'Upcoming',
    phase: 'Phase 5: Polling & Counting',
    description: 'Under Section 126 of RPA 1951, all public meetings, loudspeakers, processions, and political broadcasts cease 48h before poll close.',
    checklist: [
      'Stop all public loudspeaker announcements & advertising broadcasts',
      'Transition field workforce to silent booth slips delivery & GOTV preparations'
    ],
    isEcMandatory: true
  },
  {
    id: 'RDM-015',
    title: 'General Election Polling Day: Constituency Voting',
    category: 'key_event',
    date: '2026-09-16',
    time: '07:00',
    location: 'All 280 Polling Booth Stations',
    speakers: 'Lead Candidate, Chief Polling Agents at all Booths',
    priority: 'Critical',
    status: 'Upcoming',
    phase: 'Phase 5: Polling & Counting',
    description: 'Voting from 07:00 to 18:00. Booth agents stationed at every polling center to supervise mock polls, EVM sealing, and voter turnout.',
    checklist: [
      'Form 10 Polling Agent appointment certificates verified at all 280 booths',
      'Conduct EVM mock poll with Presiding Officer at 06:00 sharp',
      'Real-time turnout logging in Campaign OS War Room'
    ],
    isEcMandatory: true
  },
  {
    id: 'RDM-016',
    title: 'Official Vote Counting Day & Election Result Declaration',
    category: 'key_event',
    date: '2026-09-19',
    time: '08:00',
    location: 'Central Counting Center, Sigra Stadium Complex',
    speakers: 'Returning Officer, Candidate, Counting Agents',
    priority: 'Critical',
    status: 'Upcoming',
    phase: 'Phase 5: Polling & Counting',
    description: 'Round-by-round EVM counting, VVPAT verification slips audit, and final Certificate of Election handover.',
    checklist: [
      'Deploy 14 certified counting agents with Form 17C copies',
      'Live round-wise margin tracker active in War Room'
    ],
    isEcMandatory: true
  }
];

const STORAGE_KEY = 'campaign_roadmap_events_v2';

/**
 * Loads roadmap events from localStorage or returns defaults
 */
export function getStoredRoadmapEvents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_ROADMAP_EVENTS));
      return INITIAL_ROADMAP_EVENTS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return INITIAL_ROADMAP_EVENTS;
  } catch (e) {
    console.error('Error loading roadmap events:', e);
    return INITIAL_ROADMAP_EVENTS;
  }
}

/**
 * Saves roadmap events to localStorage
 */
export function saveStoredRoadmapEvents(events) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch (e) {
    console.error('Error saving roadmap events:', e);
  }
}

/**
 * Save or update single roadmap event
 */
export function saveRoadmapEvent(eventData) {
  const events = getStoredRoadmapEvents();
  const id = eventData.id || `RDM-${Date.now().toString().slice(-4)}`;
  const existingIdx = events.findIndex(e => e.id === id);

  const updatedEvent = {
    ...eventData,
    id,
    updatedAt: new Date().toISOString()
  };

  let newEvents;
  if (existingIdx >= 0) {
    newEvents = [...events];
    newEvents[existingIdx] = updatedEvent;
  } else {
    newEvents = [...events, updatedEvent];
  }

  // Sort chronologically by date and time
  newEvents.sort((a, b) => {
    const dateA = new Date(`${a.date}T${a.time || '00:00'}`);
    const dateB = new Date(`${b.date}T${b.time || '00:00'}`);
    return dateA - dateB;
  });

  saveStoredRoadmapEvents(newEvents);
  return { success: true, event: updatedEvent, allEvents: newEvents };
}

/**
 * Delete a roadmap event
 */
export function deleteRoadmapEvent(id) {
  const events = getStoredRoadmapEvents();
  const newEvents = events.filter(e => e.id !== id);
  saveStoredRoadmapEvents(newEvents);
  return newEvents;
}

/**
 * Toggle event completion status
 */
export function toggleRoadmapEventStatus(id) {
  const events = getStoredRoadmapEvents();
  const newEvents = events.map(e => {
    if (e.id === id) {
      const nextStatus = e.status === 'Completed' ? 'Upcoming' : 'Completed';
      return { ...e, status: nextStatus, completedAt: nextStatus === 'Completed' ? new Date().toISOString() : null };
    }
    return e;
  });
  saveStoredRoadmapEvents(newEvents);
  return newEvents;
}

/**
 * Reset roadmap to default events
 */
export function resetRoadmapToDefaults() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_ROADMAP_EVENTS));
  return INITIAL_ROADMAP_EVENTS;
}

/**
 * Calculate countdown days/hours from today
 */
export function calculateEventCountdown(eventDateStr, eventTimeStr = '00:00') {
  try {
    const target = new Date(`${eventDateStr}T${eventTimeStr}`);
    const now = new Date();
    const diffMs = target - now;

    if (diffMs <= 0) {
      return { isPast: true, days: 0, hours: 0, text: 'Date Passed / Today' };
    }

    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    let text = '';
    if (diffDays === 0) {
      text = `Today in ${diffHours}h`;
    } else if (diffDays === 1) {
      text = `Tomorrow (${diffHours}h)`;
    } else {
      text = `In ${diffDays} days (${diffHours}h)`;
    }

    return { isPast: false, days: diffDays, hours: diffHours, text };
  } catch (e) {
    return { isPast: false, days: 0, hours: 0, text: 'Scheduled' };
  }
}

/**
 * Export roadmap events to CSV
 */
export function exportRoadmapToCsv(events) {
  const headers = ['ID', 'Title', 'Category', 'Date', 'Time', 'Location', 'Key Speakers', 'Priority', 'Status', 'Phase', 'Description', 'EC Mandatory'];
  const rows = events.map(e => [
    `"${e.id}"`,
    `"${(e.title || '').replace(/"/g, '""')}"`,
    `"${(e.category || '').replace(/"/g, '""')}"`,
    `"${e.date || ''}"`,
    `"${e.time || ''}"`,
    `"${(e.location || '').replace(/"/g, '""')}"`,
    `"${(e.speakers || '').replace(/"/g, '""')}"`,
    `"${e.priority || ''}"`,
    `"${e.status || ''}"`,
    `"${(e.phase || '').replace(/"/g, '""')}"`,
    `"${(e.description || '').replace(/"/g, '""')}"`,
    `"${e.isEcMandatory ? 'YES' : 'NO'}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `Campaign_Roadmap_Timeline_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
