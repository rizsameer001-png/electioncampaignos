/**
 * Campaign Central KPI Data Model
 * Tracks high-level campaign KPIs:
 * 1. Volunteer Sign-ups (daily/weekly trends, channels, onboarding funnel, roster)
 * 2. Voter Outreach Progress (contacted vs target, channels, sentiment, ward progress)
 * 3. Event Counts & Execution (by category, attendance, upcoming & completed)
 */

export const INITIAL_KPI_SUMMARY = {
  // Volunteer Sign-ups
  volunteers: {
    totalRegistered: 5840,
    newThisWeek: 182,
    percentGrowth: 14.6,
    dailyAverage: 26,
    targetSignups: 6500,
    boothAssignedCount: 5045,
    boothAssignedPercent: 86.4,
    verifiedCount: 5372,
    verifiedPercent: 92.0,
    activeCanvassers: 4180
  },

  // Voter Outreach Progress
  voterOutreach: {
    totalContacted: 154280,
    targetGoal: 195000,
    percentCompleted: 79.1,
    contactedThisWeek: 16420,
    totalVotersInConstituency: 284000,
    overallCoveragePercent: 54.3, // of total registered electorate
    targetCoveragePercent: 68.7, // campaign goal
    favorableSentimentPercent: 68.5,
    undecidedPercent: 21.2,
    oppositionPercent: 10.3,
    totalHouseholdsVisited: 48600,
    phoneCallsConnected: 41200
  },

  // Event Counts & Execution
  events: {
    totalScheduled: 56,
    completedCount: 38,
    upcomingCount: 18,
    completionRatePercent: 67.9,
    totalAttendance: 42850,
    averageAttendancePerEvent: 1127,
    pledgeCardsCollected: 18940,
    ralliesCount: { held: 6, planned: 2, attendees: 28500 },
    townhallsCount: { held: 18, planned: 7, attendees: 8400 },
    doorToDoorDrives: { held: 12, planned: 6, attendees: 4950 },
    stakeholderMeets: { held: 2, planned: 3, attendees: 1000 }
  },

  // Overall Campaign Velocity Index
  campaignVelocity: {
    compositeIndex: 84.8,
    daysToPolling: 18,
    pollingDate: '2026-10-18',
    boothCoveragePercent: 94.3,
    boothsCovered: 362,
    totalBooths: 384,
    volunteerToVoterRatio: '1 : 26',
    status: 'On Pace for Victory Target'
  }
};

// Volunteer Sign-ups Time Series Trends (7 Days, 14 Days, 30 Days)
export const VOLUNTEER_SIGNUPS_TREND_7D = [
  { day: 'Mon', signups: 22, target: 20, cumulative: 5680 },
  { day: 'Tue', signups: 28, target: 20, cumulative: 5708 },
  { day: 'Wed', signups: 19, target: 20, cumulative: 5727 },
  { day: 'Thu', signups: 34, target: 22, cumulative: 5761 },
  { day: 'Fri', signups: 26, target: 22, cumulative: 5787 },
  { day: 'Sat', signups: 31, target: 25, cumulative: 5818 },
  { day: 'Sun', signups: 22, target: 25, cumulative: 5840 }
];

export const VOLUNTEER_SIGNUPS_TREND_14D = [
  { day: 'Day 1', signups: 18, target: 18, cumulative: 5542 },
  { day: 'Day 2', signups: 21, target: 18, cumulative: 5563 },
  { day: 'Day 3', signups: 24, target: 18, cumulative: 5587 },
  { day: 'Day 4', signups: 16, target: 18, cumulative: 5603 },
  { day: 'Day 5', signups: 29, target: 20, cumulative: 5632 },
  { day: 'Day 6', signups: 26, target: 20, cumulative: 5658 },
  { day: 'Day 7', signups: 22, target: 20, cumulative: 5680 },
  { day: 'Day 8', signups: 28, target: 20, cumulative: 5708 },
  { day: 'Day 9', signups: 19, target: 20, cumulative: 5727 },
  { day: 'Day 10', signups: 34, target: 22, cumulative: 5761 },
  { day: 'Day 11', signups: 26, target: 22, cumulative: 5787 },
  { day: 'Day 12', signups: 31, target: 25, cumulative: 5818 },
  { day: 'Day 13', signups: 22, target: 25, cumulative: 5840 },
  { day: 'Day 14', signups: 27, target: 25, cumulative: 5867 }
];

