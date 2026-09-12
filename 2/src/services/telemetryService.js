/**
 * Field Telemetry & Geospatial Intelligence Service
 * Powers D3.js heatmap visualization of voter interactions and volunteer activity.
 */

// Key Wards & Centroids across Varanasi Parliamentary Constituency
export const VARANASI_WARDS_TELEMETRY = [
  {
    id: 'ward-14',
    code: 'W-14',
    name: 'Dashaswamedh Ghat',
    category: 'High-Activity Zone',
    tier: 'hotspot',
    totalVoters: 18450,
    contactedVoters: 14220,
    coverageRate: 77.1,
    supporterCount: 9650,
    undecidedCount: 3100,
    oppositionCount: 1470,
    supportRate: 67.8,
    activeVolunteers: 18,
    doorsKnocked: 6420,
    callsMade: 7800,
    lastInteractionTime: '4 mins ago',
    engagementScore: 92, // 0 - 100
    topIssues: ['⚡ Power Subsidies', '🚰 Ghat Cleanliness', '🧵 Handloom Relief'],
    svgBounds: [
      [320, 240], [390, 230], [420, 290], [370, 340], [310, 310]
    ],
    centroid: [362, 282],
    geoCoords: [25.3076, 83.0107],
    colorDensity: '#10b981',
    status: 'Optimal Engagement'
  },
  {
    id: 'ward-12',
    code: 'W-12',
    name: 'Godowlia Market',
    category: 'High-Activity Zone',
    tier: 'hotspot',
    totalVoters: 16200,
    contactedVoters: 12480,
    coverageRate: 77.0,
    supporterCount: 7890,
    undecidedCount: 3340,
    oppositionCount: 1250,
    supportRate: 63.2,
    activeVolunteers: 15,
    doorsKnocked: 5120,
    callsMade: 7360,
    lastInteractionTime: '1 min ago',
    engagementScore: 89,
    topIssues: ['🛒 Trader GST', '🛣️ Parking & Traffic', '💼 Youth Jobs'],
    svgBounds: [
      [270, 210], [330, 210], [350, 270], [290, 280], [250, 240]
    ],
    centroid: [298, 242],
    geoCoords: [25.3121, 83.0044],
    colorDensity: '#059669',
    status: 'Optimal Engagement'
  },
  {
    id: 'ward-5',
    code: 'W-05',
    name: 'Assi Ghat & BHU North',
    category: 'High-Activity Zone',
    tier: 'hotspot',
    totalVoters: 21300,
    contactedVoters: 16400,
    coverageRate: 77.0,
    supporterCount: 10820,
    undecidedCount: 3950,
    oppositionCount: 1630,
    supportRate: 66.0,
    activeVolunteers: 22,
    doorsKnocked: 7890,
    callsMade: 8510,
    lastInteractionTime: '8 mins ago',
    engagementScore: 94,
    topIssues: ['🎓 Higher Ed & Exam Reforms', '🏥 Trauma Center Access', '🌿 Riverfront Greenery'],
    svgBounds: [
      [350, 360], [430, 340], [460, 420], [390, 470], [330, 420]
    ],
    centroid: [392, 402],
    geoCoords: [25.2917, 82.9995],
    colorDensity: '#10b981',
    status: 'Optimal Engagement'
  },
  {
    id: 'ward-21',
    code: 'W-21',
    name: 'Madanpura Artisan Quarters',
    category: 'High-Activity Zone',
    tier: 'hotspot',
    totalVoters: 19800,
    contactedVoters: 15200,
    coverageRate: 76.8,
    supporterCount: 11200,
    undecidedCount: 2800,
    oppositionCount: 1200,
    supportRate: 73.7,
    activeVolunteers: 19,
    doorsKnocked: 6800,
    callsMade: 8400,
    lastInteractionTime: '6 mins ago',
    engagementScore: 91,
    topIssues: ['🧵 Silk Raw Material Subsidy', '⚡ Powerloom Slab', '🏥 Healthcare Clinics'],
    svgBounds: [
      [230, 270], [290, 270], [300, 340], [240, 350], [210, 300]
    ],
    centroid: [254, 306],
    geoCoords: [25.3050, 83.0010],
    colorDensity: '#047857',
    status: 'Stronghold Secured'
  },
  {
    id: 'ward-9',
    code: 'W-09',
    name: 'Sigra Sports & Vidyapeeth',
    category: 'Moderate Engagement',
    tier: 'moderate',
    totalVoters: 17500,
    contactedVoters: 9800,
    coverageRate: 56.0,
    supporterCount: 5400,
    undecidedCount: 3200,
    oppositionCount: 1200,
    supportRate: 55.1,
    activeVolunteers: 10,
    doorsKnocked: 3900,
    callsMade: 5900,
    lastInteractionTime: '19 mins ago',
    engagementScore: 68,
    topIssues: ['🏟️ Sports Complex Infrastructure', '🛣️ Road Widening', '🚰 Drainage Monsoons'],
    svgBounds: [
      [180, 190], [260, 180], [270, 250], [200, 260], [160, 220]
    ],
    centroid: [214, 220],
    geoCoords: [25.3195, 82.9868],
    colorDensity: '#f59e0b',
    status: 'Needs Follow-up'
  },
  {
    id: 'ward-8',
    code: 'W-08',
    name: 'Lanka Chowk & BHU Gate',
    category: 'Moderate Engagement',
    tier: 'moderate',
    totalVoters: 22400,
    contactedVoters: 12100,
    coverageRate: 54.0,
    supporterCount: 6800,
    undecidedCount: 3900,
    oppositionCount: 1400,
    supportRate: 56.2,
    activeVolunteers: 12,
    doorsKnocked: 4800,
    callsMade: 7300,
    lastInteractionTime: '12 mins ago',
    engagementScore: 71,
    topIssues: ['💼 Student Internships', '🛡️ Hostels Safety', '🚰 Drinking Water ROs'],
    svgBounds: [
      [270, 370], [340, 360], [360, 440], [290, 460], [250, 410]
    ],
    centroid: [302, 408],
    geoCoords: [25.2815, 82.9964],
    colorDensity: '#f59e0b',
    status: 'Canvassing Underway'
  },
  {
    id: 'ward-22',
    code: 'W-22',
    name: 'Bhelupur Residential Colony',
    category: 'Moderate Engagement',
    tier: 'moderate',
    totalVoters: 15600,
    contactedVoters: 9300,
    coverageRate: 59.6,
    supporterCount: 5200,
    undecidedCount: 2900,
    oppositionCount: 1200,
    supportRate: 55.9,
    activeVolunteers: 11,
    doorsKnocked: 4100,
    callsMade: 5200,
    lastInteractionTime: '15 mins ago',
    engagementScore: 74,
    topIssues: ['👴 Senior Citizen Park Facilities', '🛣️ Street Lighting', '🚰 Water Pressure'],
    svgBounds: [
      [220, 330], [280, 330], [290, 390], [230, 400], [200, 360]
    ],
    centroid: [244, 362],
    geoCoords: [25.2980, 82.9920],
    colorDensity: '#eab308',
    status: 'Active Canvass'
  },
  {
    id: 'ward-18',
    code: 'W-18',
    name: 'Kashi Vishwanath Corridor',
    category: 'Moderate Engagement',
    tier: 'moderate',
    totalVoters: 14200,
    contactedVoters: 8400,
    coverageRate: 59.1,
    supporterCount: 5100,
    undecidedCount: 2200,
    oppositionCount: 1100,
    supportRate: 60.7,
    activeVolunteers: 9,
    doorsKnocked: 3400,
    callsMade: 5000,
    lastInteractionTime: '23 mins ago',
    engagementScore: 73,
    topIssues: ['🏛️ Pilgrim Crowd Flow', '🛒 Local Vendor Permits', '🚯 Waste Segregation'],
    svgBounds: [
      [340, 160], [420, 150], [440, 220], [370, 230], [330, 190]
    ],
    centroid: [380, 190],
    geoCoords: [25.3109, 83.0105],
    colorDensity: '#eab308',
    status: 'Active Outreach'
  },
  {
    id: 'ward-10',
    code: 'W-10',
    name: 'Cantt Station & Nadesar',
    category: 'Low-Engagement Coldspot',
    tier: 'coldspot',
    totalVoters: 24500,
    contactedVoters: 5800,
    coverageRate: 23.7,
    supporterCount: 2600,
    undecidedCount: 2400,
    oppositionCount: 800,
    supportRate: 44.8,
    activeVolunteers: 4,
    doorsKnocked: 1800,
    callsMade: 4000,
    lastInteractionTime: '2 hrs ago',
    engagementScore: 32, // Critical Low
    topIssues: ['🛣️ Flyover Congestion', '💼 Railway Vendor Licenses', '🏥 Night Dispensaries'],
    svgBounds: [
      [140, 100], [240, 90], [260, 170], [170, 180], [120, 140]
    ],
    centroid: [186, 136],
    geoCoords: [25.3282, 82.9862],
    colorDensity: '#ef4444',
    status: 'CRITICAL: Low Coverage (<25%)'
  },
  {
    id: 'ward-15',
    code: 'W-15',
    name: 'Shivpur Industrial Perimeter',
    category: 'Low-Engagement Coldspot',
    tier: 'coldspot',
    totalVoters: 28900,
    contactedVoters: 6400,
    coverageRate: 22.1,
    supporterCount: 2700,
    undecidedCount: 2500,
    oppositionCount: 1200,
    supportRate: 42.2,
    activeVolunteers: 3,
    doorsKnocked: 2100,
    callsMade: 4300,
    lastInteractionTime: '3 hrs ago',
    engagementScore: 28,
    topIssues: ['🏭 Factory Minimum Wages', '🚰 Industrial Effluent Treatment', '🚌 Transport Buses'],
    svgBounds: [
      [80, 30], [190, 20], [210, 100], [110, 110], [60, 60]
    ],
    centroid: [130, 64],
    geoCoords: [25.3560, 82.9730],
    colorDensity: '#dc2626',
    status: 'CRITICAL: Severe Deficit'
  },
  {
    id: 'ward-3',
    code: 'W-03',
    name: 'Sarnath Peripheral Zone',
    category: 'Low-Engagement Coldspot',
    tier: 'coldspot',
    totalVoters: 20100,
    contactedVoters: 4900,
    coverageRate: 24.3,
    supporterCount: 2200,
    undecidedCount: 2100,
    oppositionCount: 600,
    supportRate: 44.9,
    activeVolunteers: 4,
    doorsKnocked: 1600,
    callsMade: 3300,
    lastInteractionTime: '1 hr ago',
    engagementScore: 35,
    topIssues: ['🌾 Rural Canal Irrigation', '🛣️ Tourist Road Repairs', '⚡ Farm Feeder Power'],
    svgBounds: [
      [270, 30], [390, 20], [420, 120], [320, 130], [250, 70]
    ],
    centroid: [330, 74],
    geoCoords: [25.3716, 83.0250],
    colorDensity: '#ef4444',
    status: 'CRITICAL: Volunteer Shortage'
  },
  {
    id: 'ward-17',
    code: 'W-17',
    name: 'Thatheri Bazaar & Chowk',
    category: 'Moderate Engagement',
    tier: 'moderate',
    totalVoters: 13800,
    contactedVoters: 8100,
    coverageRate: 58.7,
    supporterCount: 4700,
    undecidedCount: 2400,
    oppositionCount: 1000,
    supportRate: 58.0,
    activeVolunteers: 8,
    doorsKnocked: 3200,
    callsMade: 4900,
    lastInteractionTime: '35 mins ago',
    engagementScore: 72,
    topIssues: ['🛒 Utensil Artisan Subsidies', '🔥 Fire Safety in Alleys', '🛣️ Heritage Facade'],
    svgBounds: [
      [290, 130], [360, 120], [380, 190], [310, 200], [270, 160]
    ],
    centroid: [322, 160],
    geoCoords: [25.3140, 83.0070],
    colorDensity: '#eab308',
    status: 'Regular Routine'
  }
];

