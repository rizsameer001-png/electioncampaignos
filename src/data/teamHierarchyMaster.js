/**
 * Team Hierarchy & Designation Master Data
 * Comprehensive structure supporting:
 * - Expanded Designation Master across all political and grassroots campaign tiers
 * - Dynamic field-level operational scope: PC -> AC -> District -> Mandal -> Sector -> Area -> Ward -> Zone -> Booth -> Panna -> Household/Event
 * - Reporting Hierarchy chain of command
 * - Role-Based Access Control (RBAC) & scope boundary checking
 */

// 1. Dynamic Field-Level Operational Scope Hierarchy
export const FIELD_SCOPE_LEVELS = [
  { id: 'PC', name: 'PC', label: 'Parliamentary Constituency (PC)', level: 1, description: 'Apex constituency-wide operational scope', icon: 'Landmark' },
  { id: 'AC', name: 'AC', label: 'Assembly Constituency (AC)', level: 2, description: 'Assembly segment command scope', icon: 'Building2' },
  { id: 'District', name: 'District', label: 'District Level', level: 3, description: 'Administrative district boundary', icon: 'Map' },
  { id: 'Mandal', name: 'Mandal', label: 'Mandal / Block', level: 4, description: 'Cluster of sectors / panchayats', icon: 'Layers' },
  { id: 'Sector', name: 'Sector', label: 'Sector / Cluster', level: 5, description: 'Group of 10-15 polling stations / wards', icon: 'Grid' },
  { id: 'Area', name: 'Area', label: 'Area / Locality', level: 6, description: 'Neighborhood / mohalla perimeter', icon: 'Navigation' },
  { id: 'Ward', name: 'Ward', label: 'Ward / Municipal Division', level: 7, description: 'Electoral municipal ward', icon: 'Building' },
  { id: 'Zone', name: 'Zone', label: 'Zone / Sector Zone', level: 8, description: 'Zonal cluster of wards & booths', icon: 'Compass' },
  { id: 'Booth', name: 'Booth', label: 'Booth / Polling Station', level: 9, description: 'Individual polling station unit (approx 1,000 voters)', icon: 'MapPin' },
  { id: 'Panna', name: 'Panna', label: 'Panna (Voter List Page)', level: 10, description: 'Single page of electoral roll (approx 30 voters / 10-15 households)', icon: 'FileText' },
  { id: 'Household', name: 'Household', label: 'Household / Event Cluster', level: 11, description: 'Specific family units, apartment blocks, or rally nodes', icon: 'Home' }
];

