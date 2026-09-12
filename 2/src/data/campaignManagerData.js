/**
 * Campaign Manager OS - Core Data Models & Presets
 * Election-Type Independent Architecture supporting:
 * - Lok Sabha (Parliamentary Constituency)
 * - Assembly Election (MLA / Fixed AC)
 * - Municipal Corporation (Ward / Zone)
 * - Panchayat / Rural Local Body
 * - Internal Campaign / Survey / Research (No Candidate)
 */

export const ELECTION_TYPES = [
  { id: 'lok_sabha', label: 'Lok Sabha (Parliamentary)', scopeUnit: 'Assembly Constituencies (ACs) / Wards', icon: 'Landmark' },
  { id: 'assembly', label: 'Vidhan Sabha (Assembly MLA)', scopeUnit: 'Zones / Wards / Booth Clusters', icon: 'Building2' },
  { id: 'municipal', label: 'Municipal Corporation', scopeUnit: 'Wards / Sectors', icon: 'Building' },
  { id: 'panchayat', label: 'Gram Panchayat / Zila', scopeUnit: 'Villages / Polling Stations', icon: 'TreePine' },
  { id: 'internal', label: 'Internal Campaign / Research', scopeUnit: 'Survey Clusters / Research Wards', icon: 'SearchCheck' }
];

export const OPERATIONAL_SCOPES = [
  { id: 'entire_constituency', label: 'Entire Constituency', level: 1 },
  { id: 'assembly_segment', label: 'Assembly Constituency (AC) Segment', level: 2 },
  { id: 'zone_cluster', label: 'Zone / Sector Cluster', level: 3 },
  { id: 'wards', label: 'Specific Ward(s)', level: 4 },
  { id: 'booths', label: 'Specific Booth(s) / Polling Station(s)', level: 5 }
];

export const MANAGER_DESIGNATIONS = [
  'Ground Operations Manager',
  'Zonal Campaign Incharge',
  'Constituency Coordinator',
  'Ward Operations Lead',
  'Booth Network Director',
  'Voter Outreach Incharge',
  'Ground Survey & Intelligence Lead',
  'Senior Campaign Strategist'
];

export const STANDARD_PERMISSIONS = [
  { id: 'view_team', label: 'View Team Roster & Structure', category: 'Team', default: true, delegable: true },
  { id: 'assign_tasks', label: 'Create & Assign Tasks', category: 'Tasks', default: true, delegable: true },
  { id: 'review_tasks', label: 'Review, Approve & Reject Submissions', category: 'Tasks', default: true, delegable: true },
  { id: 'monitor_performance', label: 'Monitor Scoped Team Performance', category: 'Analytics', default: true, delegable: true },
  { id: 'view_team_activity', label: 'View Team Real-Time Activity & GPS', category: 'Field', default: true, delegable: true },
  { id: 'manage_booth_coverage', label: 'Manage Booth Mapping & Canvassing', category: 'Field', default: true, delegable: true },
  { id: 'manage_campaign_budget', label: 'Manage Campaign Budget & Funds', category: 'Financial', default: false, delegable: false, restrictedNote: 'Requires Super Admin clearance' },
  { id: 'manage_candidate_profile', label: 'Edit Candidate Profile & Manifesto', category: 'Strategy', default: false, delegable: false, restrictedNote: 'Candidate only' },
  { id: 'manage_candidate_approvals', label: 'Approve New Platform Users', category: 'Governance', default: false, delegable: false, restrictedNote: 'Super Admin / Admin only' }
];