// Critical Polling Booth Points with GPS Coordinates and Status
export const BOOTH_NODES_TELEMETRY = [
  {
    id: 'BTH-101',
    name: 'Booth #101 (Godowlia Primary School)',
    wardId: 'ward-12',
    wardName: 'Godowlia Market',
    x: 295,
    y: 245,
    registeredVoters: 1420,
    contactedVoters: 1180,
    coveragePct: 83.1,
    supporterPct: 69.4,
    status: 'High Activity',
    isCritical: true,
    reason: 'Key Commercial Hub & 8% Margin in 2022',
    assignedVolunteers: ['Aarav Kumar', 'Ramesh Chandra', 'Kavita Mishra'],
    todayCheckIns: 42,
    lastInteraction: '3 mins ago'
  },
  {
    id: 'BTH-102',
    name: 'Booth #102 (BHU South Gate)',
    wardId: 'ward-5',
    wardName: 'Assi Ghat & BHU North',
    x: 400,
    y: 395,
    registeredVoters: 1850,
    contactedVoters: 1520,
    coveragePct: 82.2,
    supporterPct: 71.0,
    status: 'High Activity',
    isCritical: true,
    reason: 'Student & Youth Demographic Concentration',
    assignedVolunteers: ['Vikram Singh', 'Ananya Gupta', 'Deepak Ray'],
    todayCheckIns: 56,
    lastInteraction: '1 min ago'
  },
  {
    id: 'BTH-104',
    name: 'Booth #104 (Godowlia Girls School)',
    wardId: 'ward-12',
    wardName: 'Godowlia Market',
    x: 320,
    y: 230,
    registeredVoters: 1100,
    contactedVoters: 890,
    coveragePct: 80.9,
    supporterPct: 64.0,
    status: 'High Activity',
    isCritical: false,
    reason: 'Standard Polling Center',
    assignedVolunteers: ['Meena Sen', 'Rohan Das'],
    todayCheckIns: 29,
    lastInteraction: '14 mins ago'
  },
  {
    id: 'BTH-108',
    name: 'Booth #108 (Assi Inter College)',
    wardId: 'ward-5',
    wardName: 'Assi Ghat & BHU North',
    x: 380,
    y: 420,
    registeredVoters: 1650,
    contactedVoters: 1390,
    coveragePct: 84.2,
    supporterPct: 72.5,
    status: 'High Activity',
    isCritical: false,
    reason: 'Core Supporter Stronghold',
    assignedVolunteers: ['Priya Sharma', 'Neha Srivastava'],
    todayCheckIns: 38,
    lastInteraction: '9 mins ago'
  },
  {
    id: 'BTH-110',
    name: 'Booth #110 (Ghat Sanskrit School)',
    wardId: 'ward-14',
    wardName: 'Dashaswamedh Ghat',
    x: 355,
    y: 280,
    registeredVoters: 1280,
    contactedVoters: 1040,
    coveragePct: 81.3,
    supporterPct: 68.0,
    status: 'High Activity',
    isCritical: false,
    reason: 'Heritage Corridor',
    assignedVolunteers: ['Sunita Devi', 'Manish Yadav'],
    todayCheckIns: 31,
    lastInteraction: '6 mins ago'
  },
  {
    id: 'BTH-112',
    name: 'Booth #112 (Madanpura Primary Center)',
    wardId: 'ward-21',
    wardName: 'Madanpura Artisan Quarters',
    x: 250,
    y: 310,
    registeredVoters: 1980,
    contactedVoters: 1560,
    coveragePct: 78.8,
    supporterPct: 74.0,
    status: 'High Activity',
    isCritical: true,
    reason: 'Artisan & Minority Community Swing Point',
    assignedVolunteers: ['Mohd. Salim Ansari', 'Farhan Ali'],
    todayCheckIns: 47,
    lastInteraction: '5 mins ago'
  },
  {
    id: 'BTH-115',
    name: 'Booth #115 (Cantt Station Ground)',
    wardId: 'ward-10',
    wardName: 'Cantt Station & Nadesar',
    x: 185,
    y: 135,
    registeredVoters: 1540,
    contactedVoters: 390,
    coveragePct: 25.3,
    supporterPct: 41.0,
    status: 'Low Engagement',
    isCritical: true,
    reason: 'Under-canvassed Transit Workers Zone',
    assignedVolunteers: ['Amit Mishra'],
    todayCheckIns: 6,
    lastInteraction: '2 hrs ago'
  },
  {
    id: 'BTH-116',
    name: 'Booth #116 (Nadesar Community Hall)',
    wardId: 'ward-10',
    wardName: 'Cantt Station & Nadesar',
    x: 210,
    y: 145,
    registeredVoters: 1620,
    contactedVoters: 350,
    coveragePct: 21.6,
    supporterPct: 43.5,
    status: 'Low Engagement',
    isCritical: true,
    reason: 'Urgent Door-to-Door Canvassing Needed',
    assignedVolunteers: ['Rajeev Jha'],
    todayCheckIns: 4,
    lastInteraction: '3 hrs ago'
  },
  {
    id: 'BTH-119',
    name: 'Booth #119 (Shivpur Mill Compound)',
    wardId: 'ward-15',
    wardName: 'Shivpur Industrial Perimeter',
    x: 135,
    y: 65,
    registeredVoters: 2100,
    contactedVoters: 420,
    coveragePct: 20.0,
    supporterPct: 39.0,
    status: 'Low Engagement',
    isCritical: true,
    reason: 'Industrial Shift Workers & Low Outreach',
    assignedVolunteers: ['Kishore Pandey'],
    todayCheckIns: 5,
    lastInteraction: '4 hrs ago'
  },
  {
    id: 'BTH-124',
    name: 'Booth #124 (Sarnath Archaeological Gate)',
    wardId: 'ward-3',
    wardName: 'Sarnath Peripheral Zone',
    x: 335,
    y: 75,
    registeredVoters: 1750,
    contactedVoters: 410,
    coveragePct: 23.4,
    supporterPct: 45.0,
    status: 'Low Engagement',
    isCritical: true,
    reason: 'Peripheral Agricultural & Tourism Workers',
    assignedVolunteers: ['Satish Verma'],
    todayCheckIns: 7,
    lastInteraction: '1 hr ago'
  },
  {
    id: 'BTH-130',
    name: 'Booth #130 (Sigra Sports Complex)',
    wardId: 'ward-9',
    wardName: 'Sigra Sports & Vidyapeeth',
    x: 215,
    y: 220,
    registeredVoters: 1490,
    contactedVoters: 890,
    coveragePct: 59.7,
    supporterPct: 56.0,
    status: 'Moderate',
    isCritical: false,
    reason: 'Youth & Athlete Canvassing',
    assignedVolunteers: ['Pooja Tiwari', 'Sanjay Rawat'],
    todayCheckIns: 18,
    lastInteraction: '20 mins ago'
  },
  {
    id: 'BTH-135',
    name: 'Booth #135 (Bhelupur Water Works)',
    wardId: 'ward-22',
    wardName: 'Bhelupur Residential Colony',
    x: 245,
    y: 360,
    registeredVoters: 1350,
    contactedVoters: 820,
    coveragePct: 60.7,
    supporterPct: 58.0,
    status: 'Moderate',
    isCritical: false,
    reason: 'Middle-Class Residential Colony',
    assignedVolunteers: ['Rahul Dubey', 'Geeta Patel'],
    todayCheckIns: 22,
    lastInteraction: '18 mins ago'
  }
];

