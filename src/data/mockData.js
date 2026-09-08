export const INITIAL_CONSTITUENCIES = [
  {
    id: 'c-1',
    name: 'Varanasi',
    state: 'Uttar Pradesh',
    population: 1850000,
    genderRatio: 908,
    literacyRate: 77.1,
    urbanPercent: 65,
    ruralPercent: 35,
    pastWinner: 'Narendra Modi',
    pastWinnerParty: 'BJP',
    victoryMarginVotes: 479505,
    victoryMarginPercent: 42.4,
    demographics: {
      youthPercentage: 38,
      seniorPercentage: 14,
      workingClassPercentage: 48,
      keyIssues: ['Ganga Ghat Cleanliness & Tourism', 'Handloom & Silk Traders Welfare', 'Traffic & Urban Infrastructure', 'Youth Employment'],
      majorCommunities: [
        { name: 'OBC (Yadav/Kurmi/Other)', percentage: 32 },
        { name: 'General (Brahmin/Bania/Thakur)', percentage: 28 },
        { name: 'Muslim', percentage: 20 },
        { name: 'SC/ST', percentage: 15 },
        { name: 'Others', percentage: 5 }
      ]
    },
    totalBooths: 1850,
    voterCount: 1580000
  },
  {
    id: 'c-2',
    name: 'South Delhi',
    state: 'Delhi',
    population: 1620000,
    genderRatio: 885,
    literacyRate: 86.8,
    urbanPercent: 92,
    ruralPercent: 8,
    pastWinner: 'Ramvir Singh Bidhuri',
    pastWinnerParty: 'BJP',
    victoryMarginVotes: 124333,
    victoryMarginPercent: 11.2,
    demographics: {
      youthPercentage: 42,
      seniorPercentage: 12,
      workingClassPercentage: 46,
      keyIssues: ['Water Supply & Sewerage', 'Air Quality & Green Cover', 'Parking & Traffic Congestion', 'Unauthorized Colony Regularization'],
      majorCommunities: [
        { name: 'Middle & Upper Income Professionals', percentage: 40 },
        { name: 'Unorganized Sector & Migrant Workers', percentage: 30 },
        { name: 'Punjabi & Baniya', percentage: 18 },
        { name: 'Others', percentage: 12 }
      ]
    },
    totalBooths: 1420,
    voterCount: 1350000
  },
  {
    id: 'c-3',
    name: 'Bangalore South',
    state: 'Karnataka',
    population: 2100000,
    genderRatio: 945,
    literacyRate: 89.2,
    urbanPercent: 98,
    ruralPercent: 2,
    pastWinner: 'Tejasvi Surya',
    pastWinnerParty: 'BJP',
    victoryMarginVotes: 277083,
    victoryMarginPercent: 22.8,
    demographics: {
      youthPercentage: 45,
      seniorPercentage: 15,
      workingClassPercentage: 40,
      keyIssues: ['Namma Metro Connectivity', 'IT Industry & Startup Ecosystem', 'Potholes & Road Safety', 'Cauvery Water Distribution'],
      majorCommunities: [
        { name: 'Brahmin & Upper Caste', percentage: 30 },
        { name: 'Vokkaliga', percentage: 22 },
        { name: 'Lingayat', percentage: 15 },
        { name: 'IT Professionals & Migrants', percentage: 23 },
        { name: 'Others', percentage: 10 }
      ]
    },
    totalBooths: 1980,
    voterCount: 1720000
  },
  {
    id: 'c-4',
    name: 'Baramati',
    state: 'Maharashtra',
    population: 1780000,
    genderRatio: 922,
    literacyRate: 82.5,
    urbanPercent: 32,
    ruralPercent: 68,
    pastWinner: 'Supriya Sule',
    pastWinnerParty: 'NCP (SP)',
    victoryMarginVotes: 158333,
    victoryMarginPercent: 13.5,
    demographics: {
      youthPercentage: 36,
      seniorPercentage: 16,
      workingClassPercentage: 48,
      keyIssues: ['Sugarcane Farmers MSP & Irrigation', 'Cooperative Bank Credit Access', 'Agro-processing Units', 'Rural Road Connectivity'],
      majorCommunities: [
        { name: 'Maratha', percentage: 42 },
        { name: 'Dhangar / OBC', percentage: 24 },
        { name: 'Dalit (SC/ST)', percentage: 18 },
        { name: 'Others', percentage: 16 }
      ]
    },
    totalBooths: 1650,
    voterCount: 1480000
  },
  {
    id: 'c-5',
    name: 'Wayanad',
    state: 'Kerala',
    population: 1350000,
    genderRatio: 1035,
    literacyRate: 93.8,
    urbanPercent: 18,
    ruralPercent: 82,
    pastWinner: 'Priyanka Gandhi Vadra',
    pastWinnerParty: 'INC',
    victoryMarginVotes: 410931,
    victoryMarginPercent: 44.2,
    demographics: {
      youthPercentage: 35,
      seniorPercentage: 18,
      workingClassPercentage: 47,
      keyIssues: ['Human-Wildlife Conflict', 'Coffee & Tea Plantation Workers Pay', 'Night Traffic Restriction on NH766', 'Eco-Sensitive Zone Restrictions'],
      majorCommunities: [
        { name: 'Muslim', percentage: 41 },
        { name: 'Hindu (Ezhava/Nair/Tribal)', percentage: 38 },
        { name: 'Christian', percentage: 21 }
      ]
    },
    totalBooths: 1210,
    voterCount: 1080000
  }
];