// 2. Expanded Designation Master grouped by Hierarchy Tier & Campaign Wing (24 Designations)
export const EXPANDED_DESIGNATION_MASTER = [
  // --- TIER 1: EXECUTIVE COMMAND (4) ---
  {
    id: 'campaign_manager',
    title: 'Campaign Manager',
    category: 'Executive Command',
    tierLevel: 1,
    defaultRole: 'campaign_manager',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    description: 'Overall field and strategy co-lead reporting directly to Candidate',
    suggestedScopeLevels: ['PC', 'AC', 'District'],
    defaultPermissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity', 'manage_booth_coverage', 'manage_roster', 'export_data'],
    aliases: ['campaign director', 'chief campaign manager', 'campaign head']
  },
  {
    id: 'central_campaign_incharge',
    title: 'Central Campaign Incharge',
    category: 'Executive Command',
    tierLevel: 1,
    defaultRole: 'campaign_manager',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    description: 'Constituency central war room & headquarters coordinator',
    suggestedScopeLevels: ['PC', 'AC'],
    defaultPermissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity', 'manage_roster'],
    aliases: ['central incharge', 'war room incharge', 'campaign incharge', 'central war room coordinator']
  },
  {
    id: 'ground_operations_manager',
    title: 'Ground Operations Manager',
    category: 'Executive Command',
    tierLevel: 1,
    defaultRole: 'campaign_manager',
    badgeColor: 'bg-sky-100 text-sky-800 border-sky-200',
    description: 'Ground force deployments, fleet, and logistics command',
    suggestedScopeLevels: ['PC', 'AC', 'Zone'],
    defaultPermissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity', 'manage_booth_coverage'],
    aliases: ['ground ops manager', 'operations manager', 'field operations manager']
  },
  {
    id: 'senior_campaign_strategist',
    title: 'Senior Campaign Strategist',
    category: 'Executive Command',
    tierLevel: 1,
    defaultRole: 'campaign_manager',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    description: 'Narrative, polling intelligence, and high-level campaign advisor',
    suggestedScopeLevels: ['PC', 'AC'],
    defaultPermissions: ['view_team', 'monitor_performance', 'export_data'],
    aliases: ['campaign strategist', 'chief strategist', 'senior strategist']
  },

  // --- TIER 2: COORDINATION & GOVERNANCE (6) ---
  {
    id: 'constituency_coordinator',
    title: 'Constituency Coordinator',
    category: 'Coordination & Governance',
    tierLevel: 2,
    defaultRole: 'coordinator',
    badgeColor: 'bg-teal-100 text-teal-800 border-teal-200',
    description: 'Liaison across assembly segments and core organizational wings',
    suggestedScopeLevels: ['PC', 'AC'],
    defaultPermissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity'],
    aliases: ['assembly coordinator', 'pc coordinator', 'constituency incharge']
  },
  {
    id: 'zone_coordinator',
    title: 'Zone Coordinator',
    category: 'Coordination & Governance',
    tierLevel: 2,
    defaultRole: 'coordinator',
    badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    description: 'Oversees multi-ward zone operations and booth clusters',
    suggestedScopeLevels: ['Zone', 'Mandal'],
    defaultPermissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity'],
    aliases: ['zonal coordinator', 'zonal incharge', 'zone incharge']
  },
  {
    id: 'area_coordinator',
    title: 'Area Coordinator',
    category: 'Coordination & Governance',
    tierLevel: 2,
    defaultRole: 'coordinator',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Locality and neighborhood supervisor',
    suggestedScopeLevels: ['Area', 'Ward'],
    defaultPermissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance'],
    aliases: ['locality coordinator', 'mohalla incharge', 'area supervisor']
  },
  {
    id: 'ward_coordinator',
    title: 'Ward Coordinator',
    category: 'Coordination & Governance',
    tierLevel: 2,
    defaultRole: 'coordinator',
    badgeColor: 'bg-green-100 text-green-800 border-green-200',
    description: 'Municipal ward incharge managing assigned booths and canvassers',
    suggestedScopeLevels: ['Ward'],
    defaultPermissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'manage_booth_coverage'],
    aliases: ['ward incharge', 'ward operations lead', 'ward head', 'mandal / ward coordinator']
  },
  {
    id: 'mandal_coordinator',
    title: 'Mandal Coordinator / Mandal Karyakarta',
    category: 'Coordination & Governance',
    tierLevel: 2,
    defaultRole: 'coordinator',
    badgeColor: 'bg-lime-100 text-lime-800 border-lime-200',
    description: 'Mandal unit incharge connecting mandal karyakartas to AC command',
    suggestedScopeLevels: ['Mandal', 'Sector'],
    defaultPermissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance'],
    aliases: ['mandal coordinator', 'mandal karyakarta', 'mandal president', 'mandal incharge']
  },
  {
    id: 'sector_coordinator',
    title: 'Sector Coordinator / Sector Karyakarta',
    category: 'Coordination & Governance',
    tierLevel: 2,
    defaultRole: 'coordinator',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    description: 'Coordinates 10-15 polling stations and sector-level activities',
    suggestedScopeLevels: ['Sector', 'Ward'],
    defaultPermissions: ['view_team', 'assign_tasks', 'monitor_performance'],
    aliases: ['sector coordinator', 'sector karyakarta', 'sector incharge', 'cluster coordinator']
  },

  // --- TIER 3: BOOTH & WING LEADERSHIP (7) ---
  {
    id: 'booth_pramukh',
    title: 'Booth Pramukh / Captain',
    category: 'Booth & Field Command',
    tierLevel: 3,
    defaultRole: 'booth_incharge',
    badgeColor: 'bg-orange-100 text-orange-800 border-orange-200',
    description: 'Sole incharge of polling booth, voter turnout, and panna pramukhs',
    suggestedScopeLevels: ['Booth'],
    defaultPermissions: ['view_team', 'assign_tasks', 'voter_slips', 'booth_turnout', 'panna_monitoring'],
    aliases: ['booth pramukh', 'booth captain', 'booth incharge', 'booth lead', 'polling booth captain']
  },
  {
    id: 'youth_lead',
    title: 'Youth Mobilization Lead / Youth Volunteer',
    category: 'Specialized Wings',
    tierLevel: 3,
    defaultRole: 'coordinator',
    badgeColor: 'bg-blue-100 text-blue-900 border-blue-300',
    description: 'Colleges, first-time voters, sports clubs, and youth rally lead',
    suggestedScopeLevels: ['PC', 'AC', 'Zone', 'Ward'],
    defaultPermissions: ['view_team', 'assign_tasks', 'youth_mobilization', 'door_canvassing'],
    aliases: ['youth mobilization lead', 'youth volunteer', 'youth wing lead', 'youth president', 'youth coordinator']
  },
  {
    id: 'women_outreach_coordinator',
    title: 'Women Outreach Coordinator / Women Volunteer',
    category: 'Specialized Wings',
    tierLevel: 3,
    defaultRole: 'coordinator',
    badgeColor: 'bg-pink-100 text-pink-800 border-pink-200',
    description: 'Self-help groups (SHG), women rallies, and domestic voter outreach',
    suggestedScopeLevels: ['PC', 'AC', 'Ward'],
    defaultPermissions: ['view_team', 'assign_tasks', 'door_canvassing', 'submit_feedback'],
    aliases: ['women outreach coordinator', 'women volunteer', 'mahila morcha incharge', 'mahila coordinator', 'women wing lead']
  },
  {
    id: 'social_media_digital_lead',
    title: 'Social Media & Digital Outreach Lead / Volunteer',
    category: 'Specialized Wings',
    tierLevel: 3,
    defaultRole: 'coordinator',
    badgeColor: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
    description: 'WhatsApp groups broadcast, localized digital media, and video assets',
    suggestedScopeLevels: ['PC', 'AC'],
    defaultPermissions: ['digital_broadcast', 'view_team', 'submit_feedback'],
    aliases: ['social media lead', 'digital outreach lead', 'it cell lead', 'digital volunteer', 'social media & digital karyakarta', 'digital karyakarta']
  },
  {
    id: 'data_poll_analyst',
    title: 'Data & Analytics Volunteer / Poll Analyst',
    category: 'Specialized Wings',
    tierLevel: 3,
    defaultRole: 'coordinator',
    badgeColor: 'bg-cyan-100 text-cyan-900 border-cyan-300',
    description: 'Voter turnout calculations, swing booth analysis, and survey math',
    suggestedScopeLevels: ['PC', 'AC'],
    defaultPermissions: ['view_team', 'monitor_performance', 'export_data'],
    aliases: ['poll analyst', 'data & analytics volunteer', 'data analyst', 'voter intelligence analyst']
  },
  {
    id: 'voter_turnout_incharge',
    title: 'Voter Turnout / Slip Distribution Incharge',
    category: 'Specialized Wings',
    tierLevel: 3,
    defaultRole: 'coordinator',
    badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    description: '100% voter slip distribution and D-Day voting turnout tracking',
    suggestedScopeLevels: ['Ward', 'Zone', 'AC'],
    defaultPermissions: ['voter_slips', 'manage_booth_coverage', 'booth_turnout'],
    aliases: ['voter turnout incharge', 'slip distribution incharge', 'voter slip distribution lead', 'turnout manager']
  },
  {
    id: 'event_rally_coordinator',
    title: 'Event & Rally Management Coordinator',
    category: 'Specialized Wings',
    tierLevel: 3,
    defaultRole: 'coordinator',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    description: 'Manages candidate padayatras, street sabhas, and stage logistics',
    suggestedScopeLevels: ['PC', 'AC', 'Ward'],
    defaultPermissions: ['event_management', 'view_team', 'assign_tasks'],
    aliases: ['event coordinator', 'rally coordinator', 'padayatra manager', 'rally management coordinator']
  },

  // --- TIER 4: GRASSROOTS CADRE & GROUND VOLUNTEERS (7) ---
  {
    id: 'panna_pramukh',
    title: 'Panna Pramukh / Karyakarta',
    category: 'Booth & Field Command',
    tierLevel: 4,
    defaultRole: 'volunteer',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
    description: 'Responsible for 1 page of voter list (30-40 voters / 10-12 families)',
    suggestedScopeLevels: ['Panna', 'Booth'],
    defaultPermissions: ['voter_slips', 'door_canvassing', 'turnout_marking'],
    aliases: ['panna pramukh', 'panna karyakarta', 'page incharge', 'page karyakarta']
  },
  {
    id: 'ground_canvasser',
    title: 'Ground Canvasser',
    category: 'Booth & Field Command',
    tierLevel: 4,
    defaultRole: 'volunteer',
    badgeColor: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    description: 'Direct voter engagement, literature distribution, and feedback gathering',
    suggestedScopeLevels: ['Booth', 'Ward', 'Area'],
    defaultPermissions: ['door_canvassing', 'voter_slips', 'submit_feedback'],
    aliases: ['door to door canvasser', 'field canvasser', 'canvasser', 'ground worker']
  },
  {
    id: 'jansampark_karyakarta',
    title: 'Jansampark Karyakarta',
    category: 'Booth & Field Command',
    tierLevel: 4,
    defaultRole: 'volunteer',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-200',
    description: 'Grassroots mass-outreach, door-to-door public relations karyakarta',
    suggestedScopeLevels: ['Ward', 'Area', 'Booth'],
    defaultPermissions: ['door_canvassing', 'submit_feedback'],
    aliases: ['jansampark karyakarta', 'public relations karyakarta', 'mass outreach volunteer']
  },
  {
    id: 'field_volunteer',
    title: 'Field Volunteer',
    category: 'Booth & Field Command',
    tierLevel: 4,
    defaultRole: 'volunteer',
    badgeColor: 'bg-slate-100 text-slate-800 border-slate-200',
    description: 'General campaign field operative assisting booth and rally efforts',
    suggestedScopeLevels: ['Booth', 'Ward'],
    defaultPermissions: ['door_canvassing', 'submit_feedback'],
    aliases: ['volunteer', 'field volunteer & canvasser', 'campaign volunteer', 'ground volunteer']
  },
  {
    id: 'booth_volunteer',
    title: 'Booth Volunteer',
    category: 'Booth & Field Command',
    tierLevel: 4,
    defaultRole: 'volunteer',
    badgeColor: 'bg-slate-100 text-slate-700 border-slate-200',
    description: 'Assists booth captain with voter slip distribution and queue assistance',
    suggestedScopeLevels: ['Booth'],
    defaultPermissions: ['voter_slips', 'door_canvassing'],
    aliases: ['polling booth volunteer', 'queue volunteer', 'station assistant']
  },
  {
    id: 'community_outreach_volunteer',
    title: 'Community / Religious / Samajik Outreach Volunteer',
    category: 'Specialized Wings',
    tierLevel: 4,
    defaultRole: 'volunteer',
    badgeColor: 'bg-violet-100 text-violet-800 border-violet-200',
    description: 'Community groups, trade associations, and civic bodies liaison',
    suggestedScopeLevels: ['Area', 'Ward', 'Zone'],
    defaultPermissions: ['door_canvassing', 'submit_feedback'],
    aliases: ['samajik outreach volunteer', 'religious outreach volunteer', 'community volunteer', 'community liaison']
  },
  {
    id: 'survey_telecalling_agent',
    title: 'Survey & Tele-calling Incharge / Agent',
    category: 'Specialized Wings',
    tierLevel: 4,
    defaultRole: 'volunteer',
    badgeColor: 'bg-stone-100 text-stone-800 border-stone-200',
    description: 'Conducts outbound candidate voter calls, grievance & issue logging',
    suggestedScopeLevels: ['AC', 'PC'],
    defaultPermissions: ['tele_calling', 'submit_feedback'],
    aliases: ['telecalling agent', 'survey agent', 'call center volunteer', 'telecaller', 'tele-calling incharge', 'survey incharge']
  }
];