// Presets representing the exact user stories in the specification
export const CAMPAIGN_MANAGERS_PRESETS = [
  // 1. Lok Sabha Parliamentary Candidate Campaign Manager
  {
    id: 'cm-rahul-kumar',
    name: 'Rahul Kumar',
    email: 'rahul.kumar@campaign.in',
    phone: '+91 98101 23456',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
    primaryDesignation: 'Ground Operations Manager',
    status: 'active',
    assignments: [
      {
        id: 'asg-ls-01',
        title: 'New Delhi Parliamentary - AC 1 Operations',
        electionType: 'lok_sabha',
        electionTypeName: 'Lok Sabha (Parliamentary)',
        candidateId: 'cand-001',
        candidateName: 'Vikramaditya Roy (MP Candidate)',
        candidateParty: 'Progressive Democratic Front',
        constituencyId: 'pc-delhi-01',
        constituencyName: 'New Delhi Parliamentary Constituency',
        operationalScope: 'assembly_segment',
        operationalScopeLabel: 'AC 1: Kasturba Nagar Assembly Constituency',
        operationalScopeDetails: 'Assembly Constituency #42 (Wards 141-144, Booths 01 to 45)',
        designation: 'Ground Operations Manager',
        purpose: 'Parliamentary Campaign Phase 1 Ground Mobilization',
        boothsCount: 45,
        wardsCount: 4,
        teamCount: 38,
        permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity', 'manage_booth_coverage'],
        createdAt: '2026-02-15T09:00:00Z',
        metrics: {
          teamMembers: 38,
          activeTasks: 24,
          completedTasks: 58,
          pendingTasks: 8,
          booths: 45,
          volunteers: 38,
          performancePercent: 88,
          doorVisits: 1420,
          surveysCompleted: 980
        }
      },
      {
        id: 'asg-ls-02',
        title: 'New Delhi Parliamentary - Youth Wing Coordination',
        electionType: 'lok_sabha',
        electionTypeName: 'Lok Sabha (Parliamentary)',
        candidateId: 'cand-001',
        candidateName: 'Vikramaditya Roy (MP Candidate)',
        candidateParty: 'Progressive Democratic Front',
        constituencyId: 'pc-delhi-01',
        constituencyName: 'New Delhi Parliamentary Constituency',
        operationalScope: 'zone_cluster',
        operationalScopeLabel: 'Delhi University South Campus & Malviya Nagar Zone',
        operationalScopeDetails: 'Youth Outreach Hub covering 6 College Booths & Urban Villages',
        designation: 'Youth Outreach Director',
        purpose: 'College Voter Registration & First-Time Voter Campaign',
        boothsCount: 18,
        wardsCount: 2,
        teamCount: 22,
        permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity'],
        createdAt: '2026-03-01T10:00:00Z',
        metrics: {
          teamMembers: 22,
          activeTasks: 16,
          completedTasks: 34,
          pendingTasks: 5,
          booths: 18,
          volunteers: 22,
          performancePercent: 84,
          doorVisits: 620,
          surveysCompleted: 450
        }
      }
    ]
  },

  // 2. MLA Assembly Candidate Campaign Manager (Fixed AC, Zone/Ward division)
  {
    id: 'cm-amit-verma',
    name: 'Amit Verma',
    email: 'amit.verma@campaign.in',
    phone: '+91 98711 55443',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
    primaryDesignation: 'Zonal Campaign Incharge',
    status: 'active',
    assignments: [
      {
        id: 'asg-mla-01',
        title: 'New Delhi Assembly - Zone 1 (CP & Barakhamba)',
        electionType: 'assembly',
        electionTypeName: 'Vidhan Sabha (Assembly MLA)',
        candidateId: 'cand-002',
        candidateName: 'Dr. Ananya Verma (MLA Candidate)',
        candidateParty: 'Independent / Progressive Front',
        constituencyId: 'ac-delhi-40',
        constituencyName: 'New Delhi Assembly Constituency',
        operationalScope: 'zone_cluster',
        operationalScopeLabel: 'Zone 1: Connaught Place, Barakhamba & Bengali Market',
        operationalScopeDetails: 'Commercial & High-Density Resident Zones (Booths 10 to 32)',
        designation: 'Zonal Campaign Incharge',
        purpose: 'Urban Traders, Resident Welfare Associations & Shopkeeper Mobilization',
        boothsCount: 23,
        wardsCount: 2,
        teamCount: 28,
        permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity', 'manage_booth_coverage'],
        createdAt: '2026-02-18T11:30:00Z',
        metrics: {
          teamMembers: 28,
          activeTasks: 19,
          completedTasks: 44,
          pendingTasks: 6,
          booths: 23,
          volunteers: 28,
          performancePercent: 89,
          doorVisits: 1120,
          surveysCompleted: 830
        }
      }
    ]
  },

  // 3. Campaign Manager Operating WITHOUT Candidate (Internal Survey / Political Research)
  {
    id: 'cm-imran-ahmad',
    name: 'Imran Ahmad',
    email: 'imran.ahmad@research-os.in',
    phone: '+91 98990 11223',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80',
    primaryDesignation: 'Ground Survey & Intelligence Lead',
    status: 'active',
    assignments: [
      {
        id: 'asg-internal-01',
        title: 'Okhla Assembly - Pre-Election Baseline Survey',
        electionType: 'internal',
        electionTypeName: 'Internal Campaign / Research',
        candidateId: null, // NO CANDIDATE ASSIGNED
        candidateName: null,
        candidateParty: null,
        constituencyId: 'ac-delhi-54',
        constituencyName: 'Okhla Assembly Constituency',
        operationalScope: 'wards',
        operationalScopeLabel: 'Wards 188, 189 & 190 (Zakir Nagar, Batla House & Abul Fazal)',
        operationalScopeDetails: '110 Booths across Jamia Nagar, Zakir Nagar, Batla House clusters',
        designation: 'Research Operations Lead',
        purpose: 'Ground Survey, Voter Sentiment Indexing & Issue Mapping (No Candidate)',
        boothsCount: 110,
        wardsCount: 3,
        teamCount: 128,
        permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity', 'manage_booth_coverage'],
        createdAt: '2026-01-10T08:00:00Z',
        metrics: {
          teamMembers: 128,
          activeTasks: 74,
          completedTasks: 52,
          pendingTasks: 22,
          booths: 110,
          volunteers: 128,
          performancePercent: 82,
          doorVisits: 3840,
          surveysCompleted: 2650
        }
      }
    ]
  },

  // 4. Municipal Corporation Ward Manager
  {
    id: 'cm-sana-khan',
    name: 'Sana Khan',
    email: 'sana.khan@ward-campaign.in',
    phone: '+91 97112 33445',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80',
    primaryDesignation: 'Ward Operations Lead',
    status: 'active',
    assignments: [
      {
        id: 'asg-muni-01',
        title: 'MCD Ward 142 - Sanitation & Citizen Service Outreach',
        electionType: 'municipal',
        electionTypeName: 'Municipal Corporation',
        candidateId: 'cand-003',
        candidateName: 'Sunil Malhotra (Councillor Candidate)',
        candidateParty: 'Citizens Civic Alliance',
        constituencyId: 'ward-mcd-142',
        constituencyName: 'Ward 142 (Laxmibai Nagar)',
        operationalScope: 'wards',
        operationalScopeLabel: 'Ward 142 Entire Sector',
        operationalScopeDetails: 'Government Quarter Enclaves & Local Markets (Booths 01 to 14)',
        designation: 'Ward Campaign Incharge',
        purpose: 'Municipal Civic Action & Door-to-Door Service Pledge',
        boothsCount: 14,
        wardsCount: 1,
        teamCount: 16,
        permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity'],
        createdAt: '2026-03-10T14:00:00Z',
        metrics: {
          teamMembers: 16,
          activeTasks: 11,
          completedTasks: 28,
          pendingTasks: 4,
          booths: 14,
          volunteers: 16,
          performancePercent: 91,
          doorVisits: 780,
          surveysCompleted: 610
        }
      }
    ]
  }
];