// Live Volunteer GPS Tracking Positions across the constituency
export const INITIAL_VOLUNTEER_GPS_PINGS = [
  {
    id: 'vol-gps-1',
    volunteerId: 'VOL-101',
    volunteerName: 'Aarav Kumar',
    wardId: 'ward-14',
    wardName: 'Dashaswamedh Ghat',
    x: 350,
    y: 275,
    status: 'Active Canvassing',
    actionType: 'Door-to-Door Canvass',
    todayInteractions: 34,
    speedPerHour: 7.2,
    batteryLevel: 88,
    lastPing: 'Just now',
    phone: '+91 98765 43210'
  },
  {
    id: 'vol-gps-2',
    volunteerId: 'VOL-102',
    volunteerName: 'Priya Sharma',
    wardId: 'ward-5',
    wardName: 'Assi Ghat & BHU North',
    x: 395,
    y: 410,
    status: 'Active Canvassing',
    actionType: 'Voter Sentiment Survey',
    todayInteractions: 41,
    speedPerHour: 8.5,
    batteryLevel: 94,
    lastPing: '1 min ago',
    phone: '+91 98765 43211'
  },
  {
    id: 'vol-gps-3',
    volunteerId: 'VOL-103',
    volunteerName: 'Ramesh Chandra',
    wardId: 'ward-12',
    wardName: 'Godowlia Market',
    x: 300,
    y: 240,
    status: 'Active Canvassing',
    actionType: 'Pamphlet Distribution',
    todayInteractions: 52,
    speedPerHour: 9.8,
    batteryLevel: 76,
    lastPing: '2 mins ago',
    phone: '+91 98765 43212'
  },
  {
    id: 'vol-gps-4',
    volunteerId: 'VOL-104',
    volunteerName: 'Ananya Gupta',
    wardId: 'ward-5',
    wardName: 'Assi Ghat & BHU North',
    x: 415,
    y: 385,
    status: 'Meeting Voters',
    actionType: 'Youth Group Dialogue',
    todayInteractions: 28,
    speedPerHour: 5.4,
    batteryLevel: 82,
    lastPing: '4 mins ago',
    phone: '+91 98765 43213'
  },
  {
    id: 'vol-gps-5',
    volunteerId: 'VOL-105',
    volunteerName: 'Mohd. Salim Ansari',
    wardId: 'ward-21',
    wardName: 'Madanpura Artisan Quarters',
    x: 255,
    y: 305,
    status: 'Active Canvassing',
    actionType: 'Weavers Mohalla Sabha',
    todayInteractions: 39,
    speedPerHour: 8.0,
    batteryLevel: 91,
    lastPing: '5 mins ago',
    phone: '+91 98765 43214'
  },
  {
    id: 'vol-gps-6',
    volunteerId: 'VOL-106',
    volunteerName: 'Vikram Singh',
    wardId: 'ward-8',
    wardName: 'Lanka Chowk & BHU Gate',
    x: 305,
    y: 415,
    status: 'Active Canvassing',
    actionType: 'Student Voter Registration',
    todayInteractions: 22,
    speedPerHour: 6.1,
    batteryLevel: 69,
    lastPing: '7 mins ago',
    phone: '+91 98765 43215'
  },
  {
    id: 'vol-gps-7',
    volunteerId: 'VOL-107',
    volunteerName: 'Pooja Tiwari',
    wardId: 'ward-9',
    wardName: 'Sigra Sports & Vidyapeeth',
    x: 220,
    y: 215,
    status: 'Phone Banking',
    actionType: 'Voter Calling Drive',
    todayInteractions: 45,
    speedPerHour: 11.2,
    batteryLevel: 95,
    lastPing: '10 mins ago',
    phone: '+91 98765 43216'
  },
  {
    id: 'vol-gps-8',
    volunteerId: 'VOL-108',
    volunteerName: 'Amit Mishra',
    wardId: 'ward-10',
    wardName: 'Cantt Station & Nadesar',
    x: 180,
    y: 130,
    status: 'Solo Field Duty',
    actionType: 'Doorstep Outreach (Coldspot)',
    todayInteractions: 14,
    speedPerHour: 3.5,
    batteryLevel: 58,
    lastPing: '12 mins ago',
    phone: '+91 98765 43217'
  },
  {
    id: 'vol-gps-9',
    volunteerId: 'VOL-109',
    volunteerName: 'Kishore Pandey',
    wardId: 'ward-15',
    wardName: 'Shivpur Industrial Perimeter',
    x: 130,
    y: 60,
    status: 'Solo Field Duty',
    actionType: 'Factory Gate Outreach',
    todayInteractions: 11,
    speedPerHour: 2.8,
    batteryLevel: 62,
    lastPing: '15 mins ago',
    phone: '+91 98765 43218'
  },
  {
    id: 'vol-gps-10',
    volunteerId: 'VOL-110',
    volunteerName: 'Rahul Dubey',
    wardId: 'ward-22',
    wardName: 'Bhelupur Residential Colony',
    x: 240,
    y: 365,
    status: 'Active Canvassing',
    actionType: 'Resident Association Meet',
    todayInteractions: 19,
    speedPerHour: 5.0,
    batteryLevel: 80,
    lastPing: '18 mins ago',
    phone: '+91 98765 43219'
  }
];