// Tier Classification Metadata
export const CAMPAIGN_TIERS = [
  { level: 1, name: 'Tier 1: Executive Command', shortName: 'Tier 1', count: 4, color: 'text-blue-700 bg-blue-50 border-blue-200' },
  { level: 2, name: 'Tier 2: Coordination & Governance', shortName: 'Tier 2', count: 6, color: 'text-teal-700 bg-teal-50 border-teal-200' },
  { level: 3, name: 'Tier 3: Booth & Wing Leadership', shortName: 'Tier 3', count: 7, color: 'text-orange-700 bg-orange-50 border-orange-200' },
  { level: 4, name: 'Tier 4: Grassroots Cadre & Ground Volunteers', shortName: 'Tier 4', count: 7, color: 'text-slate-700 bg-slate-50 border-slate-200' }
];

// Helper to look up designation details with strict and alias matching
export const getDesignationDetails = (designationTitle) => {
  if (!designationTitle) return null;
  const raw = String(designationTitle).trim();
  if (!raw) return null;
  const normalized = raw.toLowerCase().replace(/[\s\-_/]+/g, ' ').trim();

  // 1. Exact match by title or id
  const exact = EXPANDED_DESIGNATION_MASTER.find(
    (d) => d.title.toLowerCase() === raw.toLowerCase() || d.id.toLowerCase() === raw.toLowerCase()
  );
  if (exact) return exact;

  // 2. Normalized title match
  const normMatch = EXPANDED_DESIGNATION_MASTER.find(
    (d) => d.title.toLowerCase().replace(/[\s\-_/]+/g, ' ').trim() === normalized
  );
  if (normMatch) return normMatch;

  // 3. Match against aliases
  const aliasMatch = EXPANDED_DESIGNATION_MASTER.find(
    (d) => Array.isArray(d.aliases) && d.aliases.some(a => a.toLowerCase() === raw.toLowerCase() || a.toLowerCase().replace(/[\s\-_/]+/g, ' ').trim() === normalized)
  );
  if (aliasMatch) return aliasMatch;

  // 4. Split title parts match (e.g. "Booth Pramukh" matching "Booth Pramukh / Captain")
  const partMatch = EXPANDED_DESIGNATION_MASTER.find((d) => {
    const parts = d.title.split('/').map(p => p.trim().toLowerCase());
    return parts.includes(raw.toLowerCase()) || parts.some(p => p.replace(/[\s\-_/]+/g, ' ').trim() === normalized);
  });
  if (partMatch) return partMatch;

  // 5. Containment check
  const subMatch = EXPANDED_DESIGNATION_MASTER.find((d) => {
    const dLower = d.title.toLowerCase();
    return dLower.includes(raw.toLowerCase()) || raw.toLowerCase().includes(dLower);
  });
  if (subMatch) return subMatch;

  return null;
};