// Rich Team Members assigned under specific operational scopes
export const SCOPED_TEAM_MEMBERS = [
  // Team under Rahul Kumar (asg-ls-01: New Delhi Parliamentary - AC 1)
  {
    id: 'tm-101',
    assignmentId: 'asg-ls-01',
    managerId: 'cm-rahul-kumar',
    name: 'Amit Kumar',
    phone: '+91 98112 00101',
    email: 'amit.kumar@ground.in',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
    role: 'Volunteer',
    designation: 'Booth Captain',
    reportingTo: 'Ward Coordinator — Ward 12 (Ravi Singh)',
    constituency: 'Kasturba Nagar AC (#42)',
    ward: 'Ward 12 (Aliganj / Sewa Nagar)',
    booth: 'Booth #101 (Govt Boys Sr Sec School)',
    status: 'Active',
    assignedTasksCount: 18,
    completedTasksCount: 15,
    pendingTasksCount: 3,
    rejectedTasksCount: 0,
    performance: {
      attendanceRate: 94,
      doorVisits: 280,
      surveysCount: 195,
      boothCoverage: 88,
      lastActivity: '12 mins ago (Canvassing Logged)',
      fieldActivityLevel: 'High'
    }
  },
  {
    id: 'tm-102',
    assignmentId: 'asg-ls-01',
    managerId: 'cm-rahul-kumar',
    name: 'Sana Khan',
    phone: '+91 98223 00102',
    email: 'sana.k@ground.in',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    role: 'Volunteer',
    designation: 'Ground Canvasser',
    reportingTo: 'Booth Captain (Amit Kumar)',
    constituency: 'Kasturba Nagar AC (#42)',
    ward: 'Ward 12 (Aliganj / Sewa Nagar)',
    booth: 'Booth #101 (Govt Boys Sr Sec School)',
    status: 'Active',
    assignedTasksCount: 25,
    completedTasksCount: 20,
    pendingTasksCount: 4,
    rejectedTasksCount: 1,
    performance: {
      attendanceRate: 92,
      doorVisits: 340,
      surveysCount: 220,
      boothCoverage: 91,
      lastActivity: '35 mins ago (Voter Feedback Submitted)',
      fieldActivityLevel: 'High'
    }
  },
  {
    id: 'tm-103',
    assignmentId: 'asg-ls-01',
    managerId: 'cm-rahul-kumar',
    name: 'Ravi Singh',
    phone: '+91 98334 00103',
    email: 'ravi.s@ground.in',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    role: 'Coordinator',
    designation: 'Ward Coordinator',
    reportingTo: 'Campaign Manager (Rahul Kumar)',
    constituency: 'Kasturba Nagar AC (#42)',
    ward: 'Ward 12 (Aliganj / Sewa Nagar)',
    booth: 'All Ward 12 Booths (101-112)',
    status: 'Away',
    assignedTasksCount: 31,
    completedTasksCount: 27,
    pendingTasksCount: 4,
    rejectedTasksCount: 0,
    performance: {
      attendanceRate: 96,
      doorVisits: 520,
      surveysCount: 380,
      boothCoverage: 94,
      lastActivity: '2 hours ago (Ward Meeting Concluded)',
      fieldActivityLevel: 'Medium'
    }
  },
  {
    id: 'tm-104',
    assignmentId: 'asg-ls-01',
    managerId: 'cm-rahul-kumar',
    name: 'Pooja Deshmukh',
    phone: '+91 98445 00104',
    email: 'pooja.d@ground.in',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    role: 'Coordinator',
    designation: 'Ward Coordinator',
    reportingTo: 'Campaign Manager (Rahul Kumar)',
    constituency: 'Kasturba Nagar AC (#42)',
    ward: 'Ward 13 (Kotla Mubarakpur)',
    booth: 'All Ward 13 Booths (113-125)',
    status: 'Active',
    assignedTasksCount: 22,
    completedTasksCount: 19,
    pendingTasksCount: 3,
    rejectedTasksCount: 0,
    performance: {
      attendanceRate: 90,
      doorVisits: 410,
      surveysCount: 290,
      boothCoverage: 86,
      lastActivity: '15 mins ago (Pamphlet Distribution Verified)',
      fieldActivityLevel: 'High'
    }
  },
  {
    id: 'tm-105',
    assignmentId: 'asg-ls-01',
    managerId: 'cm-rahul-kumar',
    name: 'Deepak Yadav',
    phone: '+91 98556 00105',
    email: 'deepak.y@ground.in',
    avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
    role: 'Volunteer',
    designation: 'Booth Captain',
    reportingTo: 'Ward Coordinator — Ward 12 (Ravi Singh)',
    constituency: 'Kasturba Nagar AC (#42)',
    ward: 'Ward 12 (Aliganj / Sewa Nagar)',
    booth: 'Booth #102 (MCD Primary School)',
    status: 'Active',
    assignedTasksCount: 16,
    completedTasksCount: 14,
    pendingTasksCount: 2,
    rejectedTasksCount: 0,
    performance: {
      attendanceRate: 88,
      doorVisits: 220,
      surveysCount: 160,
      boothCoverage: 82,
      lastActivity: '45 mins ago (Senior Citizen Outreach)',
      fieldActivityLevel: 'Medium'
    }
  },

  // Team under Imran Ahmad (asg-internal-01: Okhla AC Internal Research)
  {
    id: 'tm-201',
    assignmentId: 'asg-internal-01',
    managerId: 'cm-imran-ahmad',
    name: 'Tariq Anwar',
    phone: '+91 99110 88771',
    email: 'tariq.anwar@research.in',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    role: 'Coordinator',
    designation: 'Research Field Supervisor',
    reportingTo: 'Campaign Manager (Imran Ahmad)',
    constituency: 'Okhla Assembly Constituency',
    ward: 'Ward 188 (Zakir Nagar)',
    booth: 'Booths 01 to 35',
    status: 'Active',
    assignedTasksCount: 35,
    completedTasksCount: 29,
    pendingTasksCount: 6,
    rejectedTasksCount: 0,
    performance: {
      attendanceRate: 98,
      doorVisits: 840,
      surveysCount: 620,
      boothCoverage: 92,
      lastActivity: '8 mins ago (Survey Batch #14 Uploaded)',
      fieldActivityLevel: 'High'
    }
  },
  {
    id: 'tm-202',
    assignmentId: 'asg-internal-01',
    managerId: 'cm-imran-ahmad',
    name: 'Farheen Malik',
    phone: '+91 99221 88772',
    email: 'farheen.m@research.in',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    role: 'Volunteer',
    designation: 'Demographic Surveyor',
    reportingTo: 'Field Supervisor (Tariq Anwar)',
    constituency: 'Okhla Assembly Constituency',
    ward: 'Ward 188 (Zakir Nagar)',
    booth: 'Booth #14 (Jamia Community Hall)',
    status: 'Active',
    assignedTasksCount: 28,
    completedTasksCount: 22,
    pendingTasksCount: 6,
    rejectedTasksCount: 0,
    performance: {
      attendanceRate: 95,
      doorVisits: 390,
      surveysCount: 310,
      boothCoverage: 96,
      lastActivity: '20 mins ago (Youth Employment Form Logged)',
      fieldActivityLevel: 'High'
    }
  },
  {
    id: 'tm-203',
    assignmentId: 'asg-internal-01',
    managerId: 'cm-imran-ahmad',
    name: 'Zubair Qureshi',
    phone: '+91 99332 88773',
    email: 'zubair.q@research.in',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    role: 'Volunteer',
    designation: 'Booth Incharge',
    reportingTo: 'Field Supervisor (Tariq Anwar)',
    constituency: 'Okhla Assembly Constituency',
    ward: 'Ward 189 (Batla House)',
    booth: 'Booth #48 (Shaheen Bagh Center)',
    status: 'Active',
    assignedTasksCount: 20,
    completedTasksCount: 16,
    pendingTasksCount: 4,
    rejectedTasksCount: 0,
    performance: {
      attendanceRate: 91,
      doorVisits: 290,
      surveysCount: 215,
      boothCoverage: 85,
      lastActivity: '1 hour ago (Water Logging Survey Complete)',
      fieldActivityLevel: 'Medium'
    }
  }
];