export const INITIAL_USERS = [
  {
    id: 'usr-superadmin',
    name: 'Super Admin HQ',
    email: 'superadmin@aielection.in',
    password: 'Password@123',
    phone: '+919876543210',
    role: 'super_admin',
    status: 'active',
    emailVerified: true,
    phoneVerified: true,
    createdAt: '2026-01-01T00:00:00Z'
  },
  {
    id: 'usr-admin1',
    name: 'Rajesh Sharma (Admin)',
    email: 'admin@aielection.in',
    password: 'Password@123',
    phone: '+919876543211',
    role: 'admin',
    status: 'active',
    state: 'Uttar Pradesh',
    emailVerified: true,
    phoneVerified: true,
    createdAt: '2026-01-15T00:00:00Z'
  },
  {
    id: 'usr-cand1',
    name: 'Dr. Ananya Verma',
    email: 'ananya.verma@campaign.in',
    password: 'Password@123',
    phone: '+919811223344',
    role: 'candidate',
    status: 'active',
    state: 'Uttar Pradesh',
    constituencyId: 'c-1',
    constituencyName: 'Varanasi',
    party: 'Independent / Progressive Front',
    profilePhotoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
    socialLinks: {
      twitter: '@AnanyaV_VNS',
      facebook: 'AnanyaVermaOfficial',
      instagram: '@ananya_for_vns'
    },
    emailVerified: true,
    phoneVerified: true,
    createdAt: '2026-02-01T10:00:00Z'
  },
  {
    id: 'usr-cand-aftab',
    name: 'Aftab Sayyed (A syed)',
    email: 'aftabsyyed007@gmail.com',
    password: 'Password@123',
    phone: '+919876543210',
    role: 'candidate',
    status: 'active',
    state: 'Delhi NCT',
    constituencyId: 'ac-dl-okhla-54',
    constituencyName: 'Okhla Assembly Constituency',
    party: 'Aam Aadmi Party (AAP) / Progressive Front',
    profilePhotoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    socialLinks: {
      twitter: '@Asyed_Official',
      facebook: 'AsyedOfficial',
      instagram: '@a_syed_campaign'
    },
    emailVerified: true,
    phoneVerified: true,
    createdAt: '2026-02-02T10:00:00Z'
  },
  {
    id: 'usr-cand2',
    name: 'Dr. Rajesh Sharma',
    email: 'rajesh.sharma@campaign.in',
    password: 'Password@123',
    phone: '+919811223355',
    role: 'candidate',
    status: 'active',
    state: 'Uttar Pradesh',
    constituencyId: 'c-2',
    constituencyName: 'Lucknow Central',
    party: 'Samajwadi Party',
    emailVerified: true,
    phoneVerified: true,
    createdAt: '2026-02-05T10:00:00Z'
  },
  {
    id: 'usr-vol1',
    name: 'Rahul Kumar',
    email: 'rahul.kumar@campaign.in',
    password: 'Password@123',
    phone: '+919876543210',
    role: 'volunteer',
    designation: 'Booth Field Volunteer & Canvasser',
    status: 'active',
    state: 'Delhi NCT',
    constituencyId: 'c-128',
    constituencyName: 'Okhla Assembly Constituency',
    ward: 'Ward 188 (Zakir Nagar / Jamia)',
    booth: 'Booth 128 (Govt Boys Sr Sec School)',
    candidateId: 'usr-cand1',
    profilePhotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    emailVerified: true,
    phoneVerified: true,
    createdAt: '2026-02-10T11:00:00Z'
  },
  {
    id: 'usr-vol2',
    name: 'Aarav Patel',
    email: 'aarav.vns@volunteers.in',
    password: 'Password@123',
    phone: '+919876543219',
    role: 'volunteer',
    designation: 'Field Canvasser & Polling Agent',
    status: 'active',
    state: 'Uttar Pradesh',
    constituencyId: 'c-1',
    constituencyName: 'Varanasi',
    candidateId: 'usr-cand1',
    profilePhotoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    emailVerified: true,
    phoneVerified: true,
    createdAt: '2026-02-12T11:00:00Z'
  },
  {
    id: 'usr-cm1',
    name: 'Vikram Singh',
    email: 'rahul.manager@campaign.in',
    password: 'Password@123',
    phone: '+919876543222',
    role: 'campaign_manager',
    designation: 'Ground Operations & Strategy Manager',
    status: 'active',
    state: 'Uttar Pradesh',
    constituencyId: 'c-1',
    constituencyName: 'Varanasi',
    candidateId: 'usr-cand1',
    emailVerified: true,
    phoneVerified: true,
    createdAt: '2026-02-14T11:00:00Z'
  }
];