// Generates scatter interaction points for D3 heat layers & contours
export const generateVoterInteractionPoints = () => {
  const points = [];

  // Generate dense interaction clusters around hotspots
  VARANASI_WARDS_TELEMETRY.forEach((ward) => {
    const isHotspot = ward.tier === 'hotspot';
    const isColdspot = ward.tier === 'coldspot';
    const count = isHotspot ? 65 : isColdspot ? 12 : 32;

    const [cx, cy] = ward.centroid;

    for (let i = 0; i < count; i++) {
      // Gaussian distribution around ward centroid
      const angle = Math.random() * Math.PI * 2;
      const spread = isHotspot ? (Math.random() * 32 + 8) : (Math.random() * 45 + 10);
      const px = Math.round(cx + Math.cos(angle) * spread);
      const py = Math.round(cy + Math.sin(angle) * spread);

      // Sentiment distribution based on ward support rate
      const roll = Math.random() * 100;
      let sentiment = 'Supporter';
      let channel = 'Doorstep Canvass';

      if (roll > ward.supportRate + 15) {
        sentiment = 'Opposition';
      } else if (roll > ward.supportRate) {
        sentiment = 'Undecided';
      }

      const channelRoll = Math.random();
      if (channelRoll < 0.45) channel = 'Doorstep Canvass';
      else if (channelRoll < 0.75) channel = 'Phone Call';
      else if (channelRoll < 0.90) channel = 'Street Meeting';
      else channel = 'WhatsApp Followup';

      points.push({
        id: `pt-${ward.id}-${i}`,
        wardId: ward.id,
        wardName: ward.name,
        x: px,
        y: py,
        weight: isHotspot ? 1.0 : isColdspot ? 0.25 : 0.65,
        sentiment,
        channel,
        voterName: `Voter ${ward.code}-${1000 + i}`,
        timestamp: `${Math.floor(Math.random() * 8) + 1}h ago`
      });
    }
  });

  return points;
};

