/**
 * Campaign Admin - Master Data Model & Auto-linking Engine
 * 
 * Implements the Zero Data Duplication principle:
 * When Candidate / Campaign is selected, the system automatically connects:
 * - Candidate (e.g., Aftab Ahmad)
 * - Constituency (e.g., Okhla Assembly Constituency - 180 Booths)
 * - Campaign (e.g., 2026 Assembly Election)
 * - Campaign Team (8 Campaign Managers)
 * - Volunteers (324 Active Volunteers)
 * - Booth Coverage (145/180 covered)
 * - Objectives, Programs, Tasks, Surveys, Issues, and Budget
 */

export const CAMPAIGN_PRESETS = [
  {
    id: 'camp-okhla-2026',
    campaignName: '2026 Assembly Election',
    electionYear: '2026',
    electionType: 'Vidhan Sabha (Assembly Election)',
    candidate: {
      id: 'cand-aftab-ahmad',
      name: 'Aftab Ahmad',
      designation: 'MLA Candidate',
      party: 'Janata Democratic Alliance',
      partyShort: 'JDA',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
      phone: '+91 98110 54321',
      email: 'aftab.ahmad@campaign.in',
      slogan: 'Progress, Equality & Infrastructure for Every Ward'
    },
    constituency: {
      id: 'ac-okhla-54',
      name: 'Okhla',
      fullName: 'Okhla Assembly Constituency (AC #54)',
      state: 'Delhi (NCT)',
      totalBooths: 180,
      coveredBooths: 145,
      activeBooths: 120,
      weakBooths: 25,
      inactiveBooths: 35,
      totalWards: 6,
      totalZones: 4,
      registeredVoters: 278500,
      targetVotes: 145000
    },
    manager: {
      id: 'cm-rahul',
      name: 'Rahul',
      fullName: 'Rahul Kumar',
      role: 'Campaign Manager',
      email: 'rahul@campaign.in',
      phone: '+91 98101 23456',
      zone: 'South Zone'
    },
    metrics: {
      campaignProgress: 68,
      volunteersCount: 324,
      boothsCovered: 145,
      totalBooths: 180,
      pendingTasksCount: 18,
      surveysCompleted: 4250,
      surveysPending: 1250,
      surveysTarget: 6000,
      programsUpcoming: 8,
      programsCompleted: 15,
      programsTotal: 23,
      issuesCount: 23,
      budgetUtilizedPercent: 72,
      budgetSpent: 3600000,
      budgetTotal: 5000000,
      currency: '₹'
    },
    setupProgress: 80,
    setupSteps: [
      { id: 1, name: 'Campaign', status: 'completed', description: '2026 Assembly Election configured' },
      { id: 2, name: 'Candidate', status: 'completed', description: 'Aftab Ahmad profile & nomination details verified' },
      { id: 3, name: 'Constituency', status: 'completed', description: 'Okhla Assembly Constituency (180 Booths, 6 Wards)' },
      { id: 4, name: 'Campaign Team', status: 'completed', description: '8 Campaign Managers & Zone Incharges mapped' },
      { id: 5, name: 'Booths', status: 'completed', description: '180 Booths categorized (120 Active, 25 Weak, 35 Inactive)' },
      { id: 6, name: 'Volunteers', status: 'completed', description: '324 Active Volunteers verified with phone auth' },
      { id: 7, name: 'Objectives', status: 'completed', description: '4 Core Electoral Targets & KPI milestones set' },
      { id: 8, name: 'Budget', status: 'completed', description: '₹50 Lakh ECI statutory allocation registered' },
      { id: 9, name: 'Programs', status: 'in_progress', description: '23 Campaign events scheduled (15 completed, 8 upcoming)' },
      { id: 10, name: 'Communication', status: 'pending', description: 'WhatsApp & SMS Voter Broadcast channel pending activation' }
    ],
    todaysActivities: [
      { id: 'act-1', title: 'Booth meeting – Ward 4', time: '10:00 AM', location: 'Zakir Nagar Community Hall', owner: 'Rahul Kumar', status: 'completed' },
      { id: 'act-2', title: 'Door-to-door campaign', time: '2:00 PM', location: 'Shaheen Bagh Block C & D', owner: 'Survey Team South', status: 'in_progress' },
      { id: 'act-3', title: 'Volunteer review meeting', time: '6:00 PM', location: 'Central Campaign Office, Jamia Nagar', owner: 'Rahul Kumar', status: 'scheduled' }
    ],
    boothBreakdown: {
      active: 120,
      weak: 25,
      inactive: 35
    },
    taskBreakdown: {
      highPriority: 3,
      inProgress: 8,
      completed: 12,
      blocked: 3,
      overdue: 5,
      all: 35
    },
    issuesAndAlerts: [
      { id: 'al-1', type: 'warning', text: '12 booths have low volunteer coverage (requires minimum 2 per booth)', category: 'booths', severity: 'high', linkTab: 'booths' },
      { id: 'al-2', type: 'warning', text: 'Budget utilization reached 72% (₹36L / ₹50L ECI Statutory Cap)', category: 'budget', severity: 'medium', linkTab: 'budget' },
      { id: 'al-3', type: 'warning', text: '5 tasks are overdue in South Zone door-to-door drives', category: 'tasks', severity: 'high', linkTab: 'tasks' },
      { id: 'al-4', type: 'info', text: 'ECI Form 26 legal expenditure update due in 48 hours', category: 'compliance', severity: 'low', linkTab: 'budget' }
    ],
    recentActivities: [
      { id: 'rec-1', time: '10:20 AM', text: 'Ali completed Booth 45 household survey (42 forms submitted)', user: 'Ali Raza (Survey Lead)', type: 'survey' },
      { id: 'rec-2', time: '09:45 AM', text: '12 new youth volunteers added from Okhla Vihar', user: 'Faizan (Volunteer Incharge)', type: 'volunteer' },
      { id: 'rec-3', time: '09:10 AM', text: 'Booth meeting created for Jamia Nagar Cluster #3', user: 'Rahul (Campaign Manager)', type: 'program' },
      { id: 'rec-4', time: 'Yesterday 06:30 PM', text: 'Ward 2 Voter Canvassing list updated (320 verified supporters)', user: 'Saba Khan (Coordinator)', type: 'canvass' },
      { id: 'rec-5', time: 'Yesterday 04:15 PM', text: 'Campaign Pamphlet Distribution Phase 2 marked Completed', user: 'Media Team', type: 'task' }
    ],
    objectives: [
      {
        id: 'obj-1',
        title: 'Increase Booth Coverage',
        objective: 'Increase Booth Coverage',
        target: '180 Booths',
        targetNum: 180,
        current: '145 Booths',
        currentNum: 145,
        unit: 'Booths',
        owner: 'Campaign Manager – South Zone (Rahul)',
        deadline: '15 September 2026',
        progress: 81,
        status: 'In Progress',
        statusColor: 'yellow',
        notes: 'Targeting remaining 35 inactive booths in Madanpur Khadar'
      },
      {
        id: 'obj-2',
        title: 'Increase Volunteers',
        objective: 'Increase Volunteers',
        target: '500 volunteers',
        targetNum: 500,
        current: '324 volunteers',
        currentNum: 324,
        unit: 'Volunteers',
        owner: 'Volunteer Manager (Faizan)',
        deadline: '30 September 2026',
        progress: 65,
        status: 'In Progress',
        statusColor: 'yellow',
        notes: 'Conducting campus registration drives across Jamia & Okhla'
      },
      {
        id: 'obj-3',
        title: 'Household Voter Surveys',
        objective: 'Complete Household Surveys',
        target: '6,000 surveys',
        targetNum: 6000,
        current: '4,250 surveys',
        currentNum: 4250,
        unit: 'Surveys',
        owner: 'Survey Team South',
        deadline: '20 September 2026',
        progress: 71,
        status: 'On Track',
        statusColor: 'green',
        notes: 'Detailed sentiment survey covering civic issues & water supply'
      },
      {
        id: 'obj-4',
        title: 'Community Events & Rallies',
        objective: 'Conduct Public Programs',
        target: '30 events',
        targetNum: 30,
        current: '18 events',
        currentNum: 18,
        unit: 'Events',
        owner: 'Events Manager (Imran)',
        deadline: '25 September 2026',
        progress: 60,
        status: 'In Progress',
        statusColor: 'yellow',
        notes: '15 completed, 3 scheduled for upcoming weekend'
      },
      {
        id: 'obj-5',
        title: 'Voter Outreach Reach',
        objective: 'Direct Voter Contact',
        target: '1,50,000 voters',
        targetNum: 150000,
        current: '1,08,000 voters',
        currentNum: 108000,
        unit: 'Voters',
        owner: 'Outreach Director (Saba)',
        deadline: '05 October 2026',
        progress: 72,
        status: 'On Track',
        statusColor: 'green',
        notes: 'Combined door-to-door, pamphlets, and WhatsApp broadcasts'
      }
    ],
    programs: [
      {
        id: 'prog-1',
        name: 'Door-to-Door Campaign',
        type: 'Door-to-Door',
        date: '25 August 2026',
        time: '10:00 AM',
        location: 'Shaheen Bagh Block C & D',
        candidate: 'Aftab Ahmad',
        campaignTeam: 'Team South',
        volunteers: 25,
        objective: 'Increase voter outreach and distribute candidate charter',
        expectedParticipants: 500,
        status: 'Scheduled'
      },
      {
        id: 'prog-2',
        name: 'Booth Presidents Strategy Meeting',
        type: 'Booth Meeting',
        date: '26 August 2026',
        time: '04:00 PM',
        location: 'Zakir Nagar Community Hall',
        candidate: 'Aftab Ahmad',
        campaignTeam: 'Central Operations',
        volunteers: 15,
        objective: 'Review voter slips distribution & EVM monitoring protocol',
        expectedParticipants: 180,
        status: 'Scheduled'
      },
      {
        id: 'prog-3',
        name: 'Youth Volunteer Training Camp',
        type: 'Volunteer Meeting',
        date: '27 August 2026',
        time: '11:00 AM',
        location: 'Jamia Nagar Youth Center',
        candidate: 'Aftab Ahmad',
        campaignTeam: 'Youth Wing',
        volunteers: 45,
        objective: 'Digital campaign training and ground app orientation',
        expectedParticipants: 120,
        status: 'Planned'
      },
      {
        id: 'prog-4',
        name: 'Traders & Shopkeepers Townhall',
        type: 'Community Meeting',
        date: '28 August 2026',
        time: '07:30 PM',
        location: 'Batra Cinema Road Market, Okhla',
        candidate: 'Aftab Ahmad',
        campaignTeam: 'Team North',
        volunteers: 20,
        objective: 'Address commercial parking, drainage & municipal taxes',
        expectedParticipants: 350,
        status: 'Completed'
      },
      {
        id: 'prog-5',
        name: 'Mega Public Rally & Manifesto Launch',
        type: 'Rally',
        date: '02 September 2026',
        time: '05:00 PM',
        location: 'DDA Ground, Jasola',
        candidate: 'Aftab Ahmad',
        campaignTeam: 'All Zones Combined',
        volunteers: 80,
        objective: 'Official launch of 10-point Okhla Development Vision',
        expectedParticipants: 5000,
        status: 'Planned'
      },
      {
        id: 'prog-6',
        name: 'Women Voter Outreach Choupals',
        type: 'Door-to-Door',
        date: '22 August 2026',
        time: '03:00 PM',
        location: 'Abul Fazal Enclave Part 1 & 2',
        candidate: 'Aftab Ahmad',
        campaignTeam: 'Women Outreach Wing',
        volunteers: 30,
        objective: 'Healthcare, sanitation and girls education awareness',
        expectedParticipants: 400,
        status: 'Completed'
      },
      {
        id: 'prog-7',
        name: 'Press Conference on Clean Drinking Water',
        type: 'Press Conference',
        date: '30 August 2026',
        time: '12:00 PM',
        location: 'Press Club Lounge, Okhla HQ',
        candidate: 'Aftab Ahmad',
        campaignTeam: 'Media & Communications',
        volunteers: 8,
        objective: 'Release ground water test findings & pipeline charter',
        expectedParticipants: 60,
        status: 'Planned'
      },
      {
        id: 'prog-8',
        name: 'Civic Grievance Listening Camp',
        type: 'Issue Campaign',
        date: '24 August 2026',
        time: '10:30 AM',
        location: 'Madanpur Khadar Extension',
        candidate: 'Aftab Ahmad',
        campaignTeam: 'Grievance Redressal Team',
        volunteers: 18,
        objective: 'Collect voter affidavits for waterlogging and road repair',
        expectedParticipants: 280,
        status: 'Scheduled'
      }
    ],
    tasks: [
      {
        id: 'tsk-101',
        title: 'Complete Booth 45 Survey',
        task: 'Booth 45 Survey',
        assignedTo: 'Survey Team – South Zone (Ali Raza)',
        assignedRole: 'Survey Team',
        priority: 'High',
        priorityCode: 'high',
        deadline: '25 August 2026',
        location: 'Booth 45 (Zakir Nagar)',
        description: 'Complete household survey for Booth 45, covering 180 families.',
        status: 'In Progress',
        statusCode: 'in_progress'
      },
      {
        id: 'tsk-102',
        title: 'Booth 60 Committee Meeting',
        task: 'Booth 60 Meeting',
        assignedTo: 'Campaign Manager A (Tariq)',
        assignedRole: 'Campaign Manager',
        priority: 'Medium',
        priorityCode: 'medium',
        deadline: '26 August 2026',
        location: 'Booth 60 (Batla House)',
        description: 'Convene 5 panna pramukhs and verify voter slips for elderly citizens.',
        status: 'Pending',
        statusCode: 'pending'
      },
      {
        id: 'tsk-103',
        title: 'Volunteer Recruitment Drive',
        task: 'Volunteer Recruitment',
        assignedTo: 'Manager B (Faizan)',
        assignedRole: 'Volunteer Manager',
        priority: 'High',
        priorityCode: 'high',
        deadline: '28 August 2026',
        location: 'Jamia Millia Cluster',
        description: 'Enlist 50 college volunteers for social media & polling station support.',
        status: 'Completed',
        statusCode: 'completed'
      },
      {
        id: 'tsk-104',
        title: 'Social Media Video Post on Sanitation',
        task: 'Social Media Post',
        assignedTo: 'Media Team (Sameer)',
        assignedRole: 'Media Team',
        priority: 'Low',
        priorityCode: 'low',
        deadline: '25 August 2026',
        location: 'Digital / Online',
        description: 'Publish candidate 2-minute ground clip on canal desilting project.',
        status: 'Completed',
        statusCode: 'completed'
      },
      {
        id: 'tsk-105',
        title: 'Booth 12 to 18 Voter Slip Printing',
        task: 'Voter Slip Printing',
        assignedTo: 'Logistics Coordinator (Zubair)',
        assignedRole: 'Logistics',
        priority: 'High',
        priorityCode: 'high',
        deadline: '23 August 2026',
        location: 'Central Press, Okhla',
        description: 'Print official voter slip QR guides for 8,500 registered voters.',
        status: 'Overdue',
        statusCode: 'overdue'
      },
      {
        id: 'tsk-106',
        title: 'Sound System Permission for Jasola Rally',
        task: 'Police & Sound Permission',
        assignedTo: 'Legal Liaison (Adv. Qasim)',
        assignedRole: 'Legal Team',
        priority: 'High',
        priorityCode: 'high',
        deadline: '27 August 2026',
        location: 'SDM Office, Sarita Vihar',
        description: 'Secure required police NOC and sound amplifier clearances for mega rally.',
        status: 'Blocked',
        statusCode: 'blocked'
      },
      {
        id: 'tsk-107',
        title: 'Distribute 5,000 Manifesto Booklets in Ward 3',
        task: 'Manifesto Distribution',
        assignedTo: 'Ward 3 Volunteer Squad',
        assignedRole: 'Volunteers',
        priority: 'Medium',
        priorityCode: 'medium',
        deadline: '29 August 2026',
        location: 'Ward 3 (Jasola Village)',
        description: 'Door-to-door distribution of 12-page Hindi and Urdu manifesto booklet.',
        status: 'Pending',
        statusCode: 'pending'
      },
      {
        id: 'tsk-108',
        title: 'Audit Weak Booths in Madanpur Khadar',
        task: 'Weak Booth Review',
        assignedTo: 'Rahul Kumar (Campaign Manager)',
        assignedRole: 'Campaign Manager',
        priority: 'High',
        priorityCode: 'high',
        deadline: '24 August 2026',
        location: 'Booths 130-145',
        description: 'Identify local influential figures and replace inactive booth agents.',
        status: 'In Progress',
        statusCode: 'in_progress'
      }
    ],
    managersList: [
      { id: 'cm-1', name: 'Rahul Kumar', role: 'Ground Operations Manager', zone: 'South Zone', booths: 45, phone: '+91 98101 23456', status: 'Active', tasks: 12, completedTasks: 9 },
      { id: 'cm-2', name: 'Mohd. Tariq', role: 'Zonal Campaign Incharge', zone: 'Central Zone (Jamia / Batla)', booths: 42, phone: '+91 98102 34567', status: 'Active', tasks: 10, completedTasks: 8 },
      { id: 'cm-3', name: 'Faizan Sheikh', role: 'Volunteer Director', zone: 'Youth & Colleges', booths: 180, phone: '+91 98103 45678', status: 'Active', tasks: 8, completedTasks: 7 },
      { id: 'cm-4', name: 'Saba Khan', role: 'Women Outreach Incharge', zone: 'East Zone (Abul Fazal)', booths: 38, phone: '+91 98104 56789', status: 'Active', tasks: 9, completedTasks: 8 },
      { id: 'cm-5', name: 'Zubair Ansari', role: 'Logistics & Materials Lead', zone: 'All Zones', booths: 180, phone: '+91 98105 67890', status: 'Active', tasks: 7, completedTasks: 5 },
      { id: 'cm-6', name: 'Ali Raza', role: 'Survey & Field Data Lead', zone: 'Field Research', booths: 180, phone: '+91 98106 78901', status: 'Active', tasks: 14, completedTasks: 11 },
      { id: 'cm-7', name: 'Adv. Qasim', role: 'Legal & ECI Compliance Officer', zone: 'HQ Liaison', booths: 180, phone: '+91 98107 89012', status: 'Active', tasks: 6, completedTasks: 4 },
      { id: 'cm-8', name: 'Imran Malik', role: 'Public Events & Rally Director', zone: 'Event Operations', booths: 180, phone: '+91 98108 90123', status: 'Active', tasks: 11, completedTasks: 7 }
    ]
  },
  {
    id: 'camp-vns-2027',
    campaignName: '2027 UP Assembly Election',
    electionYear: '2027',
    electionType: 'Vidhan Sabha (Assembly Election)',
    candidate: {
      id: 'cand-002',
      name: 'Dr. Ananya Verma',
      designation: 'MLA Candidate',
      party: 'Independent / Progressive Democratic Front',
      partyShort: 'PDF',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80',
      phone: '+91 98112 23344',
      email: 'ananya.verma@campaign.in',
      slogan: 'Empowering Every Ward, Transparent Development for All'
    },
    constituency: {
      id: 'ac-vns-390',
      name: 'Varanasi Cantt.',
      fullName: 'Varanasi Cantt. Assembly Constituency (AC #390)',
      state: 'Uttar Pradesh',
      totalBooths: 384,
      coveredBooths: 312,
      activeBooths: 270,
      weakBooths: 42,
      inactiveBooths: 72,
      totalWards: 18,
      totalZones: 4,
      registeredVoters: 362450,
      targetVotes: 195000
    },
    manager: {
      id: 'cm-amit',
      name: 'Amit',
      fullName: 'Amit Verma',
      role: 'Campaign Manager',
      email: 'amit.verma@campaign.in',
      phone: '+91 98111 44556',
      zone: 'Zone 1 Cantt. Urban'
    },
    metrics: {
      campaignProgress: 74,
      volunteersCount: 480,
      boothsCovered: 312,
      totalBooths: 384,
      pendingTasksCount: 22,
      surveysCompleted: 6420,
      surveysPending: 1580,
      surveysTarget: 8000,
      programsUpcoming: 11,
      programsCompleted: 24,
      programsTotal: 35,
      issuesCount: 31,
      budgetUtilizedPercent: 68,
      budgetSpent: 2720000,
      budgetTotal: 4000000,
      currency: '₹'
    },
    setupProgress: 90,
    setupSteps: [
      { id: 1, name: 'Campaign', status: 'completed', description: '2027 UP Assembly Election configured' },
      { id: 2, name: 'Candidate', status: 'completed', description: 'Dr. Ananya Verma verified' },
      { id: 3, name: 'Constituency', status: 'completed', description: 'Varanasi Cantt. (384 Booths, 18 Wards)' },
      { id: 4, name: 'Campaign Team', status: 'completed', description: '12 Campaign Managers appointed' },
      { id: 5, name: 'Booths', status: 'completed', description: '384 Booths mapped with GPS coordinates' },
      { id: 6, name: 'Volunteers', status: 'completed', description: '480 Active field volunteers' },
      { id: 7, name: 'Objectives', status: 'completed', description: '5 Core targets active' },
      { id: 8, name: 'Budget', status: 'completed', description: '₹40 Lakh ECI statutory allocation' },
      { id: 9, name: 'Programs', status: 'completed', description: '35 Programs configured' },
      { id: 10, name: 'Communication', status: 'in_progress', description: 'WhatsApp Voter Connect in progress' }
    ],
    todaysActivities: [
      { id: 'act-v1', title: 'Weaver Community Samvad – Madanpura', time: '09:30 AM', location: 'Madanpura Bunkar Bhawan', owner: 'Mohd. Tariq', status: 'completed' },
      { id: 'act-v2', title: 'Healthcare Camp & Voter Registration', time: '01:30 PM', location: 'Ravindrapuri Ward 12', owner: 'Health Wing', status: 'in_progress' },
      { id: 'act-v3', title: 'Ward Committee Review', time: '06:30 PM', location: 'Campaign HQ Ravindrapuri', owner: 'Amit Verma', status: 'scheduled' }
    ],
    boothBreakdown: {
      active: 270,
      weak: 42,
      inactive: 72
    },
    taskBreakdown: {
      highPriority: 4,
      inProgress: 11,
      completed: 18,
      blocked: 2,
      overdue: 4,
      all: 39
    },
    issuesAndAlerts: [
      { id: 'al-v1', type: 'warning', text: '18 booths in Outer Suburbs have less than 50% voter slip distribution', category: 'booths', severity: 'high', linkTab: 'booths' },
      { id: 'al-v2', type: 'warning', text: 'Handloom power subsidy grievance spiked in Ward 7 & 8', category: 'issues', severity: 'medium', linkTab: 'issues' }
    ],
    recentActivities: [
      { id: 'rec-v1', time: '11:15 AM', text: 'Madanpura Booth 102 survey completed by Suresh', user: 'Suresh Patel', type: 'survey' },
      { id: 'rec-v2', time: '09:30 AM', text: '25 volunteers enrolled from BHU Youth Forum', user: 'Amit Verma', type: 'volunteer' }
    ],
    objectives: [
      {
        id: 'obj-v1',
        title: 'Booth Coverage Expansion',
        objective: 'Booth Coverage Expansion',
        target: '384 Booths',
        targetNum: 384,
        current: '312 Booths',
        currentNum: 312,
        unit: 'Booths',
        owner: 'Amit Verma (Campaign Manager)',
        deadline: '10 October 2026',
        progress: 81,
        status: 'In Progress',
        statusColor: 'yellow',
        notes: 'Covering 72 outer village booths'
      }
    ],
    programs: [
      {
        id: 'prog-v1',
        name: 'Artisan Welfare Dialogue',
        type: 'Public Meeting',
        date: '28 August 2026',
        time: '05:00 PM',
        location: 'Madanpura Handloom Hall',
        candidate: 'Dr. Ananya Verma',
        campaignTeam: 'Zone 3 Team',
        volunteers: 35,
        objective: 'Address weaver yarn subsidies & electricity rebate',
        expectedParticipants: 600,
        status: 'Scheduled'
      }
    ],
    tasks: [
      {
        id: 'tsk-v1',
        title: 'Voter List Revision in Ward 14',
        task: 'Voter List Audit',
        assignedTo: 'Survey Team North',
        assignedRole: 'Survey Team',
        priority: 'High',
        priorityCode: 'high',
        deadline: '26 August 2026',
        location: 'Ward 14 (Shivpur)',
        description: 'Verify 450 new youth voter registrations.',
        status: 'In Progress',
        statusCode: 'in_progress'
      }
    ],
    managersList: [
      { id: 'cm-v1', name: 'Amit Verma', role: 'Zonal Lead Zone 1', zone: 'Cantt. Urban', booths: 104, phone: '+91 98111 44556', status: 'Active', tasks: 15, completedTasks: 12 },
      { id: 'cm-v2', name: 'Mohd. Tariq', role: 'Zonal Lead Zone 3', zone: 'Madanpura Artisan', booths: 110, phone: '+91 98112 55667', status: 'Active', tasks: 12, completedTasks: 9 }
    ]
  }
];

