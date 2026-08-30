/**
 * Candidate Dashboard - Master Data Model & Scoped Presets
 * Supporting Multi-Level Elections (Lok Sabha MP, Vidhan Sabha MLA, Municipal Councillor)
 * Strict Zero Cross-Candidate Data Leakage Architecture
 */

export const CANDIDATE_PRESETS = [
  {
    id: 'usr-cand-1787300039192', // A syed - AAP Candidate (Vidhan Sabha / Assembly)
    userId: 'usr-cand-1787300039192',
    name: 'A syed',
    title: 'A syed (AAP Candidate)',
    party: 'Aam Aadmi Party (AAP)',
    partyShort: 'AAP',
    partySymbolUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Aam_Aadmi_Party_logo_%28English%29.svg/320px-Aam_Aadmi_Party_logo_%28English%29.svg.png',
    electionType: 'assembly',
    electionTypeName: 'Vidhan Sabha (Assembly Election)',
    constituencyType: 'AC',
    parliamentaryConstituency: 'East Delhi Parliamentary Constituency (PC #03)',
    assemblyConstituency: 'Okhla Assembly Constituency (AC #54)',
    constituencyId: 'ac-dl-okhla-54',
    constituencyName: 'Okhla Assembly Constituency',
    state: 'Delhi (NCT)',
    slogan: 'Empowering Local Wards, Quality Public Education & Healthcare For All',
    biography: 'Dedicated grassroots political leader and Aam Aadmi Party (AAP) candidate committed to transparent governance, infrastructure development, healthcare accessibility, and youth welfare in Okhla.',
    contact: {
      email: 'aftabsyyed007@gmail.com',
      phone: '+91 98765 43210',
      officeAddress: 'AAP Campaign Central Office, Main Road, Jamia Nagar / Okhla, New Delhi 110025',
      website: 'https://aamaadmiparty.org',
      social: {
        twitter: '@ASyed_AAP',
        facebook: 'ASyedOfficial',
        instagram: '@asyed_aap_okhla',
        youtube: 'ASyedCampaign'
      }
    },
    profilePhotoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    cloudinaryPublicId: 'candidates/a_syed_profile_v1',
    readinessScore: 86,
    readinessBreakdown: {
      overall: 86,
      organization: 88,
      booth: 85,
      volunteer: 87,
      budget: 80,
      digital: 90
    }
  },
  {
    id: 'cand-002', // Dr. Ananya Verma - MLA Candidate (Vidhan Sabha)
    userId: 'usr-cand1',
    name: 'Dr. Ananya Verma',
    title: 'Dr. Ananya Verma (MLA Candidate)',
    party: 'Independent / Progressive Democratic Front',
    partyShort: 'PDF',
    partySymbolUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=100&auto=format&fit=crop&q=80',
    electionType: 'assembly',
    electionTypeName: 'Vidhan Sabha (Assembly Election)',
    constituencyType: 'AC', // Fixed single Assembly Constituency
    parliamentaryConstituency: 'Varanasi Parliamentary Constituency (PC #77)',
    assemblyConstituency: 'Varanasi Cantt. Assembly Constituency (AC #390)',
    constituencyId: 'ac-vns-390',
    constituencyName: 'Varanasi Cantt.',
    state: 'Uttar Pradesh',
    slogan: 'Empowering Every Ward, Transparent Development for All',
    biography: 'Physician, Social Reformer and Community Leader dedicated to healthcare accessibility, civic hygiene, handloom artisan welfare, and youth skill empowerment across Varanasi.',
    contact: {
      email: 'ananya.verma@campaign.in',
      phone: '+91 98112 23344',
      officeAddress: 'Campaign HQ, B-14 Ravindrapuri Extension, Varanasi, UP 221005',
      website: 'https://ananyaverma.in',
      social: {
        twitter: '@AnanyaV_VNS',
        facebook: 'AnanyaVermaOfficial',
        instagram: '@ananya_for_vns',
        youtube: 'DrAnanyaVermaVNS'
      }
    },
    profilePhotoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
    cloudinaryPublicId: 'candidates/ananya_verma_profile_v1',
    readinessScore: 78,
    readinessBreakdown: {
      overall: 78,
      organization: 84,
      booth: 81,
      volunteer: 76,
      budget: 68,
      digital: 82
    }
  },
  {
    id: 'cand-001', // Vikramaditya Roy - MP Candidate (Lok Sabha)
    userId: 'usr-cand2',
    name: 'Vikramaditya Roy',
    title: 'Vikramaditya Roy (MP Candidate)',
    party: 'Progressive Democratic Front',
    partyShort: 'PDF',
    partySymbolUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=100&auto=format&fit=crop&q=80',
    electionType: 'lok_sabha',
    electionTypeName: 'Lok Sabha (Parliamentary Election)',
    constituencyType: 'PC', // Parliamentary containing multiple ACs
    parliamentaryConstituency: 'New Delhi Parliamentary Constituency (PC #04)',
    assemblyConstituency: 'Covering 10 Assembly Constituencies (New Delhi, Kasturba Nagar, Malviya Nagar, RK Puram, etc.)',
    constituencyId: 'pc-delhi-01',
    constituencyName: 'New Delhi Parliamentary',
    state: 'Delhi (NCT)',
    slogan: 'Progressive Governance, Modern Public Transit & Inclusive Growth',
    biography: 'Economist, former public policy advisor, and national parliamentary candidate working towards green urban infrastructure, air pollution mitigation, and quality education.',
    contact: {
      email: 'vikram.roy@campaign.in',
      phone: '+91 98101 99887',
      officeAddress: 'Central Campaign Office, Barakhamba Road, Connaught Place, New Delhi 110001',
      website: 'https://vikramadityaroy.in',
      social: {
        twitter: '@VikramRoyDelhi',
        facebook: 'VikramadityaRoyDelhi',
        instagram: '@vikramaditya_delhi',
        youtube: 'VikramadityaRoyMP'
      }
    },
    profilePhotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    cloudinaryPublicId: 'candidates/vikramaditya_roy_v1',
    readinessScore: 82,
    readinessBreakdown: {
      overall: 82,
      organization: 88,
      booth: 79,
      volunteer: 85,
      budget: 74,
      digital: 86
    }
  }
];