// Interactive Tree Hierarchy Definition per Assignment
export const HIERARCHY_TREES = {
  'asg-ls-01': {
    id: 'node-root',
    name: 'Rahul Kumar',
    role: 'Campaign Manager',
    designation: 'Ground Operations Manager',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    teamCount: 38,
    progress: 88,
    status: 'Active',
    scope: 'Kasturba Nagar AC (#42)',
    children: [
      {
        id: 'node-ward-12',
        name: 'Ravi Singh',
        role: 'Coordinator',
        designation: 'Ward Coordinator — Ward 12',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        teamCount: 16,
        progress: 90,
        status: 'Away',
        scope: 'Ward 12 (Aliganj)',
        children: [
          {
            id: 'node-booth-101',
            name: 'Amit Kumar',
            role: 'Volunteer',
            designation: 'Booth Captain — Booth 101',
            avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
            teamCount: 6,
            progress: 84,
            status: 'Active',
            scope: 'Booth #101 (Govt School)',
            children: [
              { id: 'node-vol-01', name: 'Sana Khan', role: 'Volunteer', designation: 'Canvasser (Vol 01)', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', teamCount: 1, progress: 80, status: 'Active', scope: 'Block A & B' },
              { id: 'node-vol-02', name: 'Manish Rawat', role: 'Volunteer', designation: 'Canvasser (Vol 02)', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80', teamCount: 1, progress: 92, status: 'Active', scope: 'Block C & D' },
              { id: 'node-vol-03', name: 'Anjali Sharma', role: 'Volunteer', designation: 'Canvasser (Vol 03)', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80', teamCount: 1, progress: 88, status: 'Active', scope: 'Market Row' }
            ]
          },
          {
            id: 'node-booth-102',
            name: 'Deepak Yadav',
            role: 'Volunteer',
            designation: 'Booth Captain — Booth 102',
            avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
            teamCount: 5,
            progress: 88,
            status: 'Active',
            scope: 'Booth #102 (MCD Primary)',
            children: [
              { id: 'node-vol-04', name: 'Rohit Joshi', role: 'Volunteer', designation: 'Canvasser (Vol 04)', avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80', teamCount: 1, progress: 75, status: 'Active', scope: 'Railway Colony' },
              { id: 'node-vol-05', name: 'Kavita Sen', role: 'Volunteer', designation: 'Canvasser (Vol 05)', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80', teamCount: 1, progress: 95, status: 'Active', scope: 'Sector 4 Apartments' }
            ]
          }
        ]
      },
      {
        id: 'node-ward-13',
        name: 'Pooja Deshmukh',
        role: 'Coordinator',
        designation: 'Ward Coordinator — Ward 13',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        teamCount: 12,
        progress: 86,
        status: 'Active',
        scope: 'Ward 13 (Kotla Mubarakpur)',
        children: [
          {
            id: 'node-booth-110',
            name: 'Suresh Negi',
            role: 'Volunteer',
            designation: 'Booth Captain — Booth 110',
            avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
            teamCount: 4,
            progress: 82,
            status: 'Active',
            scope: 'Booth #110 (Gurudwara Hall)',
            children: [
              { id: 'node-vol-06', name: 'Arjun Bansal', role: 'Volunteer', designation: 'Canvasser (Vol 06)', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80', teamCount: 1, progress: 78, status: 'Active', scope: 'Main Bazaar' },
              { id: 'node-vol-07', name: 'Neha Gupta', role: 'Volunteer', designation: 'Canvasser (Vol 07)', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', teamCount: 1, progress: 85, status: 'Active', scope: 'Residential Pocket B' }
            ]
          }
        ]
      },
      {
        id: 'node-outreach',
        name: 'Karan Mehra',
        role: 'Coordinator',
        designation: 'Community Outreach Lead',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        teamCount: 8,
        progress: 89,
        status: 'Active',
        scope: 'Artisan & Weaver Clusters',
        children: [
          { id: 'node-out-01', name: 'Meera Rajput', role: 'Volunteer', designation: 'Outreach Volunteer', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80', teamCount: 1, progress: 91, status: 'Active', scope: 'Handloom Guild' },
          { id: 'node-out-02', name: 'Vikas Taneja', role: 'Volunteer', designation: 'Outreach Volunteer', avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80', teamCount: 1, progress: 86, status: 'Active', scope: 'Youth Sports Clubs' }
        ]
      }
    ]
  },

  // Imran Ahmad's Hierarchy (Candidate: Not Assigned - Internal Research)
  'asg-internal-01': {
    id: 'node-root-imran',
    name: 'Imran Ahmad',
    role: 'Campaign Manager',
    designation: 'Research Operations Lead (No Candidate)',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    teamCount: 128,
    progress: 82,
    status: 'Active',
    scope: 'Okhla AC (Wards 188-190)',
    children: [
      {
        id: 'node-sup-01',
        name: 'Tariq Anwar',
        role: 'Coordinator',
        designation: 'Research Field Supervisor — Ward 188',
        avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
        teamCount: 45,
        progress: 85,
        status: 'Active',
        scope: 'Zakir Nagar & Jamia Nagar',
        children: [
          {
            id: 'node-booth-zk14',
            name: 'Farheen Malik',
            role: 'Volunteer',
            designation: 'Demographic Surveyor — Booth #14',
            avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
            teamCount: 8,
            progress: 88,
            status: 'Active',
            scope: 'Booth #14 Jamia Community',
            children: [
              { id: 'node-srv-01', name: 'Adnan Siddiqui', role: 'Volunteer', designation: 'Surveyor (Vol 01)', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80', teamCount: 1, progress: 90, status: 'Active', scope: 'Lane 1-4' },
              { id: 'node-srv-02', name: 'Nida Fatima', role: 'Volunteer', designation: 'Surveyor (Vol 02)', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', teamCount: 1, progress: 86, status: 'Active', scope: 'Lane 5-8' }
            ]
          }
        ]
      },
      {
        id: 'node-sup-02',
        name: 'Zubair Qureshi',
        role: 'Coordinator',
        designation: 'Field Supervisor — Ward 189',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        teamCount: 52,
        progress: 80,
        status: 'Active',
        scope: 'Batla House & Shaheen Bagh',
        children: [
          { id: 'node-srv-03', name: 'Wasim Akram', role: 'Volunteer', designation: 'Booth Incharge — Booth #48', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80', teamCount: 12, progress: 82, status: 'Active', scope: 'Shaheen Bagh Pocket A' }
        ]
      }
    ]
  }
};

// Scoped Tasks strictly tied to Campaign Manager assignments
export const SCOPED_TASKS = [
  {
    id: 'tsk-cm-001',
    assignmentId: 'asg-ls-01',
    title: 'Door-to-Door Voter Survey & Issue Mapping',
    area: 'Booth #110 (Gurudwara Hall)',
    assignedToId: 'tm-102',
    assignedToName: 'Sana Khan',
    assignedToRole: 'Ground Canvasser',
    deadline: '2026-08-20T18:00:00Z',
    deadlineFormatted: '20 Aug, 6:00 PM',
    priority: 'High',
    status: 'In Progress', // 'In Progress', 'Completed', 'Under Review', 'Correction Requested', 'Pending'
    targetDoors: 100,
    completedDoors: 64,
    surveysDone: 48,
    completionPercent: 64,
    notes: 'Verify voter voter-ID status and record primary municipal concerns.',
    reviewNotes: null,
    createdAt: '2026-08-16T10:00:00Z'
  },
  {
    id: 'tsk-cm-002',
    assignmentId: 'asg-ls-01',
    title: 'Senior Citizen Postal Ballot & Welfare Canvassing',
    area: 'Booth #101 (Govt Girls School)',
    assignedToId: 'tm-101',
    assignedToName: 'Amit Kumar',
    assignedToRole: 'Booth Captain',
    deadline: '2026-08-21T17:00:00Z',
    deadlineFormatted: '21 Aug, 5:00 PM',
    priority: 'Urgent',
    status: 'Under Review',
    targetDoors: 80,
    completedDoors: 78,
    surveysDone: 72,
    completionPercent: 97.5,
    notes: 'Identify eligible 80+ senior citizens who wish to opt for home voting assistance.',
    reviewNotes: 'Pending final cross-check with ECI Form 12D list.',
    createdAt: '2026-08-17T09:00:00Z'
  },
  {
    id: 'tsk-cm-003',
    assignmentId: 'asg-ls-01',
    title: 'Handloom Artisan Community Meeting Mobilization',
    area: 'Ward 12 (Aliganj Artisan Cluster)',
    assignedToId: 'tm-103',
    assignedToName: 'Ravi Singh',
    assignedToRole: 'Ward Coordinator',
    deadline: '2026-08-19T20:00:00Z',
    deadlineFormatted: '19 Aug, 8:00 PM',
    priority: 'Medium',
    status: 'Completed',
    targetDoors: 150,
    completedDoors: 150,
    surveysDone: 110,
    completionPercent: 100,
    notes: 'Distributed candidate manifesto flyers and booked community hall.',
    reviewNotes: 'Approved by Rahul Kumar on Aug 19.',
    createdAt: '2026-08-15T11:00:00Z'
  },
  {
    id: 'tsk-cm-004',
    assignmentId: 'asg-internal-01',
    title: 'Youth Unemployment & Skill Training Demand Survey',
    area: 'Ward 188 (Zakir Nagar Booths 10-18)',
    assignedToId: 'tm-202',
    assignedToName: 'Farheen Malik',
    assignedToRole: 'Demographic Surveyor',
    deadline: '2026-08-22T19:00:00Z',
    deadlineFormatted: '22 Aug, 7:00 PM',
    priority: 'High',
    status: 'In Progress',
    targetDoors: 120,
    completedDoors: 85,
    surveysDone: 76,
    completionPercent: 70.8,
    notes: 'Non-partisan ground research on education vs job placement ratios.',
    reviewNotes: null,
    createdAt: '2026-08-18T10:00:00Z'
  }
];
