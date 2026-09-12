/**
 * volunteerTaskService.js
 * Comprehensive Campaign Action & Volunteer Task Management Service
 * Supports assigning specific campaign actions (e.g., Door Knocking, Phone Banking,
 * Rally Logistics, Voter Registration, Pamphlet Distribution, Sentiment Surveys)
 * to individual volunteers or campaign wings with granular completion tracking.
 */

export const CAMPAIGN_ACTION_TYPES = [
  {
    id: 'door_knocking',
    name: 'Door Knocking & Canvassing',
    shortName: 'Door Knocking',
    category: 'Voter Outreach',
    icon: 'Footprints',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dotColor: 'bg-emerald-500',
    metricUnit: 'Households Visited',
    defaultTarget: 100,
    description: 'Visit residential households, engage voters on local issues, distribute promise slips, and record sentiment.'
  },
  {
    id: 'phone_banking',
    name: 'Phone Banking & Tele-Voter Drive',
    shortName: 'Phone Banking',
    category: 'Voter Outreach',
    icon: 'PhoneCall',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    dotColor: 'bg-blue-500',
    metricUnit: 'Calls Made',
    defaultTarget: 80,
    description: 'Call registered swing & undecided voters using the campaign tele-script, clarify doubts, and record voter pledge.'
  },
  {
    id: 'voter_registration',
    name: 'Form 6 Voter ID & Registration Verification',
    shortName: 'Voter Registration',
    category: 'Election Compliance',
    icon: 'UserCheck',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    dotColor: 'bg-purple-500',
    metricUnit: 'Forms Collected / Verified',
    defaultTarget: 50,
    description: 'Assist first-time and newly relocated voters in filling ECI Form 6 and verify voter slip roll numbers.'
  },
  {
    id: 'rally_logistics',
    name: 'Public Rally & Townhall Logistics',
    shortName: 'Rally Logistics',
    category: 'Events & Mobilization',
    icon: 'Megaphone',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    dotColor: 'bg-amber-500',
    metricUnit: 'Attendees Managed / Setup Units',
    defaultTarget: 250,
    description: 'Coordinate stage setup, public address systems, crowd seating, safety barricades, and volunteer marshals.'
  },
  {
    id: 'pamphlet_distribution',
    name: 'Manifesto & Literature Distribution',
    shortName: 'Pamphlet Drop',
    category: 'Publicity & Media',
    icon: 'FileText',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    dotColor: 'bg-indigo-500',
    metricUnit: 'Pamphlets Distributed',
    defaultTarget: 300,
    description: 'Distribute candidate manifesto cards, guarantee cards, and local ward newsletters in markets and traffic junctions.'
  },
  {
    id: 'voter_survey',
    name: 'Ward Voter Sentiment Survey',
    shortName: 'Sentiment Survey',
    category: 'Political Intelligence',
    icon: 'ClipboardList',
    badgeColor: 'bg-teal-100 text-teal-800 border-teal-200',
    dotColor: 'bg-teal-500',
    metricUnit: 'Surveys Recorded',
    defaultTarget: 40,
    description: 'Collect structured survey responses regarding key ward development priorities and candidate approval ratings.'
  },
  {
    id: 'social_media',
    name: 'Digital & WhatsApp Group Blitz',
    shortName: 'Digital / WhatsApp',
    category: 'Digital Outreach',
    icon: 'Share2',
    badgeColor: 'bg-pink-100 text-pink-800 border-pink-200',
    dotColor: 'bg-pink-500',
    metricUnit: 'Broadcast Groups / Posts',
    defaultTarget: 25,
    description: 'Broadcast candidate video speeches and debunk opposition claims across localized neighborhood WhatsApp groups.'
  },
  {
    id: 'poll_monitoring',
    name: 'Polling Booth Monitoring & Agent Duty',
    shortName: 'Booth Agent Duty',
    category: 'Polling Day Operations',
    icon: 'ShieldCheck',
    badgeColor: 'bg-red-100 text-red-800 border-red-200',
    dotColor: 'bg-red-500',
    metricUnit: 'Voter Slips Checked',
    defaultTarget: 500,
    description: 'Serve as official polling agent, monitor voter turnout percentage, and assist booth helpdesks outside the 100m perimeter.'
  }
];