// Profile Change Requests for Sensitive Information Approval Workflow
export const INITIAL_PROFILE_CHANGE_REQUESTS = [
  {
    id: 'pcr-001',
    candidateId: 'cand-002',
    candidateName: 'Dr. Ananya Verma',
    submittedAt: '2026-08-18T10:30:00Z',
    reviewedAt: '2026-08-18T14:15:00Z',
    status: 'approved',
    fieldsChanged: {
      slogan: {
        oldValue: 'Transforming Varanasi Together',
        newValue: 'Empowering Every Ward, Transparent Development for All'
      }
    },
    reviewedBy: 'Rajesh Sharma (System Admin)',
    rejectionReason: null
  },
  {
    id: 'pcr-002',
    candidateId: 'cand-002',
    candidateName: 'Dr. Ananya Verma',
    submittedAt: '2026-08-19T09:00:00Z',
    reviewedAt: null,
    status: 'pending',
    fieldsChanged: {
      biography: {
        oldValue: 'Physician and social worker in Varanasi.',
        newValue: 'Physician, Social Reformer and Community Leader dedicated to healthcare accessibility, civic hygiene, handloom artisan welfare, and youth skill empowerment across Varanasi.'
      },
      officeAddress: {
        oldValue: 'Godowlia Road, Varanasi',
        newValue: 'Campaign HQ, B-14 Ravindrapuri Extension, Varanasi, UP 221005'
      }
    },
    reviewedBy: null,
    rejectionReason: null
  },
  {
    id: 'pcr-003',
    candidateId: 'cand-002',
    candidateName: 'Dr. Ananya Verma',
    submittedAt: '2026-08-12T16:00:00Z',
    reviewedAt: '2026-08-13T11:00:00Z',
    status: 'rejected',
    fieldsChanged: {
      party: {
        oldValue: 'Independent / Progressive Front',
        newValue: 'National United Coalition'
      }
    },
    reviewedBy: 'Chief Administrator',
    rejectionReason: 'Formal party nomination letter with EC Symbol Authorization (Form 2A) required before modifying registered party name.'
  }
];