export const INITIAL_READINESS_REPORT = {
  id: 'rep-001',
  userId: 'usr-cand1',
  inputId: 'inp-001',
  overallScore: 78,
  organizationScore: 82,
  digitalScore: 74,
  resourcesScore: 68,
  voterScore: 85,
  visibilityScore: 80,
  strengths: [
    'Strong booth-level volunteer coverage (82% booths covered)',
    'High positive sentiment among youth voters in urban areas',
    'Clear manifesto localized to handloom and heritage worker concerns',
    'Established digital presence with active social engagement'
  ],
  weaknesses: [
    'Limited budget allocation for traditional hoarding and regional print media',
    'Low volunteer check-in rate in outer rural ward clusters',
    'Lack of dedicated opposition response cell for rapid rebuttal'
  ],
  recommendations: [
    'Deploy targeted WhatsApp broadcast campaign for rural ward booths 110-145.',
    'Increase ground rally frequency in weaver-heavy clusters during morning hours.',
    'Initiate door-to-door survey on youth employment & skill development incentives.',
    'Set up automated opposition tracker alerts to quickly counter smear posts.'
  ],
  createdAt: '2026-08-01T14:30:00Z'
};

export const INITIAL_CAMPAIGN_METRICS = {
  id: 'met-001',
  userId: 'usr-cand1',
  volunteersActive: 342,
  boothsCoveredPercent: 81.5,
  sentimentScore: 42,
  surveyCount: 4280,
  socialReach: 185000,
  fundsUtilizedPercent: 64.2,
  metricDate: '2026-08-05',
  trendIndicators: {
    volunteersChange: 12.4,
    boothsChange: 5.2,
    sentimentChange: 8.1
  }
};