export const CAMPAIGN_WINGS = [
  { id: 'youth_wing', name: 'Youth & Student Wing', lead: 'Rohit Verma', count: 48 },
  { id: 'women_wing', name: 'Women Outreach Wing (Mahila Morcha)', lead: 'Sunita Devi', count: 36 },
  { id: 'weaver_cell', name: 'Handloom Artisan & Trader Cell', lead: 'Salim Ansari', count: 28 },
  { id: 'it_cell', name: 'IT & Digital Media Cell', lead: 'Pooja Gupta', count: 18 },
  { id: 'booth_marshals', name: 'Ward Booth Marshals', lead: 'Aarav Kumar', count: 64 },
  { id: 'legal_cell', name: 'Legal & ECI Compliance Cell', lead: 'Adv. M. K. Pandey', count: 12 }
];

export const INITIAL_VOLUNTEER_ROSTER = [
  {
    id: 'vol-101',
    name: 'Aarav Kumar',
    email: 'aarav.vns@volunteers.in',
    phone: '+91 99887 76655',
    role: 'Booth Captain',
    ward: 'Ward #12 - Godowlia',
    assignedBooth: 'Booth #104 (Godowlia Girls School)',
    boothCode: 'BTH-104',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    skills: ['Door Canvassing', 'Bhojpuri & Hindi', 'Event Setup'],
    rating: 4.9,
    activeTasksCount: 2,
    completedTasksCount: 32,
    hoursLogged: 128,
    status: 'Available'
  },
  {
    id: 'vol-102',
    name: 'Priya Sharma',
    email: 'priya.s@volunteers.in',
    phone: '+91 98765 12345',
    role: 'Ground Canvasser',
    ward: 'Ward #5 - Assi Ghat',
    assignedBooth: 'Booth #108 (Assi Inter College)',
    boothCode: 'BTH-108',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    skills: ['Youth Mobilization', 'Social Media', 'Survey Conduct', 'Phone Banking'],
    rating: 4.8,
    activeTasksCount: 1,
    completedTasksCount: 41,
    hoursLogged: 145,
    status: 'Available'
  },
  {
    id: 'vol-103',
    name: 'Mohd. Salim Ansari',
    email: 'salim.weaver@volunteers.in',
    phone: '+91 91234 56789',
    role: 'Community Outreach Lead',
    ward: 'Ward #14 - Madanpura',
    assignedBooth: 'Booth #112 (Madanpura Primary Center)',
    boothCode: 'BTH-112',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    skills: ['Handloom Weaver Network', 'Public Speaking', 'Urdu & Hindi', 'Door Canvassing'],
    rating: 4.9,
    activeTasksCount: 2,
    completedTasksCount: 28,
    hoursLogged: 112,
    status: 'Available'
  },
  {
    id: 'vol-104',
    name: 'Vikram Singh',
    email: 'vikram.singh@volunteers.in',
    phone: '+91 94150 99887',
    role: 'Student Volunteer Coordinator',
    ward: 'Ward #8 - Lanka / BHU',
    assignedBooth: 'Booth #102 (BHU Gate South)',
    boothCode: 'BTH-102',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    skills: ['Campus Outreach', 'Voter Registration', 'Logistics', 'Phone Banking'],
    rating: 4.7,
    activeTasksCount: 1,
    completedTasksCount: 19,
    hoursLogged: 94,
    status: 'Available'
  },
  {
    id: 'vol-105',
    name: 'Sunita Devi',
    email: 'sunita.devi@volunteers.in',
    phone: '+91 98390 11223',
    role: 'Women Wing Coordinator',
    ward: 'Ward #3 - Sigra',
    assignedBooth: 'Booth #96 (Sigra Community Hall)',
    boothCode: 'BTH-096',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    skills: ['SHG Mobilization', 'Door Knocking', 'Public Dialogues'],
    rating: 5.0,
    activeTasksCount: 1,
    completedTasksCount: 38,
    hoursLogged: 136,
    status: 'Available'
  },
  {
    id: 'vol-106',
    name: 'Rohit Verma',
    email: 'rohit.v@volunteers.in',
    phone: '+91 97920 44556',
    role: 'Digital Campaigner',
    ward: 'Ward #1 - Dashashwamedh',
    assignedBooth: 'Booth #115 (Dashashwamedh Ghat School)',
    boothCode: 'BTH-115',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    skills: ['WhatsApp Broadcasts', 'Social Content', 'Audio Video Setup'],
    rating: 4.6,
    activeTasksCount: 2,
    completedTasksCount: 24,
    hoursLogged: 88,
    status: 'Available'
  }
];