// Scoped Constituency Demographics & Electoral Structure
export const CONSTITUENCY_DETAILS_MAP = {
  'ac-dl-okhla-54': {
    id: 'ac-dl-okhla-54',
    name: 'Okhla Assembly Constituency (AC #54)',
    type: 'Vidhan Sabha Assembly Segment',
    pcParent: 'East Delhi Parliamentary (PC #03)',
    state: 'Delhi (NCT)',
    demographics: {
      totalPopulation: 395000,
      registeredVoters: 338500,
      maleVoters: 182400,
      femaleVoters: 155980,
      otherVoters: 120,
      genderRatio: 855,
      literacyRate: 84.6,
      urbanPercent: 95,
      ruralPercent: 5,
      ageGroups: [
        { label: '18-25 (First Time & Youth)', count: 74470, percentage: 22 },
        { label: '26-35 (Young Professionals & Working)', count: 108320, percentage: 32 },
        { label: '36-50 (Established Families)', count: 98165, percentage: 29 },
        { label: '51-65 (Mature Voters)', count: 37235, percentage: 11 },
        { label: '65+ (Senior Citizens)', count: 20310, percentage: 6 }
      ],
      communitySegments: [
        { name: 'Minority & Artisan Enclaves (Jamia / Zakir Nagar / Batla House)', percentage: 48, count: 162480 },
        { name: 'OBC & Urban Working Class', percentage: 24, count: 81240 },
        { name: 'General (Trader / Professional Colonies)', percentage: 18, count: 60930 },
        { name: 'SC / ST', percentage: 8, count: 27080 },
        { name: 'Others & Student Residents', percentage: 2, count: 6770 }
      ]
    },
    electoralStructure: {
      totalBooths: 342,
      coveredBooths: 298,
      partiallyCoveredBooths: 32,
      uncoveredBooths: 12,
      totalWards: 16,
      totalZones: 4,
      avgVotersPerBooth: 989,
      zones: [
        {
          id: 'zone-1',
          name: 'Zone 1: Jamia Nagar & Batla House Core',
          wardsCount: 4,
          boothsCount: 94,
          coveredBooths: 88,
          voterCount: 92400,
          leadManager: 'Mohd. Tariq',
          coveragePercent: 94
        },
        {
          id: 'zone-2',
          name: 'Zone 2: Abul Fazal Enclave & Shaheen Bagh',
          wardsCount: 4,
          boothsCount: 88,
          coveredBooths: 80,
          voterCount: 86500,
          leadManager: 'Rahul Kumar',
          coveragePercent: 91
        },
        {
          id: 'zone-3',
          name: 'Zone 3: Okhla Industrial Area & Jasola Vihar',
          wardsCount: 4,
          boothsCount: 84,
          coveredBooths: 72,
          voterCount: 84200,
          leadManager: 'Amit Verma',
          coveragePercent: 86
        },
        {
          id: 'zone-4',
          name: 'Zone 4: Sarita Vihar & Madanpur Khadar Extension',
          wardsCount: 4,
          boothsCount: 76,
          coveredBooths: 58,
          voterCount: 75400,
          leadManager: 'Suresh Patel',
          coveragePercent: 76
        }
      ]
    },
    historicalResults: [
      {
        year: 2020,
        winner: 'Amanatullah Khan (AAP)',
        winnerVotes: 130367,
        winnerVoteShare: 66.0,
        runnerUp: 'Brahm Singh (BJP)',
        runnerUpVotes: 58540,
        runnerUpVoteShare: 29.7,
        margin: 71827,
        turnout: 58.9,
        notaVotes: 1240
      },
      {
        year: 2015,
        winner: 'Amanatullah Khan (AAP)',
        winnerVotes: 104271,
        winnerVoteShare: 62.6,
        runnerUp: 'Brahm Singh (BJP)',
        runnerUpVotes: 39739,
        runnerUpVoteShare: 23.8,
        margin: 64532,
        turnout: 60.5,
        notaVotes: 980
      }
    ]
  },
  'ac-vns-390': {
    id: 'ac-vns-390',
    name: 'Varanasi Cantt. Assembly Constituency',
    type: 'Vidhan Sabha Assembly Segment',
    pcParent: 'Varanasi Parliamentary (PC #77)',
    state: 'Uttar Pradesh',
    demographics: {
      totalPopulation: 428000,
      registeredVoters: 362450,
      maleVoters: 194200,
      femaleVoters: 168120,
      otherVoters: 130,
      genderRatio: 865,
      literacyRate: 81.4,
      urbanPercent: 78,
      ruralPercent: 22,
      ageGroups: [
        { label: '18-25 (First Time & Youth)', count: 72490, percentage: 20 },
        { label: '26-35 (Young Working)', count: 108735, percentage: 30 },
        { label: '36-50 (Established Families)', count: 112360, percentage: 31 },
        { label: '51-65 (Mature Voters)', count: 47120, percentage: 13 },
        { label: '65+ (Senior Citizens)', count: 21745, percentage: 6 }
      ],
      communitySegments: [
        { name: 'OBC (Yadav, Kurmi, Patel, Maurya)', percentage: 31, count: 112350 },
        { name: 'General (Brahmin, Bania, Rajput)', percentage: 29, count: 105110 },
        { name: 'Minorities (Weaver Communities)', percentage: 22, count: 79740 },
        { name: 'SC / ST', percentage: 14, count: 50740 },
        { name: 'Others & Migrant Residents', percentage: 4, count: 14510 }
      ]
    },
    electoralStructure: {
      totalBooths: 384,
      coveredBooths: 312,
      partiallyCoveredBooths: 48,
      uncoveredBooths: 24,
      totalWards: 18,
      totalZones: 4,
      avgVotersPerBooth: 944,
      zones: [
        {
          id: 'zone-1',
          name: 'Zone 1: Cantt. Urban & Railway Cluster',
          wardsCount: 5,
          boothsCount: 104,
          coveredBooths: 94,
          voterCount: 98200,
          leadManager: 'Amit Verma',
          coveragePercent: 90
        },
        {
          id: 'zone-2',
          name: 'Zone 2: Heritage Ghats & Commercial Core',
          wardsCount: 4,
          boothsCount: 96,
          coveredBooths: 82,
          voterCount: 91400,
          leadManager: 'Rahul Kumar',
          coveragePercent: 85
        },
        {
          id: 'zone-3',
          name: 'Zone 3: Artisan & Weaver Enclaves (Madanpura-Lallapura)',
          wardsCount: 5,
          boothsCount: 110,
          coveredBooths: 80,
          voterCount: 102500,
          leadManager: 'Mohd. Tariq',
          coveragePercent: 72
        },
        {
          id: 'zone-4',
          name: 'Zone 4: Outer Semi-Rural & Expanding Suburbs',
          wardsCount: 4,
          boothsCount: 74,
          coveredBooths: 56,
          voterCount: 70350,
          leadManager: 'Suresh Patel',
          coveragePercent: 75
        }
      ]
    },
    historicalResults: [
      {
        year: 2022,
        winner: 'Saurabh Srivastava (BJP)',
        winnerVotes: 147833,
        winnerVoteShare: 60.1,
        runnerUp: 'Pooja Yadav (SP)',
        runnerUpVotes: 80989,
        runnerUpVoteShare: 32.9,
        margin: 66844,
        turnout: 58.4,
        notaVotes: 1980
      },
      {
        year: 2017,
        winner: 'Saurabh Srivastava (BJP)',
        winnerVotes: 132609,
        winnerVoteShare: 57.8,
        runnerUp: 'Anil Srivastava (INC)',
        runnerUpVotes: 71283,
        runnerUpVoteShare: 31.1,
        margin: 61326,
        turnout: 59.2,
        notaVotes: 2150
      },
      {
        year: 2012,
        winner: 'Jyotsana Srivastava (BJP)',
        winnerVotes: 57906,
        winnerVoteShare: 38.6,
        runnerUp: 'Anil Srivastava (INC)',
        runnerUpVotes: 45115,
        runnerUpVoteShare: 30.1,
        margin: 12791,
        turnout: 51.5,
        notaVotes: 0
      }
    ]
  },
  'pc-delhi-01': {
    id: 'pc-delhi-01',
    name: 'New Delhi Parliamentary Constituency',
    type: 'Lok Sabha Parliamentary Segment (10 ACs)',
    pcParent: 'NCT of Delhi (PC #04)',
    state: 'Delhi (NCT)',
    demographics: {
      totalPopulation: 1720000,
      registeredVoters: 1485000,
      maleVoters: 812000,
      femaleVoters: 672800,
      otherVoters: 200,
      genderRatio: 828,
      literacyRate: 89.2,
      urbanPercent: 96,
      ruralPercent: 4,
      ageGroups: [
        { label: '18-25 (Youth & University)', count: 326700, percentage: 22 },
        { label: '26-35 (Tech & Services)', count: 475200, percentage: 32 },
        { label: '36-50 (Government & Private)', count: 415800, percentage: 28 },
        { label: '51-65 (Senior Staff)', count: 178200, percentage: 12 },
        { label: '65+ (Elders)', count: 89100, percentage: 6 }
      ],
      communitySegments: [
        { name: 'Government Employees & Families', percentage: 34, count: 504900 },
        { name: 'Traders, Bania & Business Community', percentage: 26, count: 386100 },
        { name: 'Migrant Workforce & Informal Sector', percentage: 22, count: 326700 },
        { name: 'Minorities & Diverse Enclaves', percentage: 12, count: 178200 },
        { name: 'Others', percentage: 6, count: 89100 }
      ]
    },
    electoralStructure: {
      totalBooths: 1420,
      coveredBooths: 1140,
      partiallyCoveredBooths: 180,
      uncoveredBooths: 100,
      totalWards: 48,
      totalZones: 10,
      avgVotersPerBooth: 1045,
      zones: [
        {
          id: 'zone-nd-1',
          name: 'New Delhi AC (CP, Lutyens & Gole Market)',
          wardsCount: 5,
          boothsCount: 140,
          coveredBooths: 125,
          voterCount: 145000,
          leadManager: 'Rahul Kumar',
          coveragePercent: 89
        },
        {
          id: 'zone-nd-2',
          name: 'Kasturba Nagar AC (South Extension & Sewa Nagar)',
          wardsCount: 4,
          boothsCount: 135,
          coveredBooths: 112,
          voterCount: 138000,
          leadManager: 'Amit Verma',
          coveragePercent: 83
        },
        {
          id: 'zone-nd-3',
          name: 'Malviya Nagar AC (Hauz Khas & Saket)',
          wardsCount: 5,
          boothsCount: 155,
          coveredBooths: 130,
          voterCount: 162000,
          leadManager: 'Priya Nair',
          coveragePercent: 84
        }
      ]
    },
    historicalResults: [
      {
        year: 2024,
        winner: 'Bansuri Swaraj (BJP)',
        winnerVotes: 453185,
        winnerVoteShare: 53.4,
        runnerUp: 'Somnath Bharti (AAP)',
        runnerUpVotes: 374815,
        runnerUpVoteShare: 44.2,
        margin: 78370,
        turnout: 55.4,
        notaVotes: 4620
      },
      {
        year: 2019,
        winner: 'Meenakshi Lekhi (BJP)',
        winnerVotes: 504206,
        winnerVoteShare: 54.8,
        runnerUp: 'Ajay Maken (INC)',
        runnerUpVotes: 247702,
        runnerUpVoteShare: 26.9,
        margin: 256504,
        turnout: 56.9,
        notaVotes: 6601
      }
    ]
  }
};

