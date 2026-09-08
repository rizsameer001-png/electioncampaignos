/**
 * Candidate Dashboard - Master Data Model & Scoped Presets
 * Supporting Multi-Level Elections (Lok Sabha MP, Vidhan Sabha MLA, Municipal Councillor)
 * Strict Zero Cross-Candidate Data Leakage Architecture
 */

export const CANDIDATE_PRESETS = [
  {
    id: 'usr-cand-asim-kumar', // Asim kumar - Lok Sabha Candidate (AAP, UP - Kanpur)
    userId: 'usr-cand-asim-kumar',
    name: 'Asim kumar',
    designation: 'Candidate',
    title: 'Asim kumar (Lok Sabha Candidate)',
    party: 'Aam Aadmi Party (AAP)',
    partyShort: 'AAP',
    partySymbolUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Aam_Aadmi_Party_logo_%28English%29.svg/320px-Aam_Aadmi_Party_logo_%28English%29.svg.png',
    electionType: 'lok_sabha',
    electionTypeName: 'Lok Sabha (Parliamentary Election)',
    constituencyType: 'PC',
    parliamentaryConstituency: 'Kanpur Parliamentary Constituency (PC #43)',
    assemblyConstituency: 'Covering 5 Assembly Constituencies (Govind Nagar, Sisamau, Arya Nagar, Kidwai Nagar, Kanpur Cantt.)',
    constituencyId: 'pc-up-kanpur-43',
    constituencyName: 'Kanpur Parliamentary Constituency',
    state: 'Uttar Pradesh',
    stateShort: 'UP',
    district: 'Kanpur Nagar',
    approvalStatus: 'Approved',
    campaignStatus: 'Active',
    pollingDate: '2026-10-18',
    slogan: 'Industrial Revival, Clean Ganga Basin, Modern Public Healthcare & Youth Jobs',
    biography: 'Dedicated grassroots leader and parliamentary candidate championing industrial revitalization, youth employment, transparent administration, and clean urban infrastructure across Kanpur.',
    contact: {
      email: 'asim.kumar@campaign.in',
      phone: '+91 98390 12345',
      officeAddress: 'AAP Campaign Central Office, Civil Lines, Kanpur, UP 208001',
      website: 'https://aamaadmiparty.org',
      social: {
        twitter: '@AsimKumar_AAP',
        facebook: 'AsimKumarKanpur',
        instagram: '@asimkumar_kanpur',
        youtube: 'AsimKumarCampaign'
      }
    },
    profilePhotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    cloudinaryPublicId: 'candidates/asim_kumar_profile_v1',
    readinessScore: 88,
    readinessBreakdown: {
      overall: 88,
      organization: 90,
      booth: 86,
      volunteer: 88,
      manager: 92,
      voterIntel: 84,
      survey: 85,
      tasks: 89,
      budget: 82,
      social: 91
    }
  },
  {
    id: 'usr-cand-ramkripal', // Ramkripal yadav - Lok Sabha Candidate (BJP, Bihar - Pataliputra)
    userId: 'usr-cand-ramkripal',
    name: 'Ramkripal yadav',
    designation: 'Candidate',
    title: 'Ramkripal yadav (Lok Sabha Candidate)',
    party: 'Bharatiya Janata Party (BJP)',
    partyShort: 'BJP',
    partySymbolUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=100&auto=format&fit=crop&q=80',
    electionType: 'lok_sabha',
    electionTypeName: 'Lok Sabha (Parliamentary Election)',
    constituencyType: 'PC',
    parliamentaryConstituency: 'Pataliputra Parliamentary Constituency (PC #31)',
    assemblyConstituency: 'Covering 6 Assembly Constituencies (Danapur, Maner, Phulwari, Masaurhi, Paliganj, Bikram)',
    constituencyId: 'pc-bihar-pataliputra-31',
    constituencyName: 'Pataliputra Parliamentary Constituency',
    state: 'Bihar',
    stateShort: 'Bihar',
    district: 'Patna',
    approvalStatus: 'Approved',
    campaignStatus: 'Active',
    pollingDate: '2026-10-24',
    slogan: 'Pragati Path par Pataliputra: Kisan Samriddhi, Sadak Sampark & Rozgar',
    biography: 'Veteran parliamentarian and mass leader committed to agricultural credit accessibility, flood management along Son & Ganga basins, rural education, and highway expansion.',
    contact: {
      email: 'ramkripal.yadav@campaign.in',
      phone: '+91 94310 98765',
      officeAddress: 'BJP Campaign Central HQ, Bailey Road, Patna, Bihar 800001',
      website: 'https://bjp.org',
      social: {
        twitter: '@Ramkripal_Patna',
        facebook: 'RamkripalYadavOfficial',
        instagram: '@ramkripalyadav_official',
        youtube: 'RamkripalYadavPataliputra'
      }
    },
    profilePhotoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    cloudinaryPublicId: 'candidates/ramkripal_yadav_profile_v1',
    readinessScore: 91,
    readinessBreakdown: {
      overall: 91,
      organization: 94,
      booth: 90,
      volunteer: 92,
      manager: 95,
      voterIntel: 88,
      survey: 89,
      tasks: 92,
      budget: 87,
      social: 88
    }
  },
  {
    id: 'usr-cand-rajeshwar-patil', // Rajeshwar Patil - Municipal / Ward Candidate (Maharashtra - Mumbai BMC)
    userId: 'usr-cand-rajeshwar-patil',
    name: 'Rajeshwar Patil',
    designation: 'Candidate',
    title: 'Rajeshwar Patil (Municipal Candidate)',
    party: 'Shiv Sena (UBT)',
    partyShort: 'SS(UBT)',
    partySymbolUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=100&auto=format&fit=crop&q=80',
    electionType: 'municipal',
    electionTypeName: 'Municipal / Ward (Corporation Election)',
    constituencyType: 'Ward',
    municipalBody: 'Brihanmumbai Municipal Corporation (BMC)',
    ward: 'Ward #14 (Bandra West & Khar Danda)',
    constituencyId: 'ward-mh-mumbai-14',
    constituencyName: 'Ward 14, Mumbai Municipal Corporation',
    state: 'Maharashtra',
    stateShort: 'MH',
    district: 'Mumbai Suburban',
    approvalStatus: 'Approved',
    campaignStatus: 'Active',
    pollingDate: '2026-11-05',
    slogan: 'Swachh Ward 14: 24x7 Water Supply, Pothole-Free Roads & Open Green Parks',
    biography: 'Active civic activist and ward candidate working tirelessly for clean coastlines, desilted nullahs, affordable municipal dispensaries, and transparent civic administration.',
    contact: {
      email: 'rajeshwar.patil@campaign.in',
      phone: '+91 98200 54321',
      officeAddress: 'Shakha 14, Hill Road, Bandra West, Mumbai 400050',
      website: 'https://shivsena.org',
      social: {
        twitter: '@R_Patil_Bandra',
        facebook: 'RajeshwarPatilWard14',
        instagram: '@rajeshwar_patil_bandra',
        youtube: 'RajeshwarPatilBMC'
      }
    },
    profilePhotoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80',
    cloudinaryPublicId: 'candidates/rajeshwar_patil_profile_v1',
    readinessScore: 84,
    readinessBreakdown: {
      overall: 84,
      organization: 86,
      booth: 84,
      volunteer: 85,
      manager: 88,
      voterIntel: 82,
      survey: 80,
      tasks: 86,
      budget: 80,
      social: 87
    }
  },
  {
    id: 'usr-cand-sunita-devi', // Sunita Devi - Panchayat / Zilla Parishad Candidate (Bihar - Punpun)
    userId: 'usr-cand-sunita-devi',
    name: 'Sunita Devi',
    designation: 'Candidate',
    title: 'Sunita Devi (Zilla Parishad Candidate)',
    party: 'Independent',
    partyShort: 'IND',
    partySymbolUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=100&auto=format&fit=crop&q=80',
    electionType: 'panchayat',
    electionTypeName: 'Panchayat / Zilla Parishad Election',
    constituencyType: 'Zilla Parishad Ward',
    district: 'Patna District',
    block: 'Punpun Block',
    gramPanchayat: 'Gram Panchayat Punpun (Covering 4 Villages)',
    zillaParishadWard: 'Zilla Parishad Ward #12',
    constituencyId: 'zp-bh-patna-12',
    constituencyName: 'Zilla Parishad Ward 12, Punpun',
    state: 'Bihar',
    stateShort: 'Bihar',
    approvalStatus: 'Approved',
    campaignStatus: 'Active',
    pollingDate: '2026-11-12',
    slogan: 'Gaon ka Vikas, Mahila Sashaktikaran, Nalkoop Sinchai & Paved Sadak',
    biography: 'Grassroots rural reformer and women self-help group leader championing solar tubewells for small farmers, clean drinking water, paved village streets, and primary health centers.',
    contact: {
      email: 'sunita.devi@campaign.in',
      phone: '+91 97090 33445',
      officeAddress: 'Village Punpun, Block Punpun, District Patna, Bihar 804453',
      website: 'https://campaign.in',
      social: {
        twitter: '@SunitaDeviPunpun',
        facebook: 'SunitaDeviZillaParishad',
        instagram: '@sunitadevi_punpun',
        youtube: 'SunitaDeviGramVikas'
      }
    },
    profilePhotoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
    cloudinaryPublicId: 'candidates/sunita_devi_profile_v1',
    readinessScore: 82,
    readinessBreakdown: {
      overall: 82,
      organization: 85,
      booth: 80,
      volunteer: 84,
      manager: 86,
      voterIntel: 78,
      survey: 80,
      tasks: 83,
      budget: 76,
      social: 75
    }
  },
  {
    id: 'usr-cand-1787300039192', // A syed - AAP Candidate (Vidhan Sabha / Assembly)
    userId: 'usr-cand-1787300039192',
    name: 'A syed',
    designation: 'Candidate',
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
    stateShort: 'Delhi',
    district: 'South East Delhi',
    approvalStatus: 'Approved',
    campaignStatus: 'Active',
    pollingDate: '2026-10-15',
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
      manager: 90,
      voterIntel: 84,
      survey: 86,
      tasks: 88,
      budget: 80,
      social: 90
    }
  },
  {
    id: 'cand-002', // Dr. Ananya Verma - MLA Candidate (Vidhan Sabha)
    userId: 'usr-cand1',
    name: 'Dr. Ananya Verma',
    designation: 'Candidate',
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
    stateShort: 'UP',
    district: 'Varanasi',
    approvalStatus: 'Approved',
    campaignStatus: 'Active',
    pollingDate: '2026-10-22',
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
      manager: 82,
      voterIntel: 79,
      survey: 78,
      tasks: 80,
      budget: 68,
      social: 82
    }
  },
  {
    id: 'cand-001', // Vikramaditya Roy - MP Candidate (Lok Sabha)
    userId: 'usr-cand2',
    name: 'Vikramaditya Roy',
    designation: 'Candidate',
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
    stateShort: 'Delhi',
    district: 'New Delhi',
    approvalStatus: 'Approved',
    campaignStatus: 'Active',
    pollingDate: '2026-10-15',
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
      manager: 87,
      voterIntel: 80,
      survey: 82,
      tasks: 84,
      budget: 74,
      social: 86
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
  'pc-up-kanpur-43': {
    id: 'pc-up-kanpur-43',
    name: 'Kanpur Parliamentary Constituency (PC #43)',
    type: 'Lok Sabha Parliamentary Segment (5 ACs)',
    electionType: 'lok_sabha',
    state: 'Uttar Pradesh',
    district: 'Kanpur Nagar',
    assemblySegmentsCount: 5,
    assemblySegments: [
      { id: 'ac-kanpur-211', code: 'AC #211', name: 'Govind Nagar', voterCount: 358400, boothsCount: 320, coveredBooths: 288, leadManager: 'Sunil Awasthi' },
      { id: 'ac-kanpur-212', code: 'AC #212', name: 'Sisamau', voterCount: 298100, boothsCount: 275, coveredBooths: 250, leadManager: 'Mohd. Tariq' },
      { id: 'ac-kanpur-213', code: 'AC #213', name: 'Arya Nagar', voterCount: 312000, boothsCount: 285, coveredBooths: 245, leadManager: 'Rahul Verma' },
      { id: 'ac-kanpur-214', code: 'AC #214', name: 'Kidwai Nagar', voterCount: 345000, boothsCount: 310, coveredBooths: 280, leadManager: 'Amit Sharma' },
      { id: 'ac-kanpur-215', code: 'AC #215', name: 'Kanpur Cantt.', voterCount: 332500, boothsCount: 298, coveredBooths: 252, leadManager: 'Priya Singh' }
    ],
    demographics: {
      totalPopulation: 1980000,
      registeredVoters: 1646000,
      maleVoters: 896000,
      femaleVoters: 749820,
      otherVoters: 180,
      genderRatio: 837,
      literacyRate: 83.2,
      urbanPercent: 88,
      ruralPercent: 12,
      ageGroups: [
        { label: '18-25 (Youth & First-Time)', count: 362120, percentage: 22 },
        { label: '26-35 (Young Working Professionals)', count: 526720, percentage: 32 },
        { label: '36-50 (Established Families)', count: 460880, percentage: 28 },
        { label: '51-65 (Mature Citizens)', count: 197520, percentage: 12 },
        { label: '65+ (Senior Voters)', count: 98760, percentage: 6 }
      ],
      communitySegments: [
        { name: 'Industrial & Trade Working Class', percentage: 36, count: 592560 },
        { name: 'OBC & Urban Artisan Clusters', percentage: 28, count: 460880 },
        { name: 'General (Traders, Business & Services)', percentage: 22, count: 362120 },
        { name: 'SC / ST', percentage: 12, count: 197520 },
        { name: 'Others', percentage: 2, count: 32920 }
      ]
    },
    electoralStructure: {
      totalBooths: 1488,
      coveredBooths: 1315,
      partiallyCoveredBooths: 125,
      uncoveredBooths: 48,
      totalWards: 110,
      totalZones: 5,
      avgVotersPerBooth: 1106,
      zones: [
        { id: 'zone-knp-1', name: 'Govind Nagar & Industrial Belt', wardsCount: 24, boothsCount: 320, coveredBooths: 288, voterCount: 358400, leadManager: 'Sunil Awasthi', coveragePercent: 90 },
        { id: 'zone-knp-2', name: 'Sisamau & Central Bazaar', wardsCount: 20, boothsCount: 275, coveredBooths: 250, voterCount: 298100, leadManager: 'Mohd. Tariq', coveragePercent: 91 },
        { id: 'zone-knp-3', name: 'Arya Nagar Commercial Core', wardsCount: 22, boothsCount: 285, coveredBooths: 245, voterCount: 312000, leadManager: 'Rahul Verma', coveragePercent: 86 },
        { id: 'zone-knp-4', name: 'Kidwai Nagar & South Extension', wardsCount: 22, boothsCount: 310, coveredBooths: 280, voterCount: 345000, leadManager: 'Amit Sharma', coveragePercent: 90 },
        { id: 'zone-knp-5', name: 'Kanpur Cantt. & Ganga Basin', wardsCount: 22, boothsCount: 298, coveredBooths: 252, voterCount: 332500, leadManager: 'Priya Singh', coveragePercent: 85 }
      ]
    },
    historicalResults: [
      { year: 2024, winner: 'Ramesh Awasthi (BJP)', winnerVotes: 443055, winnerVoteShare: 52.1, runnerUp: 'Alok Misra (INC)', runnerUpVotes: 422087, runnerUpVoteShare: 49.6, margin: 20968, turnout: 53.0, notaVotes: 5612 },
      { year: 2019, winner: 'Satyadev Pachauri (BJP)', winnerVotes: 468937, winnerVoteShare: 55.6, runnerUp: 'Sriprakash Jaiswal (INC)', runnerUpVotes: 313003, runnerUpVoteShare: 37.1, margin: 155934, turnout: 51.6, notaVotes: 4180 }
    ]
  },
  'pc-bihar-pataliputra-31': {
    id: 'pc-bihar-pataliputra-31',
    name: 'Pataliputra Parliamentary Constituency (PC #31)',
    type: 'Lok Sabha Parliamentary Segment (6 ACs)',
    electionType: 'lok_sabha',
    state: 'Bihar',
    district: 'Patna',
    assemblySegmentsCount: 6,
    assemblySegments: [
      { id: 'ac-pat-186', code: 'AC #186', name: 'Danapur', voterCount: 364000, boothsCount: 335, coveredBooths: 310, leadManager: 'Ramakant Singh' },
      { id: 'ac-pat-187', code: 'AC #187', name: 'Maner', voterCount: 348000, boothsCount: 315, coveredBooths: 285, leadManager: 'Devendra Yadav' },
      { id: 'ac-pat-188', code: 'AC #188', name: 'Phulwari (SC)', voterCount: 382000, boothsCount: 350, coveredBooths: 320, leadManager: 'Manoj Paswan' },
      { id: 'ac-pat-189', code: 'AC #189', name: 'Masaurhi (SC)', voterCount: 375000, boothsCount: 340, coveredBooths: 300, leadManager: 'Suresh Baitha' },
      { id: 'ac-pat-190', code: 'AC #190', name: 'Paliganj', voterCount: 295000, boothsCount: 270, coveredBooths: 245, leadManager: 'Rameshwar Roy' },
      { id: 'ac-pat-191', code: 'AC #191', name: 'Bikram', voterCount: 336000, boothsCount: 310, coveredBooths: 280, leadManager: 'Santosh Kumar' }
    ],
    demographics: {
      totalPopulation: 2540000,
      registeredVoters: 2100000,
      maleVoters: 1120000,
      femaleVoters: 979850,
      otherVoters: 150,
      genderRatio: 875,
      literacyRate: 74.8,
      urbanPercent: 42,
      ruralPercent: 58,
      ageGroups: [
        { label: '18-25 (Youth & Farming First-Time)', count: 483000, percentage: 23 },
        { label: '26-35 (Agrarian & Migrant Working)', count: 651000, percentage: 31 },
        { label: '36-50 (Agrarian Families)', count: 588000, percentage: 28 },
        { label: '51-65 (Elder Farmers)', count: 252000, percentage: 12 },
        { label: '65+ (Seniors)', count: 126000, percentage: 6 }
      ],
      communitySegments: [
        { name: 'OBC & EBC (Yadav, Kurmi, Kushwaha, Teli)', percentage: 46, count: 966000 },
        { name: 'SC / ST (Paswan, Ravidas, Musahar)', percentage: 22, count: 462000 },
        { name: 'General (Bhumihar, Rajput, Brahmin)', percentage: 20, count: 420000 },
        { name: 'Minorities', percentage: 10, count: 210000 },
        { name: 'Others', percentage: 2, count: 42000 }
      ]
    },
    electoralStructure: {
      totalBooths: 1920,
      coveredBooths: 1740,
      partiallyCoveredBooths: 130,
      uncoveredBooths: 50,
      totalWards: 148,
      totalZones: 6,
      avgVotersPerBooth: 1093,
      zones: [
        { id: 'zone-pat-1', name: 'Danapur Urban & Semi-Rural', wardsCount: 28, boothsCount: 335, coveredBooths: 310, voterCount: 364000, leadManager: 'Ramakant Singh', coveragePercent: 92 },
        { id: 'zone-pat-2', name: 'Maner Diara & Riverine Belt', wardsCount: 24, boothsCount: 315, coveredBooths: 285, voterCount: 348000, leadManager: 'Devendra Yadav', coveragePercent: 90 },
        { id: 'zone-pat-3', name: 'Phulwari Suburbs & Town', wardsCount: 26, boothsCount: 350, coveredBooths: 320, voterCount: 382000, leadManager: 'Manoj Paswan', coveragePercent: 91 },
        { id: 'zone-pat-4', name: 'Masaurhi Agrarian Belt', wardsCount: 24, boothsCount: 340, coveredBooths: 300, voterCount: 375000, leadManager: 'Suresh Baitha', coveragePercent: 88 },
        { id: 'zone-pat-5', name: 'Paliganj Son Canal Basin', wardsCount: 22, boothsCount: 270, coveredBooths: 245, voterCount: 295000, leadManager: 'Rameshwar Roy', coveragePercent: 90 },
        { id: 'zone-pat-6', name: 'Bikram Agricultural Hub', wardsCount: 24, boothsCount: 310, coveredBooths: 280, voterCount: 336000, leadManager: 'Santosh Kumar', coveragePercent: 90 }
      ]
    },
    historicalResults: [
      { year: 2024, winner: 'Misa Bharti (RJD)', winnerVotes: 613283, winnerVoteShare: 49.8, runnerUp: 'Ram Kripal Yadav (BJP)', runnerUpVotes: 528109, runnerUpVoteShare: 42.9, margin: 85174, turnout: 56.8, notaVotes: 8200 },
      { year: 2019, winner: 'Ram Kripal Yadav (BJP)', winnerVotes: 509557, winnerVoteShare: 47.3, runnerUp: 'Misa Bharti (RJD)', runnerUpVotes: 470236, runnerUpVoteShare: 43.6, margin: 39321, turnout: 56.0, notaVotes: 6300 }
    ]
  },
  'ward-mh-mumbai-14': {
    id: 'ward-mh-mumbai-14',
    name: 'Ward #14 (Bandra West & Khar Danda), BMC',
    type: 'Municipal / Ward Electoral Division',
    electionType: 'municipal',
    municipalBody: 'Brihanmumbai Municipal Corporation (BMC)',
    wardNumber: '14',
    wardName: 'Bandra West, Khar Danda & Pali Hill',
    state: 'Maharashtra',
    district: 'Mumbai Suburban',
    demographics: {
      totalPopulation: 68000,
      registeredVoters: 54200,
      maleVoters: 28100,
      femaleVoters: 26080,
      otherVoters: 20,
      genderRatio: 928,
      literacyRate: 94.2,
      urbanPercent: 100,
      ruralPercent: 0,
      ageGroups: [
        { label: '18-25 (Students & Youth)', count: 10840, percentage: 20 },
        { label: '26-35 (Tech, Finance & Creative)', count: 18428, percentage: 34 },
        { label: '36-50 (Professionals & Residents)', count: 15176, percentage: 28 },
        { label: '51-65 (Senior Professionals)', count: 6504, percentage: 12 },
        { label: '65+ (Elders)', count: 3252, percentage: 6 }
      ],
      communitySegments: [
        { name: 'Koli & Fisherman Coastal Villages (Danda)', percentage: 32, count: 17344 },
        { name: 'Cosmopolitan & Christian Enclaves', percentage: 28, count: 15176 },
        { name: 'General & Trader Communities', percentage: 24, count: 13008 },
        { name: 'Slum & Civic Worker Pockets', percentage: 16, count: 8672 }
      ]
    },
    electoralStructure: {
      totalBooths: 58,
      coveredBooths: 52,
      partiallyCoveredBooths: 4,
      uncoveredBooths: 2,
      totalWards: 1,
      totalZones: 3,
      avgVotersPerBooth: 934,
      zones: [
        { id: 'zone-bmc-1', name: 'Khar Danda Fisherman Colony', wardsCount: 1, boothsCount: 20, coveredBooths: 18, voterCount: 18400, leadManager: 'Sanjay Koli', coveragePercent: 90 },
        { id: 'zone-bmc-2', name: 'Hill Road & Pali Village', wardsCount: 1, boothsCount: 22, coveredBooths: 20, voterCount: 20200, leadManager: 'Rohan D\'Souza', coveragePercent: 91 },
        { id: 'zone-bmc-3', name: 'Carter Road & Bandra Promenade', wardsCount: 1, boothsCount: 16, coveredBooths: 14, voterCount: 15600, leadManager: 'Vikram Joshi', coveragePercent: 88 }
      ]
    },
    historicalResults: [
      { year: 2017, winner: 'Swapna Mhatre (SS)', winnerVotes: 12840, winnerVoteShare: 46.2, runnerUp: 'Asif Zakaria (INC)', runnerUpVotes: 10920, runnerUpVoteShare: 39.3, margin: 1920, turnout: 51.4, notaVotes: 480 }
    ]
  },
  'zp-bh-patna-12': {
    id: 'zp-bh-patna-12',
    name: 'Zilla Parishad Ward #12, Punpun',
    type: 'Panchayat / Zilla Parishad Segment',
    electionType: 'panchayat',
    district: 'Patna District',
    block: 'Punpun Block',
    gramPanchayat: 'Gram Panchayat Punpun',
    zillaParishadWard: 'Ward #12 (Punpun & Surrounding 4 Gram Panchayats)',
    state: 'Bihar',
    demographics: {
      totalPopulation: 46000,
      registeredVoters: 36800,
      maleVoters: 19600,
      femaleVoters: 17190,
      otherVoters: 10,
      genderRatio: 877,
      literacyRate: 68.4,
      urbanPercent: 12,
      ruralPercent: 88,
      ageGroups: [
        { label: '18-25 (Rural Youth & First-Time)', count: 8832, percentage: 24 },
        { label: '26-35 (Agrarian Workforce)', count: 11776, percentage: 32 },
        { label: '36-50 (Farmer Households)', count: 10304, percentage: 28 },
        { label: '51-65 (Village Elders)', count: 4048, percentage: 11 },
        { label: '65+ (Seniors)', count: 1840, percentage: 5 }
      ],
      communitySegments: [
        { name: 'OBC Small Farmers & Tillers', percentage: 48, count: 17664 },
        { name: 'SC / ST Agricultural Labourers', percentage: 28, count: 10304 },
        { name: 'General & Trader Families', percentage: 14, count: 5152 },
        { name: 'Minorities & Others', percentage: 10, count: 3680 }
      ]
    },
    electoralStructure: {
      totalBooths: 42,
      coveredBooths: 36,
      partiallyCoveredBooths: 4,
      uncoveredBooths: 2,
      totalWards: 12,
      totalZones: 2,
      avgVotersPerBooth: 876,
      zones: [
        { id: 'zone-zp-1', name: 'Punpun North Gram Panchayat', wardsCount: 6, boothsCount: 22, coveredBooths: 19, voterCount: 19400, leadManager: 'Birendra Kumar', coveragePercent: 86 },
        { id: 'zone-zp-2', name: 'Punpun South & Diara Villages', wardsCount: 6, boothsCount: 20, coveredBooths: 17, voterCount: 17400, leadManager: 'Sanjay Manjhi', coveragePercent: 85 }
      ]
    },
    historicalResults: [
      { year: 2021, winner: 'Rampravesh Paswan (IND)', winnerVotes: 8420, winnerVoteShare: 38.6, runnerUp: 'Dharmendra Kumar (IND)', runnerUpVotes: 6980, runnerUpVoteShare: 32.0, margin: 1440, turnout: 59.2, notaVotes: 320 }
    ]
  },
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