export const INITIAL_CAMPAIGN_TASKS = [
  {
    id: 'tsk-401',
    actionType: 'door_knocking',
    title: 'Ward 12 Godowlia Door-to-Door Canvassing Blitz',
    description: 'Visit 150 residential households in Godowlia Temple Lane. Verify voter slips, hand over candidate guarantee manifesto card, and log voter issues.',
    assignedType: 'individual',
    assignedToId: 'vol-101',
    assignedToName: 'Aarav Kumar',
    assignedToPhone: '+91 99887 76655',
    assignedWing: null,
    boothCode: 'BTH-104',
    assignedBooth: 'Booth #104 (Godowlia Girls School)',
    ward: 'Ward #12 - Godowlia',
    constituency: 'Varanasi',
    priority: 'High',
    status: 'In Progress', // 'Pending' | 'In Progress' | 'Under Review' | 'Completed' | 'Overdue' | 'Cancelled'
    targetMetric: 150,
    completedMetric: 110,
    metricUnit: 'Households Visited',
    deadline: '2026-08-16',
    dueTime: '18:00',
    createdAt: '2026-08-11T09:30:00Z',
    isOverdue: false,
    supervisor: 'Rajesh Kumar (Campaign Director)',
    briefingNotes: 'Focus on recent power subsidy and road drainage improvements. Hand out blue guarantee slips to shop owners.',
    volunteerNotes: 'Covered 110 houses near Godowlia crossing. Strong positive response for road paving; 8 voters inquired about senior citizen pensions.',
    proofPhotos: [
      'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=400&auto=format&fit=crop&q=80'
    ],
    voterFeedbackTags: ['⚡ Power Subsidy Praise', '🚰 Water Supply Question', '🛣️ Road Drainage Approved'],
    history: [
      { timestamp: '2026-08-11T09:30:00Z', action: 'Dispatched', user: 'Admin' },
      { timestamp: '2026-08-12T10:15:00Z', action: 'Status Changed to In Progress', user: 'Aarav Kumar' },
      { timestamp: '2026-08-13T08:45:00Z', action: 'Progress logged: 110/150 households', user: 'Aarav Kumar' }
    ]
  },
  {
    id: 'tsk-402',
    actionType: 'phone_banking',
    title: 'Tele-Calling Undecided Handloom & Silk Traders',
    description: 'Call 100 registered handloom workers and yarn dealers in Madanpura ward to explain the proposed artisan yarn subsidy & health insurance pledge.',
    assignedType: 'individual',
    assignedToId: 'vol-103',
    assignedToName: 'Mohd. Salim Ansari',
    assignedToPhone: '+91 91234 56789',
    assignedWing: null,
    boothCode: 'BTH-112',
    assignedBooth: 'Booth #112 (Madanpura Primary Center)',
    ward: 'Ward #14 - Madanpura',
    constituency: 'Varanasi',
    priority: 'Urgent',
    status: 'In Progress',
    targetMetric: 100,
    completedMetric: 68,
    metricUnit: 'Calls Made',
    deadline: '2026-08-15',
    dueTime: '17:00',
    createdAt: '2026-08-10T11:00:00Z',
    isOverdue: false,
    supervisor: 'Dr. Ananya Verma',
    briefingNotes: 'Address raw silk GST concerns directly. Inform them of candidate townhall scheduled for Friday.',
    volunteerNotes: 'Connected with 68 weavers. 42 confirmed leaning towards our candidate; 14 asked for written copy of yarn policy.',
    proofPhotos: [],
    voterFeedbackTags: ['🧵 Handloom Yarn Subsidy', '🏥 Healthcare Insurance', '🛒 Small Traders GST'],
    history: [
      { timestamp: '2026-08-10T11:00:00Z', action: 'Dispatched', user: 'Admin' },
      { timestamp: '2026-08-11T14:20:00Z', action: 'Status Changed to In Progress', user: 'Mohd. Salim Ansari' }
    ]
  },
  {
    id: 'tsk-403',
    actionType: 'rally_logistics',
    title: 'Assi Ghat Evening Public Rally Sound & Stage Setup',
    description: 'Coordinate with stage audio engineers, install 4 loudspeaker towers, manage seating for 400 attendees, and set up candidate backdrop banners.',
    assignedType: 'group',
    assignedToId: null,
    assignedToName: 'Youth & Student Wing',
    assignedToPhone: '+91 97920 44556',
    assignedWing: 'youth_wing',
    boothCode: 'BTH-108',
    assignedBooth: 'Booth #108 (Assi Inter College)',
    ward: 'Ward #5 - Assi Ghat',
    constituency: 'Varanasi',
    priority: 'High',
    status: 'Under Review',
    targetMetric: 400,
    completedMetric: 400,
    metricUnit: 'Attendees Managed / Setup Units',
    deadline: '2026-08-14',
    dueTime: '16:00',
    createdAt: '2026-08-12T08:00:00Z',
    isOverdue: false,
    supervisor: 'Aarav Kumar (Booth Marshal)',
    briefingNotes: 'Ensure generator backup is tested by 3 PM. Police permission copy kept at sound desk.',
    volunteerNotes: 'Stage setup complete, all 4 audio towers active, 420 chairs laid out. Sound test passed at 3:15 PM.',
    proofPhotos: [
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&auto=format&fit=crop&q=80'
    ],
    voterFeedbackTags: ['📢 High Turnout Expected', '🛡️ Crowd Safety Verified'],
    history: [
      { timestamp: '2026-08-12T08:00:00Z', action: 'Dispatched', user: 'Admin' },
      { timestamp: '2026-08-13T15:30:00Z', action: 'Submitted for Verification (100% complete)', user: 'Youth & Student Wing' }
    ]
  },
  {
    id: 'tsk-404',
    actionType: 'voter_registration',
    title: 'BHU Campus First-Time Voter Form 6 Enrollment Drive',
    description: 'Set up voter facilitation kiosk near BHU South Gate. Assist eligible university students in registering online via NVSP portal and collecting Form 6 slips.',
    assignedType: 'individual',
    assignedToId: 'vol-104',
    assignedToName: 'Vikram Singh',
    assignedToPhone: '+91 94150 99887',
    assignedWing: null,
    boothCode: 'BTH-102',
    assignedBooth: 'Booth #102 (BHU Gate South)',
    ward: 'Ward #8 - Lanka / BHU',
    constituency: 'Varanasi',
    priority: 'Medium',
    status: 'Completed',
    targetMetric: 60,
    completedMetric: 64,
    metricUnit: 'Forms Collected / Verified',
    deadline: '2026-08-10',
    dueTime: '17:00',
    createdAt: '2026-08-07T10:00:00Z',
    isOverdue: false,
    supervisor: 'Dr. Ananya Verma',
    briefingNotes: 'Verify Aadhaar and hostel resident certificate before submission.',
    volunteerNotes: 'Exceeded target! Verified and enrolled 64 student voters from hostel blocks 3, 5, and 7. All receipt IDs recorded in spreadsheet.',
    proofPhotos: [
      'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=400&auto=format&fit=crop&q=80'
    ],
    voterFeedbackTags: ['🎓 Student Jobs Interest', '💼 Youth Manifesto Appreciated'],
    history: [
      { timestamp: '2026-08-07T10:00:00Z', action: 'Dispatched', user: 'Admin' },
      { timestamp: '2026-08-09T16:00:00Z', action: 'Submitted as Completed (64/60)', user: 'Vikram Singh' },
      { timestamp: '2026-08-10T09:00:00Z', action: 'Verified & Approved by Admin', user: 'Admin' }
    ]
  },
  {
    id: 'tsk-405',
    actionType: 'pamphlet_distribution',
    title: 'Dashashwamedh Main Market Manifesto Leaflet Distribution',
    description: 'Distribute 350 multi-page manifesto brochures and pocket pledge cards among shopkeepers and visiting devotees in Dashashwamedh market square.',
    assignedType: 'individual',
    assignedToId: 'vol-106',
    assignedToName: 'Rohit Verma',
    assignedToPhone: '+91 97920 44556',
    assignedWing: null,
    boothCode: 'BTH-115',
    assignedBooth: 'Booth #115 (Dashashwamedh Ghat School)',
    ward: 'Ward #1 - Dashashwamedh',
    constituency: 'Varanasi',
    priority: 'High',
    status: 'Completed',
    targetMetric: 350,
    completedMetric: 350,
    metricUnit: 'Pamphlets Distributed',
    deadline: '2026-08-08',
    dueTime: '18:00',
    createdAt: '2026-08-05T09:00:00Z',
    isOverdue: false,
    supervisor: 'Rajesh Kumar (Campaign Director)',
    briefingNotes: 'Cover flower vendors, boatmen union offices, and sweet shop owners.',
    volunteerNotes: 'Successfully distributed all 350 manifesto brochures across Dashashwamedh Main Market square, Vishwanath Gali intersection, and flower vendor stalls. Field photo proofs and GPS geo-tags verified.',
    proofPhotos: [
      'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=800&auto=format&fit=crop&q=80'
    ],
    voterFeedbackTags: ['📍 Geo-Tag: Dashashwamedh Ghat (25.3076° N, 83.0107° E)', '📢 350 Manifestos Distributed', '✅ Cloudinary Photo Proof Verified', '⚡ Power Subsidy Praise'],
    history: [
      { timestamp: '2026-08-05T09:00:00Z', action: 'Dispatched', user: 'Admin' },
      { timestamp: '2026-08-08T17:45:00Z', action: 'Field Photo Proofs Uploaded via Cloudinary', user: 'Rohit Verma' },
      { timestamp: '2026-08-08T18:10:00Z', action: 'Verified & Marked Completed', user: 'Rajesh Kumar' }
    ]
  },
  {
    id: 'tsk-406',
    actionType: 'voter_survey',
    title: 'Sigra Ward Women SHG Micro-Survey on Water & Healthcare',
    description: 'Conduct 50 face-to-face questionnaire surveys with women self-help group members regarding local dispensary availability and drinking water pressure.',
    assignedType: 'individual',
    assignedToId: 'vol-105',
    assignedToName: 'Sunita Devi',
    assignedToPhone: '+91 98390 11223',
    assignedWing: null,
    boothCode: 'BTH-096',
    assignedBooth: 'Booth #96 (Sigra Community Hall)',
    ward: 'Ward #3 - Sigra',
    constituency: 'Varanasi',
    priority: 'Medium',
    status: 'Completed',
    targetMetric: 50,
    completedMetric: 52,
    metricUnit: 'Surveys Recorded',
    deadline: '2026-08-09',
    dueTime: '17:00',
    createdAt: '2026-08-04T10:00:00Z',
    isOverdue: false,
    supervisor: 'Dr. Ananya Verma',
    briefingNotes: 'Record exact ward complaints regarding dirty pipeline water in Sector 4.',
    volunteerNotes: '52 surveys recorded. 84% respondents highlighted need for evening maternity doctor at primary health center.',
    proofPhotos: [
      'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=400&auto=format&fit=crop&q=80'
    ],
    voterFeedbackTags: ['🏥 Primary Health Center Clinic', '🚰 Water Pipeline Pressure', '🛡️ Women Self Help Support'],
    history: [
      { timestamp: '2026-08-04T10:00:00Z', action: 'Dispatched', user: 'Admin' },
      { timestamp: '2026-08-09T15:30:00Z', action: 'Completed & Survey Sheets Uploaded', user: 'Sunita Devi' }
    ]
  },
  {
    id: 'tsk-407',
    actionType: 'phone_banking',
    title: 'First-Time College Voter Calling Drive (Ward 5 & 8)',
    description: 'Call 80 newly registered youth voters to invite them to the upcoming Candidate Youth Townhall & Skill Development Forum.',
    assignedType: 'individual',
    assignedToId: 'vol-102',
    assignedToName: 'Priya Sharma',
    assignedToPhone: '+91 98765 12345',
    assignedWing: null,
    boothCode: 'BTH-108',
    assignedBooth: 'Booth #108 (Assi Inter College)',
    ward: 'Ward #5 - Assi Ghat',
    constituency: 'Varanasi',
    priority: 'High',
    status: 'Pending',
    targetMetric: 80,
    completedMetric: 0,
    metricUnit: 'Calls Made',
    deadline: '2026-08-17',
    dueTime: '19:00',
    createdAt: '2026-08-13T09:00:00Z',
    isOverdue: false,
    supervisor: 'Rajesh Kumar (Campaign Director)',
    briefingNotes: 'Use the official youth script. Send WhatsApp location pin after phone confirmation.',
    volunteerNotes: '',
    proofPhotos: [],
    voterFeedbackTags: [],
    history: [
      { timestamp: '2026-08-13T09:00:00Z', action: 'Dispatched', user: 'Admin' }
    ]
  }
];

