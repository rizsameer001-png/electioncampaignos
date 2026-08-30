// src/data/volunteerDashboardData.js

export const INITIAL_VOLUNTEER_PROFILE = {
  id: 'vol-rahul-01',
  name: 'Rahul Kumar',
  shortName: 'Rahul',
  phone: '+91 98765 43210',
  email: 'rahul.kumar@campaign.in',
  role: 'Volunteer',
  status: 'Active',
  designation: 'Booth Field Volunteer & Canvasser',
  campaign: 'Delhi Assembly Election 2026',
  electionType: 'Assembly Election',
  constituency: 'Okhla Assembly Constituency',
  constituencyCode: 'AC-54',
  ward: 'Ward 188 (Zakir Nagar / Jamia)',
  wardNumber: '188',
  booth: 'Booth 128 (Govt Boys Sr Sec School)',
  boothNumber: '128',
  boothTeamSize: 18,
  joinedDate: '12 Jan 2026',
  currentLocation: 'Ward 188 • Near Booth 128',
  gpsStatus: 'Active & Geofenced',
  photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
  
  // Candidate Information
  candidate: {
    name: 'Aftab Ahmad',
    title: 'Candidate — Okhla AC',
    party: 'AAP',
    partyFullName: 'Aam Aadmi Party',
    partySymbol: '🧹',
    constituency: 'Okhla Assembly Constituency',
    slogan: 'Kaam Kiya Hai, Kaam Karenge',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    campaignSummary: 'Focused on world-class schools, mohalla clinics, 24x7 clean water supply, and modern road infrastructure in Okhla.'
  },

  // Direct Reporting Manager
  reportingManager: {
    name: 'Arif Ahmed',
    role: 'Booth Coordinator',
    phone: '+91 98711 22334',
    whatsapp: '+919871122334',
    email: 'arif.ahmed@campaign.in',
    location: 'Booth 128, Ward 188',
    reportsTo: 'Sameer Ali (Zone 4 Lead)',
    responsibleFor: 'Booth 128 (1,140 Voters, 18 Volunteers)',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&auto=format&fit=crop&q=80',
    availability: 'Available on Ground'
  },

  // Complete Operational & Leadership Hierarchy (Candidate to Volunteer)
  reportingHierarchy: [
    {
      level: 'CANDIDATE',
      levelNumber: 1,
      title: 'Assembly Candidate',
      name: 'Aftab Ahmad',
      role: 'Candidate',
      party: 'AAP',
      partySymbol: '🧹',
      location: 'Okhla AC',
      phone: '+91 98110 00001',
      responsibility: 'Overall Campaign Leadership & Constituency Vision',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200'
    },
    {
      level: 'CAMPAIGN MANAGER',
      levelNumber: 2,
      title: 'Chief Campaign Manager',
      name: 'Imran Khan',
      role: 'Campaign Manager',
      party: 'AAP',
      location: 'Okhla AC Central HQ',
      phone: '+91 98110 00002',
      responsibility: 'Constituency Operations, Resource Allocation & Strategy',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200'
    },
    {
      level: 'AREA / ZONE LEAD',
      levelNumber: 3,
      title: 'Zone 4 Manager',
      name: 'Sameer Ali',
      role: 'Zone Manager',
      location: 'Zone 4 (Wards 185-190)',
      phone: '+91 98110 00003',
      responsibility: 'Multi-Ward Coordination, Rally Logistics & Field Support',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&auto=format&fit=crop&q=80',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200'
    },
    {
      level: 'BOOTH COORDINATOR',
      levelNumber: 4,
      title: 'Booth 128 Coordinator',
      name: 'Arif Ahmed',
      role: 'Booth Coordinator',
      location: 'Booth 128 (Govt Boys Sr Sec School)',
      phone: '+91 98711 22334',
      whatsapp: '+919871122334',
      responsibility: 'Booth 128 Ground Operations & Direct Task Delegation',
      avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&auto=format&fit=crop&q=80',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      isDirectManager: true
    },
    {
      level: 'YOU — VOLUNTEER',
      levelNumber: 5,
      title: 'Field Volunteer',
      name: 'Rahul Kumar',
      role: 'Volunteer',
      location: 'Ward 188 / Booth 128',
      phone: '+91 98765 43210',
      responsibility: 'Voter Canvassing, Survey Execution & Ground Grievance Reporting',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
      badgeColor: 'bg-blue-600 text-white border-blue-700',
      isCurrent: true
    }
  ]
};