// Candidate Tasks - Personal Queue vs Campaign Manager Tasks
export const INITIAL_CANDIDATE_TASKS = [
  {
    id: 'ct-001',
    candidateId: 'cand-002',
    type: 'personal', // 'personal' (Candidate's Own Task)
    title: 'Address Grand Handloom & Artisan Federation Convention',
    description: 'Deliver keynote on ₹15 Crore solar loom subsidy, zero-electricity surcharge pledge, and export credit guarantee.',
    location: 'Weavers Cultural Complex, Madanpura',
    priority: 'Urgent',
    status: 'In Progress',
    dueDate: '2026-08-21T11:00:00Z',
    assignedTo: 'Self (Candidate)',
    category: 'Public Address'
  },
  {
    id: 'ct-002',
    candidateId: 'cand-002',
    type: 'personal',
    title: 'Review Ward 4 Cleanliness & Sewer Overhaul Petition',
    description: 'Meet 12 Resident Welfare Association (RWA) delegates from Ravindrapuri & Lanka to sign community development charter.',
    location: 'Campaign HQ Conference Hall',
    priority: 'High',
    status: 'Pending',
    dueDate: '2026-08-22T16:30:00Z',
    assignedTo: 'Self (Candidate)',
    category: 'Community Meeting'
  },
  {
    id: 'ct-003',
    candidateId: 'cand-002',
    type: 'personal',
    title: 'Press Briefing: Unveiling Youth Employment & IT Park Manifesto',
    description: 'Release 10-point local manifesto with regional press journalists and educational leaders.',
    location: 'Press Club of Varanasi',
    priority: 'High',
    status: 'Pending',
    dueDate: '2026-08-23T14:00:00Z',
    assignedTo: 'Self (Candidate)',
    category: 'Media Briefing'
  },
  {
    id: 'ct-004',
    candidateId: 'cand-002',
    type: 'personal',
    title: 'ECI Campaign Expenditure Third Interim Audit Sign-Off',
    description: 'Verify and authorize bank statement ledger reconciliation with Chief Election Agent.',
    location: 'Campaign Finance Desk',
    priority: 'Medium',
    status: 'Completed',
    dueDate: '2026-08-18T18:00:00Z',
    assignedTo: 'Self (Candidate)',
    category: 'Statutory Compliance'
  },
  {
    id: 'ct-005',
    candidateId: 'cand-002',
    type: 'personal',
    title: 'Youth Sports Academy & Ghat Marathon Inspection',
    description: 'Attend inaugural youth mini-marathon at Assi Ghat; distribute prizes and announce sports infrastructure pledge.',
    location: 'Assi Ghat Stage',
    priority: 'Low',
    status: 'Overdue',
    dueDate: '2026-08-19T07:00:00Z',
    assignedTo: 'Self (Candidate)',
    category: 'Youth Event'
  }
];