const STORAGE_KEY_TASKS = 'campaign_volunteer_tasks_v2';
const STORAGE_KEY_VOLS = 'campaign_volunteer_roster_v2';

/**
 * Initializes and fetches all tasks from storage
 */
export function getStoredTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TASKS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(INITIAL_CAMPAIGN_TASKS));
      return INITIAL_CAMPAIGN_TASKS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      // Ensure tsk-405 has proof photos if previously saved without them
      const updated = parsed.map(t => {
        if (t.id === 'tsk-405' && (!t.proofPhotos || t.proofPhotos.length === 0)) {
          const initTask = INITIAL_CAMPAIGN_TASKS.find(it => it.id === 'tsk-405');
          return { ...t, proofPhotos: initTask.proofPhotos, completedMetric: 350, status: 'Completed', volunteerNotes: initTask.volunteerNotes };
        }
        return t;
      });
      return updated;
    }
    return INITIAL_CAMPAIGN_TASKS;
  } catch (err) {
    console.error('Failed to load volunteer tasks from storage:', err);
    return INITIAL_CAMPAIGN_TASKS;
  }
}

/**
 * Saves tasks to localStorage
 */
export function saveTasks(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
    window.dispatchEvent(new CustomEvent('campaign_tasks_updated', { detail: { count: tasks.length } }));
  } catch (err) {
    console.error('Failed to persist volunteer tasks:', err);
  }
}