export const VOLUNTEER_SIGNUPS_TREND_30D = [
  { day: 'Wk 1', signups: 114, target: 100, cumulative: 5310 },
  { day: 'Wk 2', signups: 138, target: 120, cumulative: 5448 },
  { day: 'Wk 3', signups: 154, target: 130, cumulative: 5602 },
  { day: 'Wk 4', signups: 182, target: 150, cumulative: 5784 },
  { day: 'Current', signups: 56, target: 50, cumulative: 5840 }
];

// Volunteer Acquisition Channels
export const VOLUNTEER_ACQUISITION_CHANNELS = [
  { id: 'portal', name: 'Digital Portal & QR Code', count: 2219, percentage: 38, color: '#2563eb', change: '+24%' },
  { id: 'ground', name: 'Ground Rallies & Padyatras', count: 1868, percentage: 32, color: '#059669', change: '+18%' },
  { id: 'referral', name: 'Peer & Volunteer Referral', count: 1110, percentage: 19, color: '#7c3aed', change: '+11%' },
  { id: 'campus', name: 'College & Youth Wings', count: 643, percentage: 11, color: '#f59e0b', change: '+32%' }
];

// Volunteer Onboarding Funnel Stages
export const VOLUNTEER_FUNNEL_STAGES = [
  { stage: 'Signed Up', count: 5840, percent: 100, color: 'bg-blue-500' },
  { stage: 'Phone & KYC Verified', count: 5372, percent: 92.0, color: 'bg-indigo-500' },
  { stage: 'Canvassing Briefed', count: 5140, percent: 88.0, color: 'bg-purple-500' },
  { stage: 'Assigned to Booth', count: 5045, percent: 86.4, color: 'bg-emerald-500' },
  { stage: 'Active Field Canvasser', count: 4180, percent: 71.6, color: 'bg-teal-500' }
];

// Recent Volunteer Sign-ups Feed
export const RECENT_VOLUNTEER_SIGNUPS = [
  {
    id: 'vs-01',
    name: 'Mohit Agrawal',
    phone: '+91 98391 22334',
    ward: 'Ward 14 (Chetganj Core)',
    booth: 'Booth #88',
    channel: 'Digital Portal',
    timeAgo: '12 mins ago',
    status: 'Verified',
    roleInterest: 'Door-to-Door Canvassing'
  },
  {
    id: 'vs-02',
    name: 'Sana Fatima',
    phone: '+91 98112 44556',
    ward: 'Ward 9 (Godowlia Crossing)',
    booth: 'Booth #42',
    channel: 'Rally Desk',
    timeAgo: '45 mins ago',
    status: 'Pending KYC',
    roleInterest: 'Social Media & WhatsApp Outreach'
  },
  {
    id: 'vs-03',
    name: 'Deepak Upadhyay',
    phone: '+91 94150 77889',
    ward: 'Ward 22 (Lanka BHU Outer)',
    booth: 'Booth #140',
    channel: 'Campus Wing',
    timeAgo: '2 hours ago',
    status: 'Assigned',
    roleInterest: 'Booth Agent & EVM Polling'
  },
  {
    id: 'vs-04',
    name: 'Pooja Kashyap',
    phone: '+91 98765 11223',
    ward: 'Ward 18 (Assi Ghat Heritage)',
    booth: 'Booth #112',
    channel: 'Peer Referral',
    timeAgo: '3 hours ago',
    status: 'Assigned',
    roleInterest: 'Women Voter Mobilization'
  },
  {
    id: 'vs-05',
    name: 'Arjun Pandey',
    phone: '+91 98200 99881',
    ward: 'Ward 7 (Sigra Commercial)',
    booth: 'Booth #56',
    channel: 'Digital Portal',
    timeAgo: '5 hours ago',
    status: 'Verified',
    roleInterest: 'Ground Volunteer'
  }
];

// Voter Outreach Cumulative Curve vs Planned Target (Weekly)
export const VOTER_OUTREACH_TRAJECTORY = [
  { week: 'Week 1', reached: 24500, target: 25000, newContacted: 24500 },
  { week: 'Week 2', reached: 54200, target: 55000, newContacted: 29700 },
  { week: 'Week 3', reached: 88900, target: 90000, newContacted: 34700 },
  { week: 'Week 4', reached: 122400, target: 128000, newContacted: 33500 },
  { week: 'Week 5', reached: 137860, target: 160000, newContacted: 15460 },
  { week: 'Current (W6)', reached: 154280, target: 195000, newContacted: 16420 }
];