// 3. Structured Nested Territory Master: PC -> AC -> Booth
export const PARLIAMENTARY_CONSTITUENCIES = [
  {
    id: 'PC-77',
    code: '77',
    name: '77 - Varanasi (Lok Sabha)',
    shortName: 'Varanasi',
    state: 'Uttar Pradesh',
    totalVoters: '18,54,210',
    totalBooths: 1842,
    acs: [
      {
        id: 'AC-388',
        code: '388',
        name: '388 - Varanasi City South',
        shortName: 'City South',
        district: 'Varanasi Urban',
        totalBooths: 342,
        booths: [
          { id: 'BTH-101', number: 101, name: 'Booth #101 - Town Hall Godowlia', ward: 'Ward #12 - Godowlia', voters: 1042, pannaCount: 35 },
          { id: 'BTH-102', number: 102, name: 'Booth #102 - Sanatan Dharma Inter College', ward: 'Ward #12 - Godowlia', voters: 980, pannaCount: 32 },
          { id: 'BTH-103', number: 103, name: 'Booth #103 - Primary School Godowlia', ward: 'Ward #12 - Godowlia', voters: 1120, pannaCount: 38 },
          { id: 'BTH-104', number: 104, name: 'Booth #104 - Godowlia Girls High School', ward: 'Ward #12 - Godowlia', voters: 890, pannaCount: 30 },
          { id: 'BTH-112', number: 112, name: 'Booth #112 - Madanpura Primary Center', ward: 'Ward #14 - Madanpura', voters: 1210, pannaCount: 40 },
          { id: 'BTH-114', number: 114, name: 'Booth #114 - Handloom Weavers Society Hall', ward: 'Ward #14 - Madanpura', voters: 1140, pannaCount: 38 },
          { id: 'BTH-115', number: 115, name: 'Booth #115 - Dashashwamedh Ghat Municipal School', ward: 'Ward #13 - Dashashwamedh', voters: 960, pannaCount: 32 },
          { id: 'BTH-116', number: 116, name: 'Booth #116 - Kashi Vishwanath Pathshala', ward: 'Ward #13 - Dashashwamedh', voters: 1030, pannaCount: 34 }
        ]
      },
      {
        id: 'AC-387',
        code: '387',
        name: '387 - Varanasi Cantt',
        shortName: 'Cantt',
        district: 'Varanasi Urban',
        totalBooths: 380,
        booths: [
          { id: 'BTH-108', number: 108, name: 'Booth #108 - Assi Inter College Room 1', ward: 'Ward #01 - Assi', voters: 1050, pannaCount: 35 },
          { id: 'BTH-109', number: 109, name: 'Booth #109 - Assi Inter College Room 2', ward: 'Ward #01 - Assi', voters: 970, pannaCount: 32 },
          { id: 'BTH-118', number: 118, name: 'Booth #118 - Bhelupur Water Works Colony', ward: 'Ward #02 - Bhelupur', voters: 890, pannaCount: 30 },
          { id: 'BTH-120', number: 120, name: 'Booth #120 - BHU Trauma Center Zone Gate 4', ward: 'Ward #18 - BHU / Lanka', voters: 1080, pannaCount: 36 },
          { id: 'BTH-122', number: 122, name: 'Booth #122 - Cantt Railway Officers Club Hall', ward: 'Ward #22 - Cantt / Nadesar', voters: 940, pannaCount: 31 },
          { id: 'BTH-125', number: 125, name: 'Booth #125 - Nadesar Junior High School', ward: 'Ward #22 - Cantt / Nadesar', voters: 1010, pannaCount: 34 },
          { id: 'BTH-128', number: 128, name: 'Booth #128 - Sonarpura Community Center', ward: 'Ward #05 - Sonarpura', voters: 875, pannaCount: 29 }
        ]
      },
      {
        id: 'AC-389',
        code: '389',
        name: '389 - Varanasi City North',
        shortName: 'City North',
        district: 'Varanasi Urban',
        totalBooths: 365,
        booths: [
          { id: 'BTH-201', number: 201, name: 'Booth #201 - Alaipur Municipal Primary School', ward: 'Ward #08 - Alaipur', voters: 990, pannaCount: 33 },
          { id: 'BTH-204', number: 204, name: 'Booth #204 - Jaitpura Community Center Room A', ward: 'Ward #10 - Jaitpura', voters: 1060, pannaCount: 35 },
          { id: 'BTH-208', number: 208, name: 'Booth #208 - Chowkaghat Technical Institute Hall', ward: 'Ward #11 - Chowkaghat', voters: 1150, pannaCount: 38 },
          { id: 'BTH-212', number: 212, name: 'Booth #212 - Peeli Kothi Girls College', ward: 'Ward #09 - Peeli Kothi', voters: 980, pannaCount: 32 }
        ]
      },
      {
        id: 'AC-390',
        code: '390',
        name: '390 - Shivpur',
        shortName: 'Shivpur',
        district: 'Varanasi Semi-Urban',
        totalBooths: 395,
        booths: [
          { id: 'BTH-301', number: 301, name: 'Booth #301 - Shivpur Central School Room 1', ward: 'Ward #24 - Shivpur', voters: 1030, pannaCount: 34 },
          { id: 'BTH-305', number: 305, name: 'Booth #305 - Orderly Bazar Nagar Nigam School', ward: 'Ward #25 - Orderly Bazar', voters: 920, pannaCount: 30 },
          { id: 'BTH-309', number: 309, name: 'Booth #309 - Tarna Inter College Ground Hall', ward: 'Ward #26 - Tarna', voters: 1110, pannaCount: 37 },
          { id: 'BTH-315', number: 315, name: 'Booth #315 - Gilat Bazar Primary Vidyalaya', ward: 'Ward #27 - Gilat Bazar', voters: 990, pannaCount: 33 }
        ]
      },
      {
        id: 'AC-391',
        code: '391',
        name: '391 - Rohaniya',
        shortName: 'Rohaniya',
        district: 'Varanasi Rural',
        totalBooths: 360,
        booths: [
          { id: 'BTH-401', number: 401, name: 'Booth #401 - Rohaniya Block Parishad Building', ward: 'Ward #30 - Rohaniya Central', voters: 1070, pannaCount: 36 },
          { id: 'BTH-405', number: 405, name: 'Booth #405 - Mohan Serai Gram Panchayat Bhavan', ward: 'Ward #31 - Mohan Serai', voters: 995, pannaCount: 33 },
          { id: 'BTH-410', number: 410, name: 'Booth #410 - Manduadih Railway Colony School', ward: 'Ward #32 - Manduadih', voters: 1130, pannaCount: 38 },
          { id: 'BTH-414', number: 414, name: 'Booth #414 - Lahartara Primary School Room B', ward: 'Ward #33 - Lahartara', voters: 1015, pannaCount: 34 }
        ]
      }
    ]
  },
  {
    id: 'PC-76',
    code: '76',
    name: '76 - Chandauli (Lok Sabha)',
    shortName: 'Chandauli',
    state: 'Uttar Pradesh',
    totalVoters: '17,20,500',
    totalBooths: 1720,
    acs: [
      {
        id: 'AC-380',
        code: '380',
        name: '380 - Mughalsarai',
        shortName: 'Mughalsarai',
        district: 'Chandauli',
        totalBooths: 340,
        booths: [
          { id: 'BTH-M01', number: 1, name: 'Booth #01 - Mughalsarai Railway Inter College', ward: 'Ward #01 - Mughalsarai', voters: 1020, pannaCount: 34 },
          { id: 'BTH-M02', number: 2, name: 'Booth #02 - Nagar Palika Kanya School', ward: 'Ward #02 - Alinagar', voters: 980, pannaCount: 32 }
        ]
      },
      {
        id: 'AC-381',
        code: '381',
        name: '381 - Sakaldiha',
        shortName: 'Sakaldiha',
        district: 'Chandauli',
        totalBooths: 330,
        booths: [
          { id: 'BTH-S01', number: 1, name: 'Booth #01 - Sakaldiha Tehsil Primary School', ward: 'Ward #01 - Sakaldiha', voters: 1090, pannaCount: 36 }
        ]
      }
    ]
  },
  {
    id: 'PC-78',
    code: '78',
    name: '78 - Mirzapur (Lok Sabha)',
    shortName: 'Mirzapur',
    state: 'Uttar Pradesh',
    totalVoters: '18,10,000',
    totalBooths: 1790,
    acs: [
      {
        id: 'AC-395',
        code: '395',
        name: '395 - Chunar',
        shortName: 'Chunar',
        district: 'Mirzapur',
        totalBooths: 350,
        booths: [
          { id: 'BTH-C01', number: 1, name: 'Booth #01 - Chunar Fort Municipal Hall', ward: 'Ward #01 - Chunar', voters: 1040, pannaCount: 35 }
        ]
      },
      {
        id: 'AC-396',
        code: '396',
        name: '396 - Mirzapur City',
        shortName: 'Mirzapur',
        district: 'Mirzapur',
        totalBooths: 360,
        booths: [
          { id: 'BTH-MZ01', number: 1, name: 'Booth #01 - Mirzapur Town Hall Center', ward: 'Ward #01 - Mirzapur', voters: 1100, pannaCount: 37 }
        ]
      }
    ]
  }
];