// Campaign Manager Tasks delegated by Candidate
export const INITIAL_CM_TASKS = [
  {
    id: 'cmt-101',
    candidateId: 'cand-002',
    title: 'Conduct Intensive Door-to-Door Voter Sentiment Survey',
    description: 'Execute structured 6-point survey capturing voter priorities on inflation, drainage, and streetlights across 32 booths.',
    assignedManagerId: 'cm-amit-verma',
    assignedManagerName: 'Amit Verma',
    managerDesignation: 'Zonal Campaign Incharge',
    operationalScope: 'Zone 1: Connaught Place & Commercial Core',
    priority: 'High',
    status: 'In Progress', // 'Pending', 'In Progress', 'Submitted for Review', 'Completed', 'Overdue'
    startDate: '2026-08-15',
    dueDate: '2026-08-25',
    boothsRelated: 'Booths #10 to #42',
    submissionNotes: null,
    attachmentUrl: null,
    reviewFeedback: null,
    progressPercent: 68
  },
  {
    id: 'cmt-102',
    candidateId: 'cand-002',
    title: 'Recruit & Verify 15 Polling Booth Agents for Uncovered Booths',
    description: 'Identify resident youth volunteers, verify voter ID cards, and register them in booth WhatsApp dispatch list.',
    assignedManagerId: 'cm-amit-verma',
    assignedManagerName: 'Amit Verma',
    managerDesignation: 'Zonal Campaign Incharge',
    operationalScope: 'Wards 12-14 (Outer Perimeter)',
    priority: 'Urgent',
    status: 'Submitted for Review',
    startDate: '2026-08-14',
    dueDate: '2026-08-20',
    boothsRelated: 'Booths #88 to #102',
    submissionNotes: 'All 15 booth agents onboarded, phone verified, and trained on EVM mock drill procedures.',
    attachmentUrl: 'https://docs.campaign.in/booth_agent_roster_w12.pdf',
    reviewFeedback: null,
    progressPercent: 100
  },
  {
    id: 'cmt-103',
    candidateId: 'cand-002',
    title: 'Organize Morning Tea & Conversation (Chai Pe Charcha) with Market Associations',
    description: 'Coordinate venue, loudspeaker permits from SDM, and invite 80 shopkeepers from Godowlia Market.',
    assignedManagerId: 'cm-rahul-kumar',
    assignedManagerName: 'Rahul Kumar',
    managerDesignation: 'Ground Operations Manager',
    operationalScope: 'Zone 2: Heritage Ghats Core',
    priority: 'High',
    status: 'Pending',
    startDate: '2026-08-22',
    dueDate: '2026-08-24',
    boothsRelated: 'Booths #55 to #68',
    submissionNotes: null,
    attachmentUrl: null,
    reviewFeedback: null,
    progressPercent: 20
  },
  {
    id: 'cmt-104',
    candidateId: 'cand-002',
    title: 'Distribute 5,000 Local Manifesto Pamphlets in Weaver Clusters',
    description: 'Ensure pamphlets with Hindi & Urdu summaries reach every household in Madanpura & Lallapura.',
    assignedManagerId: 'cm-rahul-kumar',
    assignedManagerName: 'Rahul Kumar',
    managerDesignation: 'Ground Operations Manager',
    operationalScope: 'Zone 3: Artisan Enclaves',
    priority: 'Medium',
    status: 'Completed',
    startDate: '2026-08-10',
    dueDate: '2026-08-16',
    boothsRelated: 'Booths #110 to #140',
    submissionNotes: 'Completed door-to-door distribution with 18 field volunteers; verified by geolocation logs.',
    attachmentUrl: 'https://docs.campaign.in/pamphlet_distribution_log.pdf',
    reviewFeedback: 'Excellent work; high recall observed during today morning stroll.',
    progressPercent: 100
  },
  {
    id: 'cmt-105',
    candidateId: 'cand-002',
    title: 'Resolve Water Logging Grievance Escalation in Ward 7',
    description: 'Coordinate with Municipal Zonal Engineer to unclog main drainage culvert before candidate roadshow.',
    assignedManagerId: 'cm-amit-verma',
    assignedManagerName: 'Amit Verma',
    managerDesignation: 'Zonal Campaign Incharge',
    operationalScope: 'Ward 7 (Lanka Crossing)',
    priority: 'Urgent',
    status: 'Overdue',
    startDate: '2026-08-16',
    dueDate: '2026-08-19',
    boothsRelated: 'Booths #24 to #28',
    submissionNotes: 'Awaiting heavy suction vehicle from Municipal Corporation depot.',
    attachmentUrl: null,
    reviewFeedback: null,
    progressPercent: 40
  }
];

// Today's Campaign Activities & Candidate Schedule
export const TODAY_CAMPAIGN_ACTIVITIES = [
  {
    id: 'act-001',
    time: '08:30 AM - 10:30 AM',
    title: 'Morning Ghat Walk & Senior Citizens Interaction',
    type: 'Public Outreach',
    location: 'Assi Ghat Promenade & Yoga Pavilions',
    attendance: '~320 Citizens',
    status: 'completed',
    volunteersInvolved: 14,
    outcome: 'Warm reception from morning yoga groups; pledged free geriatric health camps in all 18 wards.',
    issuesLogged: 3,
    photos: [
      'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=300&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=300&auto=format&fit=crop&q=80'
    ]
  },
  {
    id: 'act-002',
    time: '11:30 AM - 01:00 PM',
    title: 'Handloom Exporters & Silk Weavers Round Table',
    type: 'Stakeholder Meeting',
    location: 'Chowk Silk Traders Hall, Madanpura',
    attendance: '~85 Master Weavers & Exporters',
    status: 'in_progress',
    volunteersInvolved: 8,
    outcome: 'Ongoing discussion on yarn raw material subsidies and GST simplification.',
    issuesLogged: 5,
    photos: []
  },
  {
    id: 'act-003',
    time: '03:30 PM - 05:00 PM',
    title: 'Door-to-Door Canvassing in Ward 12 (Residential Enclaves)',
    type: 'Door-to-Door',
    location: 'Ravindrapuri Sectors A, B & C',
    attendance: '450+ Households targeted',
    status: 'upcoming',
    volunteersInvolved: 26,
    outcome: 'Target: Distribute 1,200 candidate promise cards and verify voter slip deliveries.',
    issuesLogged: 0,
    photos: []
  },
  {
    id: 'act-004',
    time: '06:30 PM - 08:30 PM',
    title: 'Grand Ward 9 Street Corner Public Meeting (Nukkad Sabha)',
    type: 'Public Rally',
    location: 'Godowlia Main Crossing Intersection',
    attendance: 'Expected 1,500+ attendees',
    status: 'upcoming',
    volunteersInvolved: 45,
    outcome: 'Keynote speech on urban infrastructure, clean water, and civic security.',
    issuesLogged: 0,
    photos: []
  }
];