export const INITIAL_VOLUNTEERS = [
  {
    id: 'vol-1',
    userId: 'usr-vol1',
    candidateId: 'usr-cand1',
    name: 'Rahul Kumar',
    phone: '+91 98765 43210',
    email: 'rahul.kumar@campaign.in',
    address: 'Ward 188 (Zakir Nagar / Jamia), New Delhi',
    assignedBooth: 'Booth 128 (Govt Boys Sr Sec School)',
    status: 'active',
    joinedAt: '2026-01-12',
    tasksCompleted: 28,
    attendanceRate: 98
  },
  {
    id: 'vol-2',
    userId: 'usr-vol2',
    candidateId: 'usr-cand1',
    name: 'Priya Sharma',
    phone: '+91 98765 12345',
    email: 'priya.s@volunteers.in',
    address: 'Assi Ghat Road, Varanasi',
    assignedBooth: 'Booth #88 (Assi Inter College)',
    status: 'active',
    joinedAt: '2026-03-05',
    tasksCompleted: 24,
    attendanceRate: 98
  },
  {
    id: 'vol-3',
    userId: 'usr-vol3',
    candidateId: 'usr-cand1',
    name: 'Mohd. Salim',
    phone: '+91 91234 56789',
    email: 'salim.weaver@volunteers.in',
    address: 'Madanpura, Varanasi',
    assignedBooth: 'Booth #142 (Madanpura Primary Center)',
    status: 'active',
    joinedAt: '2026-03-12',
    tasksCompleted: 15,
    attendanceRate: 88
  },
  {
    id: 'vol-4',
    userId: 'usr-vol4',
    candidateId: 'usr-cand1',
    name: 'Vikram Singh',
    phone: '+91 94150 99887',
    email: 'vikram.singh@volunteers.in',
    address: 'Lanka Crossing, Varanasi',
    assignedBooth: 'Booth #72 (BHU Gate South)',
    status: 'active',
    joinedAt: '2026-03-20',
    tasksCompleted: 21,
    attendanceRate: 92
  }
];

export const INITIAL_TASKS = [
  {
    id: 'tsk-101',
    candidateId: 'usr-cand1',
    volunteerId: 'vol-1',
    assignedBooth: 'Booth #104',
    title: 'Door-to-Door Pamphlet Distribution',
    description: 'Distribute handloom worker welfare pamphlets in Godowlia Ward 12 households.',
    priority: 'High',
    status: 'Completed',
    dueDate: '2026-08-04T18:00:00Z',
    completionNotes: 'Covered 140 households. High enthusiasm among shop owners.',
    createdAt: '2026-08-02T09:00:00Z'
  },
  {
    id: 'tsk-102',
    candidateId: 'usr-cand1',
    volunteerId: 'vol-2',
    assignedBooth: 'Booth #88',
    title: 'Youth Voter Registration Verification',
    description: 'Verify 50 new voter applications submitted from BHU campus hostel block.',
    priority: 'High',
    status: 'In Progress',
    dueDate: '2026-08-06T17:00:00Z',
    createdAt: '2026-08-03T10:00:00Z'
  },
  {
    id: 'tsk-103',
    candidateId: 'usr-cand1',
    volunteerId: 'vol-3',
    assignedBooth: 'Booth #142',
    title: 'Corner Meeting Setup at Madanpura',
    description: 'Arrange sound system, 100 chairs, and banners for candidate evening address.',
    priority: 'Medium',
    status: 'Pending',
    dueDate: '2026-08-07T16:00:00Z',
    createdAt: '2026-08-04T11:00:00Z'
  }
];