/**
 * Fetches volunteer roster with up-to-date task counts
 */
export function getStoredVolunteers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_VOLS);
    let vols = INITIAL_VOLUNTEER_ROSTER;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) vols = parsed;
    }

    // Recalculate active and completed tasks based on current tasks
    const tasks = getStoredTasks();
    const enriched = vols.map(vol => {
      const volTasks = tasks.filter(t => t.assignedToId === vol.id || t.assignedToName === vol.name);
      const activeCount = volTasks.filter(t => t.status === 'In Progress' || t.status === 'Pending' || t.status === 'Under Review').length;
      const completedCount = volTasks.filter(t => t.status === 'Completed').length;
      return {
        ...vol,
        activeTasksCount: activeCount,
        completedTasksCount: vol.completedTasksCount || completedCount
      };
    });

    return enriched;
  } catch (err) {
    console.error('Failed to load volunteer roster:', err);
    return INITIAL_VOLUNTEER_ROSTER;
  }
}

/**
 * Adds a new campaign action task
 */
export function createCampaignTask(taskInput) {
  const tasks = getStoredTasks();
  const actionTypeObj = CAMPAIGN_ACTION_TYPES.find(a => a.id === taskInput.actionType) || CAMPAIGN_ACTION_TYPES[0];

  const newTask = {
    id: `tsk-${Date.now()}`,
    actionType: taskInput.actionType || 'door_knocking',
    title: taskInput.title || `${actionTypeObj.name} Assignment`,
    description: taskInput.description || '',
    assignedType: taskInput.assignedType || 'individual', // 'individual' | 'group'
    assignedToId: taskInput.assignedToId || null,
    assignedToName: taskInput.assignedToName || 'Unassigned',
    assignedToPhone: taskInput.assignedToPhone || '',
    assignedWing: taskInput.assignedWing || null,
    boothCode: taskInput.boothCode || 'BTH-104',
    assignedBooth: taskInput.assignedBooth || 'Booth #104 (Godowlia Girls School)',
    ward: taskInput.ward || 'Ward #12 - Godowlia',
    constituency: taskInput.constituency || 'Varanasi',
    priority: taskInput.priority || 'Medium',
    status: 'Pending',
    targetMetric: Number(taskInput.targetMetric) || actionTypeObj.defaultTarget || 100,
    completedMetric: 0,
    metricUnit: taskInput.metricUnit || actionTypeObj.metricUnit || 'Units',
    deadline: taskInput.deadline || new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    dueTime: taskInput.dueTime || '18:00',
    createdAt: new Date().toISOString(),
    isOverdue: false,
    supervisor: taskInput.supervisor || 'Admin Office',
    briefingNotes: taskInput.briefingNotes || '',
    volunteerNotes: '',
    proofPhotos: [],
    voterFeedbackTags: [],
    history: [
      { timestamp: new Date().toISOString(), action: 'Task Created & Dispatched', user: 'Admin' }
    ]
  };

  const updatedTasks = [newTask, ...tasks];
  saveTasks(updatedTasks);
  return newTask;
}