// Upcoming Campaign Programs
export const UPCOMING_CAMPAIGN_PROGRAMS = [
  {
    id: 'prog-001',
    date: '2026-08-22',
    time: '10:00 AM - 02:00 PM',
    title: 'Mega Youth & Student Rally: "Varanasi of Tomorrow"',
    type: 'Mass Rally',
    venue: 'Sigra Stadium Grounds',
    expectedTurnout: '8,000+ Students & Youth',
    leadCoordinator: 'Rahul Kumar (Youth Wing)',
    status: 'confirmed',
    permitsReceived: true,
    budgetAllocated: '₹3,50,000'
  },
  {
    id: 'prog-002',
    date: '2026-08-24',
    time: '04:00 PM - 07:00 PM',
    title: 'Women Voters Convention: Matru Shakti Samvad',
    type: 'Townhall',
    venue: 'Town Hall Auditorium, Maidagin',
    expectedTurnout: '2,500+ Women & SHG Members',
    leadCoordinator: 'Priya Sharma (Women Wing)',
    status: 'confirmed',
    permitsReceived: true,
    budgetAllocated: '₹2,10,000'
  },
  {
    id: 'prog-003',
    date: '2026-08-26',
    time: '05:00 PM - 09:00 PM',
    title: 'Grand Torchlight March across 8 Heritage Ghats',
    type: 'Padyatra',
    venue: 'Assi Ghat to Dashashwamedh Ghat',
    expectedTurnout: '5,000+ Supporters',
    leadCoordinator: 'Amit Verma',
    status: 'pending_police_clearance',
    permitsReceived: false,
    budgetAllocated: '₹1,80,000'
  }
];

// Completed Activities Log
export const COMPLETED_ACTIVITIES_LOG = [
  {
    id: 'comp-001',
    date: '2026-08-17',
    title: 'Doctors & Healthcare Professionals Dialogue',
    location: 'IMA Hall, Lahurabir',
    attendance: '240 Medical Practitioners',
    volunteersInvolved: 12,
    outcome: 'Unanimous resolution passed by 60 clinic heads supporting health infrastructure manifesto.',
    issuesIdentified: 'Shortage of primary trauma centers in outer wards',
    photoUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=300&auto=format&fit=crop&q=80'
  },
  {
    id: 'comp-002',
    date: '2026-08-15',
    title: 'Independence Day Harmony March & Flag Hoisting',
    location: 'Lanka Malviya Statue to BHU Gate',
    attendance: '3,800 Citizens',
    volunteersInvolved: 55,
    outcome: 'High digital reach (48,000 live views); distributed 2,000 national flags and candidate booklets.',
    issuesIdentified: 'Traffic choke point near Lanka crossing requires flyover proposal',
    photoUrl: 'https://images.unsplash.com/photo-1532375810709-75b1da00537c?w=300&auto=format&fit=crop&q=80'
  },
  {
    id: 'comp-003',
    date: '2026-08-12',
    title: 'Ward 14 Shopkeepers & Small Traders Meet',
    location: 'Chetganj Vyapar Mandal Bhawan',
    attendance: '190 Local Retailers',
    volunteersInvolved: 10,
    outcome: 'Signed commercial ease-of-business pledge against arbitrary municipal fines.',
    issuesIdentified: 'Irregular garbage collection vans causing smell near market entry',
    photoUrl: 'https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=300&auto=format&fit=crop&q=80'
  }
];

// Summarized Survey Findings (Privacy-Safe Aggregates)
export const SURVEY_INTELLIGENCE = {
  totalSurveysConducted: 8640,
  targetCoverage: 11000,
  coveragePercent: 78.5,
  sentimentDistribution: {
    positive: 42,
    neutral: 18,
    negative: 24,
    undecided: 16
  },
  latestTrend: '+6.4% Positive Shift over last 14 days',
  topVoterConcerns: [
    { issue: 'Drinking Water Quality & Low Pressure', percentage: 28, trend: 'stable' },
    { issue: 'Inflation & Rising Cooking Gas Costs', percentage: 24, trend: 'increasing' },
    { issue: 'Youth Unemployment & Paper Leak Concerns', percentage: 21, trend: 'increasing' },
    { issue: 'Drainage Overflows during Monsoon', percentage: 16, trend: 'declining' },
    { issue: 'Healthcare Costs & Dispensary Doctors Shortage', percentage: 11, trend: 'stable' }
  ],
  zoneBreakdown: [
    { zone: 'Zone 1 (Cantt. Urban Core)', surveys: 2840, positive: 48, neutral: 20, negative: 18, undecided: 14, leadCandidateFavored: true },
    { zone: 'Zone 2 (Heritage Ghats Core)', surveys: 2420, positive: 44, neutral: 19, negative: 22, undecided: 15, leadCandidateFavored: true },
    { zone: 'Zone 3 (Artisan & Weaver Enclaves)', surveys: 2180, positive: 39, neutral: 16, negative: 28, undecided: 17, leadCandidateFavored: false },
    { zone: 'Zone 4 (Outer Semi-Rural Wards)', surveys: 1200, positive: 34, neutral: 17, negative: 31, undecided: 18, leadCandidateFavored: false }
  ]
};