export const PREDEFINED_PROGRAM_TYPES = [
  'Public Meeting',
  'Door-to-Door',
  'Booth Meeting',
  'Volunteer Meeting',
  'Rally',
  'Community Meeting',
  'Press Conference',
  'Social Media Campaign',
  'Issue Campaign'
];

export const CAMPAIGN_SETUP_WIZARD_STEPS = [
  { id: 1, key: 'campaign', label: '1. Campaign', icon: 'Flag', description: 'Campaign Name, Election Type & Win Target' },
  { id: 2, key: 'candidate', label: '2. Candidate', icon: 'UserCheck', description: 'Candidate Profile, Symbol & Party Affiliation' },
  { id: 3, key: 'constituency', label: '3. Constituency', icon: 'MapPin', description: 'Assembly / Parliamentary Segment & Wards' },
  { id: 4, key: 'team', label: '4. Campaign Team', icon: 'Users', description: 'Managers, Coordinators & Zonal Incharges' },
  { id: 5, key: 'booths', label: '5. Booths', icon: 'Layers', description: 'Booth Mapping, Vulnerability & Inactive Flags' },
  { id: 6, key: 'volunteers', label: '6. Volunteers', icon: 'HeartHandshake', description: 'Active Field Volunteers & Phone Auth' },
  { id: 7, key: 'objectives', label: '7. Objectives', icon: 'Target', description: 'Measurable Electoral Goals & Deadlines' },
  { id: 8, key: 'budget', label: '8. Budget', icon: 'DollarSign', description: 'ECI Statutory Limits & Category Budgets' },
  { id: 9, key: 'programs', label: '9. Programs', icon: 'Calendar', description: 'Rallies, Door-to-Door & Meetings' },
  { id: 10, key: 'communication', label: '10. Communication', icon: 'Megaphone', description: 'Voter WhatsApp, SMS & Broadcast Channels' }
];

export function getCampaignAdminData(campaignId = 'camp-okhla-2026') {
  const saved = localStorage.getItem(`campaign_admin_state_${campaignId}`);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.warn('Error reading stored campaign admin state:', e);
    }
  }
  const preset = CAMPAIGN_PRESETS.find((c) => c.id === campaignId) || CAMPAIGN_PRESETS[0];
  return preset;
}

export function saveCampaignAdminData(campaignId, data) {
  try {
    localStorage.setItem(`campaign_admin_state_${campaignId}`, JSON.stringify(data));
  } catch (e) {
    console.error('Error saving campaign admin state:', e);
  }
}