/**
 * Updates an existing task
 */
export function updateCampaignTask(taskId, updates, actingUser = 'Admin') {
  const tasks = getStoredTasks();
  const targetIndex = tasks.findIndex(t => t.id === taskId);
  if (targetIndex === -1) return null;

  const current = tasks[targetIndex];
  const historyEntry = {
    timestamp: new Date().toISOString(),
    action: updates.status && updates.status !== current.status
      ? `Status changed from ${current.status} to ${updates.status}`
      : `Task updated (${Object.keys(updates).join(', ')})`,
    user: actingUser
  };

  const updatedTask = {
    ...current,
    ...updates,
    history: [historyEntry, ...(current.history || [])]
  };

  // Re-check overdue status
  const now = new Date();
  const deadlineDate = new Date(`${updatedTask.deadline}T${updatedTask.dueTime || '23:59'}:00`);
  if (updatedTask.status !== 'Completed' && updatedTask.status !== 'Cancelled' && deadlineDate < now) {
    updatedTask.isOverdue = true;
  } else {
    updatedTask.isOverdue = false;
  }

  tasks[targetIndex] = updatedTask;
  saveTasks(tasks);
  return updatedTask;
}

/**
 * Deletes a task
 */
export function deleteCampaignTask(taskId) {
  const tasks = getStoredTasks();
  const filtered = tasks.filter(t => t.id !== taskId);
  saveTasks(filtered);
  return true;
}