// Public Issues Tracker
export const PUBLIC_ISSUES_TRACKER = [
  {
    id: 'iss-01',
    category: 'Water',
    title: 'Contaminated Tap Water & Muddy Discharge in Morning Hours',
    location: 'Ward 4 (Bhelupur, Lane #8)',
    reportsCount: 48,
    priority: 'Critical',
    status: 'In Progress', // 'Open', 'In Progress', 'Resolved', 'Rejected'
    responsibleTeam: 'Zonal Public Works Response Cell',
    leadContact: 'Amit Verma (Manager)',
    reportedDate: '2026-08-16',
    estimatedResolution: '2026-08-21',
    remedialAction: 'Main pipeline junction desilting and municipal valve replacement underway.'
  },
  {
    id: 'iss-02',
    category: 'Drainage',
    title: 'Severe Waterlogging at Lanka Crossing after 30 Mins Rain',
    location: 'Ward 7 (Lanka Commercial Sector)',
    reportsCount: 84,
    priority: 'Critical',
    status: 'Open',
    responsibleTeam: 'Ground Infrastructure Taskforce',
    leadContact: 'Rahul Kumar (Manager)',
    reportedDate: '2026-08-17',
    estimatedResolution: '2026-08-23',
    remedialAction: 'Deployed mobile super-sucker machine; submitted emergency petition to Municipal Commissioner.'
  },
  {
    id: 'iss-03',
    category: 'Electricity',
    title: 'Frequent 3-Hour Unscheduled Voltage Fluctuations & Transformer Sparking',
    location: 'Ward 12 (Ravindrapuri Ext.)',
    reportsCount: 36,
    priority: 'High',
    status: 'In Progress',
    responsibleTeam: 'Utilities Advocacy Desk',
    leadContact: 'Suresh Patel (Ward Lead)',
    reportedDate: '2026-08-14',
    estimatedResolution: '2026-08-20',
    remedialAction: 'UPPCL Executive Engineer visited; new 250kVA transformer installation scheduled.'
  },
  {
    id: 'iss-04',
    category: 'Roads',
    title: 'Deep Potholes and Open Cable Trenches along Godowlia-Dashashwamedh Corridor',
    location: 'Ward 2 (Chowk Commercial Zone)',
    reportsCount: 62,
    priority: 'High',
    status: 'Resolved',
    responsibleTeam: 'Civic Action Brigade',
    leadContact: 'Rahul Kumar (Manager)',
    reportedDate: '2026-08-08',
    estimatedResolution: '2026-08-15',
    remedialAction: 'Cold-mix asphalt patch repairs completed; trench safely backfilled and tiled.'
  },
  {
    id: 'iss-05',
    category: 'Healthcare',
    title: 'Shortage of Anti-Rabies Vaccine & Doctors at Manduadih Primary Health Center',
    location: 'Ward 16 (Manduadih)',
    reportsCount: 29,
    priority: 'Medium',
    status: 'In Progress',
    responsibleTeam: 'Public Health Outreach Team',
    leadContact: 'Dr. Ananya Verma (Candidate Direct Oversight)',
    reportedDate: '2026-08-15',
    estimatedResolution: '2026-08-22',
    remedialAction: 'Candidate sponsored 200 vials via IMA relief trust; stationed 2 volunteer MBBS doctors on rotation.'
  },
  {
    id: 'iss-06',
    category: 'Employment',
    title: 'Demand for Youth Skill Development Center & Competitive Exam Library',
    location: 'Ward 11 (Shivpur-Cantt. Border)',
    reportsCount: 52,
    priority: 'Medium',
    status: 'Open',
    responsibleTeam: 'Youth Policy Wing',
    leadContact: 'Priya Sharma (Youth Lead)',
    reportedDate: '2026-08-12',
    estimatedResolution: '2026-08-30',
    remedialAction: 'Secured leased premises for 100-seater free e-library; opening 1st September.'
  }
];

// AI & Platform Generated Strong & Weak Areas with Actionable Triggers
export const STRATEGY_INSIGHTS = {
  strongAreas: [
    {
      id: 'str-01',
      title: 'Dominant Booth Coverage in Zone 1 (Cantt. Urban Core)',
      description: '90.4% booths fully manned with verified captains and active WhatsApp broadcast loops.',
      metric: '94 / 104 Booths Covered',
      badge: 'High Security'
    },
    {
      id: 'str-02',
      title: 'Surging Youth Volunteer Activity (+18.4% WoW)',
      description: 'First-time voter registration drives across universities and coaching hubs exceeding targets.',
      metric: '1,240 New Registrations',
      badge: 'Momentum'
    },
    {
      id: 'str-03',
      title: 'Strong Positive Sentiment in Ward 5 & Ward 8 (+12% Net)',
      description: 'Favorable recall following the candidate healthcare camp and senior citizens pension facilitation.',
      metric: '62% Positive Sentiment',
      badge: 'Sentiment Lead'
    },
    {
      id: 'str-04',
      title: 'Decisive Lead among Women Self-Help Groups (SHGs)',
      description: 'Direct engagement with 34 women micro-credit groups yielding high volunteer conversion.',
      metric: '74% Group Endorsement',
      badge: 'Voter Anchor'
    }
  ],
  weakAreas: [
    {
      id: 'wk-01',
      title: '14 Polling Booths have Insufficient Volunteer Presence',
      description: 'Outer perimeter wards in Zone 4 lack dedicated 2nd-line booth agents for polling day.',
      severity: 'high',
      location: 'Zone 4 (Booths #340 to #354)',
      recommendedAction: 'Dispatch Zonal Manager Amit Verma with 8 roving campaign assistants to conduct on-spot youth recruitment drive.',
      actionType: 'dispatch_volunteers',
      actionPayload: { zone: 'Zone 4', managerId: 'cm-amit-verma', targetBooths: 14 }
    },
    {
      id: 'wk-02',
      title: 'Negative Sentiment Spike (-7.2%) in Weaver Enclaves (Zone 3)',
      description: 'Rumors regarding power subsidy reduction circulated by rival party creating anxiety.',
      severity: 'critical',
      location: 'Zone 3 (Madanpura-Lallapura)',
      recommendedAction: 'Schedule emergency Candidate Street Corner Townhall and distribute 3,000 stamped pledge cards on zero-electricity surcharge.',
      actionType: 'schedule_townhall',
      actionPayload: { zone: 'Zone 3', location: 'Madanpura Chowk', date: 'Tomorrow 5 PM' }
    },
    {
      id: 'wk-03',
      title: '8 Field Tasks Overdue for More than 48 Hours',
      description: 'Pamphlet distribution and voter slip verification stalled in Wards 13 and 17.',
      severity: 'medium',
      location: 'Wards 13 & 17',
      recommendedAction: 'Send automated escalation nudge to Campaign Manager Rahul Kumar and reassign 4 idle volunteers.',
      actionType: 'escalate_tasks',
      actionPayload: { managerId: 'cm-rahul-kumar', ward: 'Ward 13' }
    },
    {
      id: 'wk-04',
      title: 'Low Door-to-Door Canvassing Velocity in Ward 14',
      description: 'Only 34% of planned households visited versus 75% target milestone.',
      severity: 'medium',
      location: 'Ward 14',
      recommendedAction: 'Incentivize local volunteer squad with top-performing badges and allocate transport fuel support.',
      actionType: 'allocate_support',
      actionPayload: { ward: 'Ward 14', amount: 5000 }
    }
  ]
};