// Helper to get nested hierarchy by PC and AC
export const getTerritoryHierarchy = (pcId = 'PC-77') => {
  const pc = PARLIAMENTARY_CONSTITUENCIES.find(p => p.id === pcId || p.name.includes(pcId) || p.shortName.toLowerCase() === pcId.toLowerCase()) || PARLIAMENTARY_CONSTITUENCIES[0];
  return pc;
};

// 3. Preset Territory & Scope Master for Varanasi / Demo Constituency
export const CONSTITUENCY_TERRITORY_PRESETS = {
  pc: 'Varanasi (Lok Sabha - 77)',
  acs: [
    { id: 'AC-387', name: '387 - Varanasi Cantt' },
    { id: 'AC-388', name: '388 - Varanasi City South' },
    { id: 'AC-389', name: '389 - Varanasi City North' },
    { id: 'AC-390', name: '390 - Shivpur' },
    { id: 'AC-391', name: '391 - Rohaniya' }
  ],
  districts: ['Varanasi Urban', 'Varanasi Rural'],
  mandals: [
    { id: 'MAN-01', name: 'Kashi Vishwanath Mandal', ac: '388 - Varanasi City South' },
    { id: 'MAN-02', name: 'Assi - Bhelupur Mandal', ac: '387 - Varanasi Cantt' },
    { id: 'MAN-03', name: 'Godowlia - Chowk Mandal', ac: '388 - Varanasi City South' },
    { id: 'MAN-04', name: 'Cantonment - Nadesar Mandal', ac: '387 - Varanasi Cantt' },
    { id: 'MAN-05', name: 'Shivpur - Orderly Bazar Mandal', ac: '390 - Shivpur' },
    { id: 'MAN-06', name: 'BHU - Lanka Mandal', ac: '387 - Varanasi Cantt' }
  ],
  sectors: [
    { id: 'SEC-101', name: 'Sector 01 (Assi Ghat & Nagwa)', mandal: 'Assi - Bhelupur Mandal' },
    { id: 'SEC-102', name: 'Sector 02 (Bhelupur & Sonarpura)', mandal: 'Assi - Bhelupur Mandal' },
    { id: 'SEC-103', name: 'Sector 03 (Godowlia Chowk & Dashashwamedh)', mandal: 'Godowlia - Chowk Mandal' },
    { id: 'SEC-104', name: 'Sector 04 (Madanpura Weavers Belt)', mandal: 'Godowlia - Chowk Mandal' },
    { id: 'SEC-105', name: 'Sector 05 (Lanka & University Campus)', mandal: 'BHU - Lanka Mandal' },
    { id: 'SEC-106', name: 'Sector 06 (Cantt Station & Nadesar)', mandal: 'Cantonment - Nadesar Mandal' },
    { id: 'SEC-107', name: 'Sector 07 (Shivpur Central)', mandal: 'Shivpur - Orderly Bazar Mandal' }
  ],
  wards: [
    { id: 'W-01', name: 'Ward #01 - Assi', sector: 'Sector 01', boothsCount: 12 },
    { id: 'W-02', name: 'Ward #02 - Bhelupur', sector: 'Sector 02', boothsCount: 14 },
    { id: 'W-05', name: 'Ward #05 - Sonarpura', sector: 'Sector 02', boothsCount: 10 },
    { id: 'W-12', name: 'Ward #12 - Godowlia', sector: 'Sector 03', boothsCount: 15 },
    { id: 'W-13', name: 'Ward #13 - Dashashwamedh', sector: 'Sector 03', boothsCount: 13 },
    { id: 'W-14', name: 'Ward #14 - Madanpura', sector: 'Sector 04', boothsCount: 16 },
    { id: 'W-18', name: 'Ward #18 - BHU / Lanka', sector: 'Sector 05', boothsCount: 18 },
    { id: 'W-22', name: 'Ward #22 - Cantt / Nadesar', sector: 'Sector 06', boothsCount: 14 },
    { id: 'W-24', name: 'Ward #24 - Shivpur', sector: 'Sector 07', boothsCount: 15 }
  ],
  booths: [
    { id: 'BTH-101', name: 'Booth #101 - Town Hall Godowlia', ward: 'Ward #12 - Godowlia', voters: 1042, pannaCount: 35 },
    { id: 'BTH-102', name: 'Booth #102 - Sanatan Dharma Inter College', ward: 'Ward #12 - Godowlia', voters: 980, pannaCount: 32 },
    { id: 'BTH-103', name: 'Booth #103 - Primary School Godowlia', ward: 'Ward #12 - Godowlia', voters: 1120, pannaCount: 38 },
    { id: 'BTH-104', name: 'Booth #104 - Godowlia Girls High School', ward: 'Ward #12 - Godowlia', voters: 890, pannaCount: 30 },
    { id: 'BTH-108', name: 'Booth #108 - Assi Inter College Room 1', ward: 'Ward #01 - Assi', voters: 1050, pannaCount: 35 },
    { id: 'BTH-109', name: 'Booth #109 - Assi Inter College Room 2', ward: 'Ward #01 - Assi', voters: 970, pannaCount: 32 },
    { id: 'BTH-112', name: 'Booth #112 - Madanpura Primary Center', ward: 'Ward #14 - Madanpura', voters: 1210, pannaCount: 40 },
    { id: 'BTH-114', name: 'Booth #114 - Handloom Weavers Society Hall', ward: 'Ward #14 - Madanpura', voters: 1140, pannaCount: 38 },
    { id: 'BTH-118', name: 'Booth #118 - Bhelupur Water Works Colony', ward: 'Ward #02 - Bhelupur', voters: 890, pannaCount: 30 },
    { id: 'BTH-120', name: 'Booth #120 - BHU Trauma Center Zone Gate 4', ward: 'Ward #18 - BHU / Lanka', voters: 1080, pannaCount: 36 }
  ]
};

// 4. Access Control / Operational Scope Boundary Verification
export const checkScopeAccess = (member, target) => {
  if (!member || !target) return false;
  // Super Admin & Candidate have omniscient access
  if (member.role === 'candidate' || member.role === 'super_admin' || member.role === 'admin') {
    return true;
  }

  const memberScopeLevel = member.scopeLevel || 'Ward';
  const memberScopeDetails = member.scopeDetails || {};

  // If member has constituency / PC scope, they can access all sub-levels
  if (memberScopeLevel === 'PC' || memberScopeLevel === 'AC') {
    return true;
  }

  // If target has matching booth
  if (target.boothId && member.assignedBoothId === target.boothId) return true;
  if (target.booth && (member.assignedBooth === target.booth || member.assignedBooths?.includes(target.booth))) return true;

  // If target has matching ward
  if (target.ward && (member.ward === target.ward || member.assignedWards?.includes(target.ward))) return true;

  // If target has matching mandal
  if (target.mandal && (memberScopeDetails.mandal === target.mandal || member.assignedScope?.includes(target.mandal))) return true;

  return false;
};