// Helper to dispatch email notifications for volunteer tasks
export async function sendVolunteerTaskEmailNotification(payload) {
  try {
    if (typeof fetch !== 'undefined') {
      await fetch('/api/communication/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }
  } catch (err) {
    console.warn('[Volunteer Task Email Notification] Dispatch warning:', err.message);
  }
}

/**
 * Bulk updates status for multiple tasks and notifies assigned volunteers via email
 */
export function bulkUpdateTasksStatus(taskIds, newStatus, actingUser = 'Admin') {
  const tasks = getStoredTasks();
  const volunteers = getStoredVolunteers();
  const updatedTasks = tasks.map(t => {
    if (taskIds.includes(t.id)) {
      const prevStatus = t.status;
      const updated = {
        ...t,
        status: newStatus,
        history: [
          { timestamp: new Date().toISOString(), action: `Bulk updated status to ${newStatus}`, user: actingUser },
          ...(t.history || [])
        ]
      };

      // Automated email notification to volunteer when task status is updated via bulk action menu
      try {
        let volEmail = t.assigneeEmail || t.volunteerEmail || t.email;
        let volName = t.assignedToName || t.assignedTo || 'Campaign Volunteer';
        if (!volEmail && t.assignedToId) {
          const matchVol = volunteers.find(v => v.id === t.assignedToId);
          if (matchVol && matchVol.email) volEmail = matchVol.email;
        }
        if (!volEmail && volName) {
          const matchVol = volunteers.find(v => v.name?.toLowerCase() === volName?.toLowerCase());
          if (matchVol && matchVol.email) volEmail = matchVol.email;
        }
        // Fallback for demonstration/sandbox testing
        if (!volEmail && t.assignedToId) {
          volEmail = `${t.assignedToId}@volunteers.in`;
        }

        if (volEmail && volEmail.includes('@')) {
          sendVolunteerTaskEmailNotification({
            type: 'volunteer_task_status_update',
            email: volEmail,
            volunteerName: volName,
            taskTitle: t.title,
            taskStatus: newStatus,
            previousStatus: prevStatus,
            assignedScope: t.ward || t.assignedBooth || t.constituency || 'Ward Scope',
            deadline: t.deadline || 'Immediate',
            candidateName: t.candidateName || 'Campaign HQ',
            constituency: t.constituency || 'Constituency',
            actingUser: actingUser,
            updatedBy: actingUser
          });
        }
      } catch (notifyErr) {
        console.warn('Notice: Task status email notification failed:', notifyErr);
      }

      return updated;
    }
    return t;
  });
  saveTasks(updatedTasks);
  return updatedTasks;
}

/**
 * Helper to compute task telemetry & metrics
 */
export function getTaskTelemetry() {
  const tasks = getStoredTasks();
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === 'Completed').length;
  const inProgress = tasks.filter(t => t.status === 'In Progress').length;
  const underReview = tasks.filter(t => t.status === 'Under Review').length;
  const pending = tasks.filter(t => t.status === 'Pending').length;
  const overdue = tasks.filter(t => t.isOverdue || (t.status !== 'Completed' && t.status !== 'Cancelled' && new Date(t.deadline) < new Date())).length;
  
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  // By Action Type
  const byActionType = CAMPAIGN_ACTION_TYPES.map(type => {
    const matching = tasks.filter(t => t.actionType === type.id);
    const typeCompleted = matching.filter(t => t.status === 'Completed').length;
    const totalTargetUnits = matching.reduce((sum, t) => sum + (Number(t.targetMetric) || 0), 0);
    const totalDoneUnits = matching.reduce((sum, t) => sum + (Number(t.completedMetric) || 0), 0);

    return {
      ...type,
      totalTasks: matching.length,
      completedTasks: typeCompleted,
      activeTasks: matching.filter(t => t.status === 'In Progress' || t.status === 'Pending' || t.status === 'Under Review').length,
      totalTargetUnits,
      totalDoneUnits,
      unitCompletionRate: totalTargetUnits > 0 ? Math.round((totalDoneUnits / totalTargetUnits) * 100) : 0
    };
  });

  return {
    total,
    completed,
    inProgress,
    underReview,
    pending,
    overdue,
    completionRate,
    byActionType
  };
}