// Voter Outreach by Channel
export const VOTER_OUTREACH_CHANNELS = [
  {
    id: 'door2door',
    name: 'Door-to-Door Canvassing',
    icon: 'Footprints',
    contacted: 82400,
    target: 100000,
    progressPercent: 82.4,
    color: 'emerald',
    details: '48,600 Households visited by 1,240 paired volunteer teams'
  },
  {
    id: 'phone',
    name: 'Phone Banking & Verification',
    icon: 'PhoneCall',
    contacted: 41200,
    target: 55000,
    progressPercent: 74.9,
    color: 'blue',
    details: 'Automated dialer + 45 war room volunteer callers'
  },
  {
    id: 'townhall',
    name: 'Chopal & Ward Sabhas',
    icon: 'Users',
    contacted: 18400,
    target: 25000,
    progressPercent: 73.6,
    color: 'purple',
    details: 'Direct community dialogue with resident welfare associations'
  },
  {
    id: 'whatsapp',
    name: 'Direct Messaging & Broadcasts',
    icon: 'MessageSquare',
    contacted: 12280,
    target: 15000,
    progressPercent: 81.9,
    color: 'indigo',
    details: 'Opt-in WhatsApp broadcast channels with promise cards'
  }
];

// Voter Response Sentiment Breakdown
export const VOTER_SENTIMENT_BREAKDOWN = [
  { name: 'Strong Support (Firm Vote)', percentage: 44, count: 67883, color: '#059669' },
  { name: 'Leaning Candidate', percentage: 24, count: 37027, color: '#10b981' },
  { name: 'Undecided / Persuadable', percentage: 21, count: 32400, color: '#f59e0b' },
  { name: 'Firm Opposition / Other', percentage: 11, count: 16970, color: '#ef4444' }
];

// Ward-by-Ward Outreach Progress
export const WARD_OUTREACH_PROGRESS = [
  {
    wardId: 'W-01',
    wardName: 'Ward 9 (Godowlia - Chowk Heritage)',
    registeredVoters: 24200,
    contactedVoters: 20812,
    percent: 86.0,
    volunteersDeployed: 142,
    eventsHeld: 7,
    status: 'Ahead of Target',
    topIssue: 'Ghat Sanitation & Traffic'
  },
  {
    wardId: 'W-02',
    wardName: 'Ward 12 (Ravindrapuri - Durgakund)',
    registeredVoters: 28400,
    contactedVoters: 23572,
    percent: 83.0,
    volunteersDeployed: 168,
    eventsHeld: 6,
    status: 'Ahead of Target',
    topIssue: 'Drinking Water Quality'
  },
  {
    wardId: 'W-03',
    wardName: 'Ward 14 (Chetganj - Lahurabir Market)',
    registeredVoters: 31200,
    contactedVoters: 25272,
    percent: 81.0,
    volunteersDeployed: 154,
    eventsHeld: 5,
    status: 'On Track',
    topIssue: 'Trader Ease of Business'
  },
  {
    wardId: 'W-04',
    wardName: 'Ward 18 (Madanpura Weavers Enclave)',
    registeredVoters: 26800,
    contactedVoters: 21172,
    percent: 79.0,
    volunteersDeployed: 136,
    eventsHeld: 6,
    status: 'On Track',
    topIssue: 'Silk Yarn Raw Subsidies'
  },
  {
    wardId: 'W-05',
    wardName: 'Ward 22 (Lanka University Belt)',
    registeredVoters: 34500,
    contactedVoters: 25185,
    percent: 73.0,
    volunteersDeployed: 195,
    eventsHeld: 8,
    status: 'Needs Acceleration',
    topIssue: 'Youth Jobs & Hostels'
  },
  {
    wardId: 'W-06',
    wardName: 'Ward 27 (Shivpur - Outer Suburb)',
    registeredVoters: 29800,
    contactedVoters: 20264,
    percent: 68.0,
    volunteersDeployed: 112,
    eventsHeld: 4,
    status: 'Needs Acceleration',
    topIssue: 'Drainage & Streetlights'
  }
];