export const INITIAL_TODAY_TASKS = [
  {
    id: 'tsk-v-01',
    title: 'Door-to-Door Visit',
    location: 'Ward 42, Booth 128',
    time: 'Today, 5:00 PM',
    priority: 'High', // High Priority (Red)
    status: 'Pending', // Pending -> In Progress -> Completed
    category: 'Canvassing',
    description: 'Visit 45 residential homes in Streets 4 to 8. Share candidate manifesto pamphlet and note basic household sentiment.',
    targetHouseholds: 45,
    completedHouseholds: 18,
    proofRequired: true,
    photoProof: null,
    notes: '',
    completedAt: null
  },
  {
    id: 'tsk-v-02',
    title: 'Volunteer Meeting',
    location: 'Community Hall',
    time: 'Today, 7:00 PM',
    priority: 'Medium', // Medium Priority (Yellow)
    status: 'Pending',
    category: 'Meeting',
    description: 'Review day progress with Booth Coordinator Arif Ahmed and collect fresh printed materials for tomorrow.',
    targetHouseholds: null,
    completedHouseholds: null,
    proofRequired: false,
    photoProof: null,
    notes: '',
    completedAt: null
  },
  {
    id: 'tsk-v-03',
    title: 'Issue Collection',
    location: 'Booth 128',
    time: 'Today',
    priority: 'Normal', // Normal (Green)
    status: 'Pending',
    category: 'Grievance',
    description: 'Collect civic complaints regarding water pressure and drainage blockage from local shop owners.',
    targetHouseholds: 15,
    completedHouseholds: 6,
    proofRequired: true,
    photoProof: null,
    notes: '',
    completedAt: null
  },
  {
    id: 'tsk-v-04',
    title: 'Voter Slip Distribution',
    location: 'Booth 128 Block B',
    time: 'Tomorrow, 10:00 AM',
    priority: 'Normal',
    status: 'Pending',
    category: 'Logistics',
    description: 'Distribute official electoral voter information slips to registered families in Block B.',
    targetHouseholds: 60,
    completedHouseholds: 0,
    proofRequired: false,
    photoProof: null,
    notes: '',
    completedAt: null
  }
];

export const INITIAL_BOOTH_DETAILS = {
  number: '128',
  name: 'Govt Boys Senior Secondary School, Room 4',
  area: 'Ward 42 (Ward 188)',
  assignedVolunteers: 18,
  todayActivity: 12,
  surveysCompleted: 34,
  issuesReported: 6,
  totalVoters: 1140,
  maleVoters: 610,
  femaleVoters: 530,
  turnoutTarget: '82%',
  boothCoordinator: {
    name: 'Arif Ahmed',
    phone: '+91 98711 22334',
    role: 'Booth Coordinator'
  },
  address: 'Street No. 3, Near Jamia Metro Station, Okhla, New Delhi',
  teamMembers: [
    { id: 'tm-1', name: 'Arif Ahmed', role: 'Booth Coordinator', phone: '+91 98711 22334', status: 'On Duty' },
    { id: 'tm-2', name: 'Rahul Kumar (You)', role: 'Field Volunteer', phone: '+91 98765 43210', status: 'Active' },
    { id: 'tm-3', name: 'Faizan Sheikh', role: 'Canvassing Volunteer', phone: '+91 98112 34567', status: 'In Field' },
    { id: 'tm-4', name: 'Sana Malik', role: 'Survey Specialist', phone: '+91 98990 12345', status: 'In Field' },
    { id: 'tm-5', name: 'Zubair Ansari', role: 'Voter Slip Volunteer', phone: '+91 97110 56789', status: 'Active' },
    { id: 'tm-6', name: 'Neha Sharma', role: 'Digital & Telephony', phone: '+91 98733 44556', status: 'Available' }
  ]
};