export const INITIAL_SERVICES = [
  {
    id: 'srv-1',
    title: 'AI Election Campaign Strategy Engine',
    description: 'End-to-end data-backed campaign planning leveraging LLM demographic profiling and budget optimization.',
    category: 'Campaign Strategy',
    features: ['Week-by-week tactical roadmaps', 'Dynamic budget allocation', 'Voter demographic targeting', 'Strengths & weaknesses analysis'],
    priceInfo: '₹49,999 / campaign',
    isActive: true
  },
  {
    id: 'srv-2',
    title: 'Digital Campaign & Social AI Suite',
    description: 'Generates Hindi, English & Hinglish social posts, WhatsApp broadcasts, speeches, and AI manifestos instantly.',
    category: 'Digital Campaigning',
    features: ['Multi-lingual AI speech generator', 'Manifesto builder', 'Social media post & hashtag creator', 'A/B content variants'],
    priceInfo: '₹29,999 / month',
    isActive: true
  },
  {
    id: 'srv-3',
    title: 'Booth-Level Ground Volunteer Management',
    description: 'GPS-enabled volunteer check-ins, booth mapping, real-time rally crowd estimation, and task tracking.',
    category: 'Ground Operations',
    features: ['Booth coverage heatmaps', 'Volunteer task assignment & tracking', 'Attendance & geotagged reporting', 'Offline Excel export'],
    priceInfo: '₹39,999 / campaign',
    isActive: true
  },
  {
    id: 'srv-4',
    title: 'Political Sentiment & Opposition Tracker',
    description: 'AI-powered social media sentiment monitoring, voter feedback telemetry, and opponent strategy intelligence.',
    category: 'Political Intelligence',
    features: ['Real-time sentiment score (-100 to +100)', 'Opponent claim rebuttal alerts', 'Survey data ingestion', 'Custom executive reports'],
    priceInfo: '₹59,999 / campaign',
    isActive: true
  }
];

export const INITIAL_LEADS = [
  {
    id: 'ld-1',
    name: 'Siddharth Rao',
    email: 'siddharth.rao@politico.in',
    phone: '+91 98200 11223',
    source: 'Public Services Page',
    serviceInterest: 'AI Election Campaign Strategy Engine',
    message: 'Preparing for upcoming State Assembly elections in Maharashtra. Need complete digital and ground deployment.',
    status: 'New',
    createdAt: '2026-08-04T12:00:00Z'
  },
  {
    id: 'ld-2',
    name: 'Kavita Chawla',
    email: 'kavita.c@campaignlead.org',
    phone: '+91 97111 88990',
    source: 'Contact Form',
    serviceInterest: 'Booth-Level Ground Volunteer Management',
    message: 'Looking to manage 1,200 booth workers across South Delhi constituency.',
    status: 'Contacted',
    assignedTo: 'Rajesh Sharma (Admin)',
    notes: 'Called candidate office. Scheduled demo for Thursday 3 PM.',
    createdAt: '2026-08-03T15:30:00Z'
  }
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    userId: 'usr-cand1',
    type: 'success',
    title: 'Readiness Score Updated',
    message: 'Your overall election readiness score reached 78/100 following booth volunteer additions.',
    isRead: false,
    createdAt: '2026-08-05T09:00:00Z'
  },
  {
    id: 'notif-2',
    userId: 'usr-cand1',
    type: 'info',
    title: 'New Volunteer Check-in',
    message: 'Priya Sharma checked into Booth #88 (Assi Inter College).',
    isRead: false,
    createdAt: '2026-08-05T10:15:00Z'
  },
  {
    id: 'notif-3',
    userId: 'usr-cand1',
    type: 'warning',
    title: 'Booth Coverage Alert',
    message: 'Ward 18 outer booths are currently below 50% volunteer assignment.',
    isRead: true,
    createdAt: '2026-08-04T16:20:00Z'
  }
];

export const INITIAL_AI_LOGS = [
  {
    id: 'ailog-1',
    userId: 'usr-cand1',
    userName: 'Dr. Ananya Verma',
    toolType: 'speech',
    inputTokens: 320,
    outputTokens: 850,
    costInr: 4.85,
    status: 'success',
    createdAt: '2026-08-05T11:20:00Z'
  },
  {
    id: 'ailog-2',
    userId: 'usr-cand1',
    userName: 'Dr. Ananya Verma',
    toolType: 'campaign_plan',
    inputTokens: 540,
    outputTokens: 1420,
    costInr: 9.12,
    status: 'success',
    createdAt: '2026-08-05T10:05:00Z'
  }
];