// Campaign Budget Progress (Read-Only for Candidate)
export const CAMPAIGN_BUDGET_PROGRESS = {
  totalAllocated: 5000000, // ₹50,00,000 (50 Lakhs)
  totalSpent: 3150000,    // ₹31,50,000 (31.5 Lakhs)
  totalRemaining: 1850000,// ₹18,50,000 (18.5 Lakhs)
  utilizationPercent: 63.0,
  currency: 'INR',
  currencySymbol: '₹',
  eciExpenditureCap: 4000000, // ₹40 Lakhs statutory limit per assembly
  statutoryComplianceStatus: 'Well within ECI Limit (78.7% of statutory cap)',
  categoryBreakdown: [
    { category: 'Public Events & Rallies', allocated: 1800000, spent: 1240000, percentage: 68.8, color: '#3b82f6' },
    { category: 'Outdoor Hoardings & Print Advertising', allocated: 1200000, spent: 850000, percentage: 70.8, color: '#6366f1' },
    { category: 'Digital, Social & WhatsApp Outreach', allocated: 700000, spent: 420000, percentage: 60.0, color: '#8b5cf6' },
    { category: 'Volunteer Support & Field Kits', allocated: 500000, spent: 310000, percentage: 62.0, color: '#10b981' },
    { category: 'Campaign Vehicles & Fuel Logistics', allocated: 450000, spent: 220000, percentage: 48.8, color: '#f59e0b' },
    { category: 'Publicity Materials & Flags', allocated: 250000, spent: 110000, percentage: 44.0, color: '#ec4899' },
    { category: 'Administrative & Statutory Legal', allocated: 100000, spent: 0, percentage: 0.0, color: '#64748b' }
  ]
};

// Dedicated Notification Center Alerts
export const CANDIDATE_ALERTS = [
  {
    id: 'alt-01',
    category: 'booth',
    severity: 'critical',
    title: '14 Critical Polling Booths Uncovered in Zone 4',
    message: 'Booths #340 to #354 currently have 0 assigned volunteer captains. Polling day coverage at risk.',
    time: '25 mins ago',
    unread: true,
    actionLabel: 'Assign Volunteers',
    actionRoute: 'volunteers'
  },
  {
    id: 'alt-02',
    category: 'survey',
    severity: 'warning',
    title: 'Negative Sentiment Spike in Weaver Clusters (Zone 3)',
    message: 'Recent survey indicates -7.2% decline in support following power tariff rumors.',
    time: '1 hour ago',
    unread: true,
    actionLabel: 'View Survey Breakdown',
    actionRoute: 'surveys'
  },
  {
    id: 'alt-03',
    category: 'campaign',
    severity: 'info',
    title: 'SDM Permit Approved for Sigra Stadium Mega Rally',
    message: 'Official administration clearance received for August 22nd youth rally (8,000 capacity).',
    time: '2 hours ago',
    unread: true,
    actionLabel: 'View Event Details',
    actionRoute: 'campaign'
  },
  {
    id: 'alt-04',
    category: 'task',
    severity: 'warning',
    title: '5 Overdue Field Tasks Require Escalation',
    message: 'Door-to-door pamphlet distribution lagging in Wards 13 and 17.',
    time: '4 hours ago',
    unread: false,
    actionLabel: 'Review CM Tasks',
    actionRoute: 'tasks'
  },
  {
    id: 'alt-05',
    category: 'budget',
    severity: 'info',
    title: 'Budget Milestone Reached (63% Utilized)',
    message: '₹31.50 Lakhs spent out of ₹50.00 Lakhs allocated. Safe buffer remaining for final 7 days.',
    time: 'Yesterday',
    unread: false,
    actionLabel: 'View Budget',
    actionRoute: 'budget'
  },
  {
    id: 'alt-06',
    category: 'approval',
    severity: 'success',
    title: 'Profile Slogan Update Approved by System Admin',
    message: 'Your updated campaign slogan is now live across public voter portals and mobile apps.',
    time: '2 days ago',
    unread: false,
    actionLabel: 'View Profile',
    actionRoute: 'profile'
  }
];