export const INITIAL_SURVEYS = [
  {
    id: 'srv-01',
    title: 'Voter Feedback Survey',
    questionCount: 12,
    assignedCount: 20,
    completedCount: 7,
    status: 'In Progress',
    deadline: '22 Aug',
    description: 'Capture voter satisfaction regarding drinking water, mohalla clinics, schools, and overall voting inclination.',
    questions: [
      {
        id: 'q1',
        text: 'How satisfied are you with the local drinking water quality and supply?',
        options: ['Very Satisfied', 'Somewhat Satisfied', 'Neutral', 'Dissatisfied', 'Critical Issue']
      },
      {
        id: 'q2',
        text: 'What is the most urgent issue needing improvement in your ward?',
        options: ['Roads & Potholes', 'Drainage / Sewage', 'Drinking Water', 'Electricity Supply', 'Healthcare / Clinics', 'Schools / Education']
      },
      {
        id: 'q3',
        text: 'Have you received the candidate manifesto booklet in your home?',
        options: ['Yes, received and read', 'Received today', 'Not yet received']
      },
      {
        id: 'q4',
        text: 'How likely are you to vote for candidate Aftab Ahmad?',
        options: ['Strongly Inclined', 'Leaning Favorable', 'Undecided', 'Considering Others']
      }
    ]
  },
  {
    id: 'srv-02',
    title: 'Local Issues Survey',
    questionCount: 8,
    assignedCount: 15,
    completedCount: 4,
    status: 'In Progress',
    deadline: '22 Aug',
    description: 'Identify micro-civic problems per street in Ward 42 / 188 for targeted local resolution promises.',
    questions: [
      {
        id: 'q1',
        text: 'Select the primary civic problem in this street:',
        options: ['Road Damage / Potholes', 'Low Water Pressure', 'Overflowing Drain', 'Faulty Streetlights', 'Garbage Accumulation']
      },
      {
        id: 'q2',
        text: 'How long has this issue remained unresolved?',
        options: ['Less than 1 month', '1 to 6 months', 'Over 1 year', 'Several years']
      },
      {
        id: 'q3',
        text: 'Has the local municipal councillor visited this block recently?',
        options: ['Yes, recently', 'Only during elections', 'Never visited']
      }
    ]
  },
  {
    id: 'srv-03',
    title: 'Community Feedback',
    questionCount: 10,
    assignedCount: 10,
    completedCount: 0,
    status: 'Not Started',
    deadline: '25 Aug',
    description: 'Assess women safety perception, street lighting, community hall availability, and senior citizen aid.',
    questions: [
      {
        id: 'q1',
        text: 'Are streetlights working properly throughout this street after dark?',
        options: ['All working well', 'Partially working', 'Most are dark / broken']
      },
      {
        id: 'q2',
        text: 'Is there a requirement for women safety CCTV cameras in this lane?',
        options: ['Urgent requirement', 'Moderate requirement', 'Already covered']
      }
    ]
  }
];