// Campaign Event Counts & Breakdown
export const CAMPAIGN_EVENTS_BREAKDOWN = [
  {
    type: 'Mega Public Rallies',
    held: 6,
    planned: 2,
    total: 8,
    attendance: 28500,
    avgTurnout: 4750,
    badgeColor: 'bg-red-100 text-red-800 border-red-200',
    description: 'Large-scale district rallies addressed by Candidate & Party Leadership'
  },
  {
    type: 'Townhalls & Chopal Sabhas',
    held: 18,
    planned: 7,
    total: 25,
    attendance: 8400,
    avgTurnout: 466,
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    description: 'Neighborhood question-and-answer meetings with localized agendas'
  },
  {
    type: 'Padyatras & Canvassing Drives',
    held: 12,
    planned: 6,
    total: 18,
    attendance: 4950,
    avgTurnout: 412,
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Candidate walking tours through markets, ghats, and residential gallis'
  },
  {
    type: 'Roundtables & Stakeholder Meets',
    held: 2,
    planned: 3,
    total: 5,
    attendance: 1000,
    avgTurnout: 500,
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    description: 'Closed-door dialogues with doctors, traders, lawyers, and educators'
  }
];

// Upcoming Events Roster
export const UPCOMING_EVENTS_ROSTER = [
  {
    id: 'evt-u1',
    title: 'Mega Youth & Student Rally: "Varanasi of Tomorrow"',
    type: 'Mega Public Rally',
    date: '2026-09-06',
    time: '10:00 AM - 01:30 PM',
    venue: 'Sigra Stadium Grounds',
    expectedAttendance: '8,000+ Students & First-Time Voters',
    leadCoordinator: 'Rahul Kumar (Youth Incharge)',
    permitsApproved: true,
    volunteersAssigned: 65,
    status: 'Confirmed'
  },
  {
    id: 'evt-u2',
    title: 'Women Voters Convention: Matru Shakti Samvad',
    type: 'Townhalls & Chopal Sabhas',
    date: '2026-09-08',
    time: '04:00 PM - 07:00 PM',
    venue: 'Town Hall Auditorium, Maidagin',
    expectedAttendance: '2,500+ Women & SHG Leaders',
    leadCoordinator: 'Priya Sharma (Women Wing)',
    permitsApproved: true,
    volunteersAssigned: 38,
    status: 'Confirmed'
  },
  {
    id: 'evt-u3',
    title: 'Torchlight Padyatra across Heritage Ghats',
    type: 'Padyatras & Canvassing Drives',
    date: '2026-09-10',
    time: '05:30 PM - 09:00 PM',
    venue: 'Assi Ghat to Dashashwamedh Ghat',
    expectedAttendance: '5,000+ Citizens & Cultural Workers',
    leadCoordinator: 'Amit Verma (Zonal Incharge)',
    permitsApproved: false,
    volunteersAssigned: 50,
    status: 'Permits Pending SDM Review'
  },
  {
    id: 'evt-u4',
    title: 'Small Traders & Handloom Guild Round Table',
    type: 'Roundtables & Stakeholder Meets',
    date: '2026-09-12',
    time: '06:00 PM - 08:30 PM',
    venue: 'Chowk Silk Traders Hall, Madanpura',
    expectedAttendance: '450+ Business Owners',
    leadCoordinator: 'Vikram Singh (Trade Wing)',
    permitsApproved: true,
    volunteersAssigned: 20,
    status: 'Confirmed'
  }
];

// Completed Events Roster
export const COMPLETED_EVENTS_ROSTER = [
  {
    id: 'evt-c1',
    title: 'Doctors & Healthcare Professionals Dialogue',
    type: 'Roundtables & Stakeholder Meets',
    date: '2026-08-28',
    venue: 'IMA Hall, Lahurabir',
    actualTurnout: '310 Medical Practitioners',
    pledgeCards: 280,
    volunteersDeployed: 14,
    outcomeKey: 'Resolution passed supporting municipal dispensary expansion manifesto pledge'
  },
  {
    id: 'evt-c2',
    title: 'Jan Aakrosh Padyatra against Inflation & Power Tariffs',
    type: 'Padyatras & Canvassing Drives',
    date: '2026-08-24',
    venue: 'Godowlia to Dashashwamedh Crossing',
    actualTurnout: '4,200 Supporters',
    pledgeCards: 3100,
    volunteersDeployed: 48,
    outcomeKey: 'Distributed 6,000 campaign manifestos with live media broadcast'
  },
  {
    id: 'evt-c3',
    title: 'Chopal Sabha on Urban Flood Drainage & Sewerage',
    type: 'Townhalls & Chopal Sabhas',
    date: '2026-08-20',
    venue: 'Ravindrapuri Community Center',
    actualTurnout: '620 Resident Voters',
    pledgeCards: 540,
    volunteersDeployed: 18,
    outcomeKey: 'Signed local civic covenant pledging culvert overhaul in first 100 days'
  }
];