// Summary metrics calculator
export const getFieldTelemetryMetrics = (wards = VARANASI_WARDS_TELEMETRY) => {
  const totalRegisteredVoters = wards.reduce((acc, w) => acc + w.totalVoters, 0);
  const totalContactedVoters = wards.reduce((acc, w) => acc + w.contactedVoters, 0);
  const totalSupporters = wards.reduce((acc, w) => acc + w.supporterCount, 0);
  const totalUndecided = wards.reduce((acc, w) => acc + w.undecidedCount, 0);
  const totalOpposition = wards.reduce((acc, w) => acc + w.oppositionCount, 0);
  const totalActiveVolunteers = wards.reduce((acc, w) => acc + w.activeVolunteers, 0);
  const totalDoorsKnocked = wards.reduce((acc, w) => acc + w.doorsKnocked, 0);
  const totalCallsMade = wards.reduce((acc, w) => acc + w.callsMade, 0);

  const overallCoverageRate = ((totalContactedVoters / totalRegisteredVoters) * 100).toFixed(1);
  const overallSupportRate = ((totalSupporters / totalContactedVoters) * 100).toFixed(1);

  const hotspots = wards.filter(w => w.tier === 'hotspot');
  const coldspots = wards.filter(w => w.tier === 'coldspot');
  const moderates = wards.filter(w => w.tier === 'moderate');

  return {
    totalRegisteredVoters,
    totalContactedVoters,
    overallCoverageRate,
    overallSupportRate,
    totalSupporters,
    totalUndecided,
    totalOpposition,
    totalActiveVolunteers,
    totalDoorsKnocked,
    totalCallsMade,
    hotspotsCount: hotspots.length,
    coldspotsCount: coldspots.length,
    moderatesCount: moderates.length,
    urgentColdspots: coldspots
  };
};

// Export alias for Polling Booths telemetry
export const CRITICAL_POLLING_BOOTHS = BOOTH_NODES_TELEMETRY;