export const ACTIVITY_TYPES = [
  { id: 'door-to-door', label: 'Door-to-Door Visit', icon: 'DoorClosed', color: 'text-blue-600 bg-blue-50 border-blue-200' },
  { id: 'booth-visit', label: 'Booth Visit', icon: 'MapPin', color: 'text-purple-600 bg-purple-50 border-purple-200' },
  { id: 'community-meeting', label: 'Community Meeting', icon: 'Handshake', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  { id: 'community-interaction', label: 'Community Interaction', icon: 'MessageSquare', color: 'text-amber-600 bg-amber-50 border-amber-200' },
  { id: 'issue-collection', label: 'Issue Collection', icon: 'AlertTriangle', color: 'text-rose-600 bg-rose-50 border-rose-200' },
  { id: 'volunteer-recruitment', label: 'Volunteer Recruitment', icon: 'Users', color: 'text-indigo-600 bg-indigo-50 border-indigo-200' },
  { id: 'event-attendance', label: 'Event Attendance', icon: 'Tent', color: 'text-teal-600 bg-teal-50 border-teal-200' }
];

export const INITIAL_FIELD_ACTIVITIES = [
  {
    id: 'act-01',
    type: 'Door-to-Door Visit',
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    location: 'Street 4, Ward 188 / Booth 128',
    notes: 'Visited 12 homes, distributed manifesto pamphlets. Very positive response regarding Mohalla Clinic.',
    photo: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=400&auto=format&fit=crop&q=80',
    gps: '28.5612° N, 77.2814° E',
    verified: true
  },
  {
    id: 'act-02',
    type: 'Issue Collection',
    timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
    location: 'Main Market Corner, Booth 128',
    notes: 'Logged complaint regarding low water pressure from shopkeepers and uploaded photo proof.',
    photo: null,
    gps: '28.5618° N, 77.2820° E',
    verified: true
  },
  {
    id: 'act-03',
    type: 'Booth Visit',
    timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
    location: 'Govt Boys Sr Sec School (Booth 128)',
    notes: 'Inspected booth entry gate, ramp access for elderly voters, and water cooler facility.',
    photo: 'https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?w=400&auto=format&fit=crop&q=80',
    gps: '28.5605° N, 77.2801° E',
    verified: true
  }
];

export const ISSUE_CATEGORIES = [
  'Road',
  'Water',
  'Electricity',
  'Drainage',
  'Employment',
  'Education',
  'Healthcare',
  'Transport',
  'Public Services',
  'Other'
];

export const INITIAL_VOLUNTEER_REPORTS = [
  {
    id: 'rep-01',
    title: 'Water Pressure Drop in Street 6',
    category: 'Water',
    date: '20 Aug',
    time: '10:30 AM',
    location: 'Street 6, Ward 188 (Booth 128)',
    priority: 'High',
    status: 'Under Review', // Submitted -> Under Review -> Assigned -> Resolved
    description: 'Residents report water pressure is extremely low between 6 AM and 8 AM during morning filling hours.',
    photo: 'https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?w=400&auto=format&fit=crop&q=80',
    assignedTo: 'Ward Water Engineer Cell',
    resolutionNote: null
  },
  {
    id: 'rep-02',
    title: 'Road Damage & Deep Potholes',
    category: 'Road',
    date: '19 Aug',
    time: '04:15 PM',
    location: 'Main Market Road, Near Booth 128',
    priority: 'Urgent',
    status: 'Resolved',
    description: 'Deep trench dug for cable line was left open without gravel filling. Pothole causing two-wheeler skids.',
    photo: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=400&auto=format&fit=crop&q=80',
    assignedTo: 'PWD Emergency Repair Unit',
    resolutionNote: 'Pothole patch repaired and leveled on 20 Aug afternoon.'
  },
  {
    id: 'rep-03',
    title: 'Streetlight Cable Fault',
    category: 'Electricity',
    date: '18 Aug',
    time: '08:00 PM',
    location: 'Street 4 Crossroad',
    priority: 'Medium',
    status: 'Assigned',
    description: 'Two streetlight poles are not functioning, causing pitch dark condition near the girls tuition center.',
    photo: null,
    assignedTo: 'BSES Local Maintenance Team',
    resolutionNote: null
  },
  {
    id: 'rep-04',
    title: 'Drainage Silt Overflow',
    category: 'Drainage',
    date: '16 Aug',
    time: '11:00 AM',
    location: 'Govt Boys Sr Sec School Outer Gate',
    priority: 'High',
    status: 'Resolved',
    description: 'Stormwater drain blocked by plastic waste and silt.',
    photo: null,
    assignedTo: 'MCD Sanitation Inspector',
    resolutionNote: 'Drain desilted and cleared on 17 Aug.'
  }
];

export const INITIAL_UPCOMING_EVENTS = [
  {
    id: 'evt-01',
    title: 'Community Meeting',
    date: '22 Aug',
    time: '5:00 PM',
    location: 'Booth 128, Govt Boys School Grounds',
    organizer: 'Arif Ahmed (Booth Lead)',
    description: 'Direct candidate address with Resident Welfare Association (RWA) and local elders.',
    rsvp: 'Attending',
    type: 'Community'
  },
  {
    id: 'evt-02',
    title: 'Volunteer Training Session',
    date: '24 Aug',
    time: '11:00 AM',
    location: 'Campaign Central Office, Main Okhla Road',
    organizer: 'Imran Khan (Campaign Manager)',
    description: 'EVM awareness guidelines, voter verification mobile app workflow, and booth day dos & donts.',
    rsvp: 'Invited',
    type: 'Training'
  },
  {
    id: 'evt-03',
    title: 'Youth Sports & Canvassing Rally',
    date: '26 Aug',
    time: '4:30 PM',
    location: 'Jamia Metro Ground Gate 2',
    organizer: 'Sameer Ali (Zone Lead)',
    description: 'Youth outreach rally focusing on sports infrastructure and education scholarships.',
    rsvp: 'Invited',
    type: 'Rally'
  }
];

export const INITIAL_VOLUNTEER_NOTIFICATIONS = [
  {
    id: 'notif-v-01',
    title: 'New task assigned',
    message: 'Door-to-door survey — Booth 128 (Streets 4 to 8)',
    time: '10 mins ago',
    type: 'task',
    isRead: false,
    priority: 'high'
  },
  {
    id: 'notif-v-02',
    title: 'Survey deadline approaching',
    message: 'Complete Local Issues Survey by 22 Aug.',
    time: '2 hours ago',
    type: 'survey',
    isRead: false,
    priority: 'medium'
  },
  {
    id: 'notif-v-03',
    title: 'Event reminder',
    message: 'Community meeting starts at 5 PM on 22 Aug at Booth 128.',
    time: 'Yesterday',
    type: 'event',
    isRead: true,
    priority: 'normal'
  }
];
