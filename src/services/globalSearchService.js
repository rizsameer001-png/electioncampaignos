/**
 * Global Search & Unified Command Palette Service
 * Indexes and dynamically searches across:
 * 1. Modules & Tools (Navigation & Feature Centers)
 * 2. Campaign Managers, Zonal Leads & Volunteers (Personnel)
 * 3. Electoral Data & Constituencies (PCs, ACs, Wards, Polling Booths, Parties)
 * 4. Tasks, Operational Programs & Surveys (Campaign Operations)
 * 5. Financials, AI Generators & Telemetry (Specialized Subsystems)
 */

import { getStoredCandidates } from './candidateDashboardService.js';
import { getCampaignManagers } from './campaignManagerService.js';
import { INITIAL_CONSTITUENCIES, INITIAL_CAMPAIGN_METRICS } from '../data/mockData.js';
import {
  TODAY_CAMPAIGN_ACTIVITIES,
  UPCOMING_CAMPAIGN_PROGRAMS,
  INITIAL_CANDIDATE_TASKS,
  INITIAL_CM_TASKS,
  SURVEY_INTELLIGENCE,
  PUBLIC_ISSUES_TRACKER,
  CAMPAIGN_BUDGET_PROGRESS
} from '../data/candidateDashboardData.js';

// Static System Modules Registry
export const SYSTEM_MODULES = [
  {
    id: 'mod-dashboard',
    type: 'module',
    viewId: 'dashboard',
    title: 'Main Campaign Dashboard & LCC',
    description: 'Real-time campaign metrics, readiness score, live telemetry, and active booth coverage.',
    category: 'Core Navigation',
    iconName: 'Activity',
    badge: 'Real-Time',
    tags: ['dashboard', 'lcc', 'command center', 'kpi', 'readiness', 'booths', 'overview']
  },
  {
    id: 'mod-candidate-dashboard',
    type: 'module',
    viewId: 'dashboard',
    title: 'Candidate Campaign Operating Dashboard',
    description: 'Candidate schedule, personal tasks, delegated manager queues, speeches, and AI recommendations.',
    category: 'Candidate Hub',
    iconName: 'UserCheck',
    badge: 'Candidate',
    tags: ['candidate', 'my campaign', 'candidate tasks', 'speeches', 'manifesto', 'profile']
  },
  {
    id: 'mod-campaign-manager',
    type: 'module',
    viewId: 'campaign-manager',
    title: 'Campaign Manager Hub & Delegation OS',
    description: 'Hierarchical campaign manager tree, team assignments, zone management, and task approvals.',
    category: 'Management',
    iconName: 'Users',
    badge: 'Managers',
    tags: ['campaign manager', 'cm hub', 'hierarchy', 'delegation', 'zonal incharge', 'teams', 'tasks']
  },
  {
    id: 'mod-campaign-admin',
    type: 'module',
    viewId: 'campaign-admin',
    title: 'Campaign SuperAdmin Command Dashboard',
    description: 'National overview, candidate approvals queue, AI limits monitor, and database backup controls.',
    category: 'Administration',
    iconName: 'ShieldCheck',
    badge: 'SuperAdmin',
    tags: ['admin', 'superadmin', 'approvals', 'system health', 'database', 'quotas']
  },
  {
    id: 'mod-voters',
    type: 'module',
    viewId: 'voters',
    title: 'Voters Management & Electoral Roll Database',
    description: 'Comprehensive voter search, EPIC number lookups, demographic filters, and CSV roll importer.',
    category: 'Data & Intelligence',
    iconName: 'Database',
    badge: 'Voters',
    tags: ['voters', 'electoral roll', 'voter database', 'epic', 'booth voter', 'demographics', 'canvassing']
  },
  {
    id: 'mod-electoral-hub',
    type: 'module',
    viewId: 'electoral-data-hub',
    title: 'Universal National Electoral Data Hub',
    description: 'Browse parliamentary & assembly constituencies, polling stations, registered electors, and live tables.',
    category: 'Data & Intelligence',
    iconName: 'Building2',
    badge: 'National Hub',
    tags: ['electoral hub', 'eci', 'parliamentary', 'assembly', 'constituency', 'polling stations', 'acs', 'pcs']
  },
  {
    id: 'mod-electoral-import',
    type: 'module',
    viewId: 'electoral-import',
    title: 'Universal Electoral Data & Roll Importer',
    description: 'Import CSV/Excel electoral records, validate voter schema, and execute batch database roll ingestion.',
    category: 'Data & Intelligence',
    iconName: 'FileSpreadsheet',
    badge: 'Importer',
    tags: ['import', 'bulk upload', 'excel', 'csv', 'electoral roll import', 'voter upload']
  },
  {
    id: 'mod-candidate-management',
    type: 'module',
    viewId: 'candidate-management',
    title: 'Candidate Management & Roster Grid',
    description: 'Comprehensive candidate roster data grid, pagination, search, status filtering, and ECI nomination lifecycle management.',
    category: 'Electoral Operations',
    iconName: 'Users',
    badge: 'Roster',
    tags: ['candidate', 'candidates', 'nomination', 'roster', 'data grid', 'search', 'pagination', 'eci', 'symbol', 'contesting']
  },
  {
    id: 'mod-party-lifecycle',
    type: 'module',
    viewId: 'party-lifecycle',
    title: 'Party Lifecycle & Candidate Nominations',
    description: 'Track candidate nomination stages, ECI affidavit clearances, party symbols, and compliance board.',
    category: 'Electoral Operations',
    iconName: 'Flag',
    badge: 'Nominations',
    tags: ['party', 'nomination', 'affidavit', 'eci clearance', 'symbol', 'lifecycle', 'compliance']
  },
  {
    id: 'mod-gps-tracking',
    type: 'module',
    viewId: 'gps-tracking',
    title: 'Live Volunteer GPS Field Tracker',
    description: 'Real-time interactive map of active field volunteers, canvassing paths, and ward breadcrumbs.',
    category: 'Field Operations',
    iconName: 'Navigation',
    badge: 'Live GPS',
    tags: ['gps', 'live tracking', 'field map', 'volunteers map', 'breadcrumbs', 'canvassing location']
  },
  {
    id: 'mod-field-telemetry',
    type: 'module',
    viewId: 'field-telemetry',
    title: 'Field Telemetry & Mobile Dispatch Center',
    description: 'Battery health alerts, mobile signal status, offline cache diagnostics, and power bank dispatch.',
    category: 'Field Operations',
    iconName: 'Zap',
    badge: 'Telemetry',
    tags: ['telemetry', 'battery alert', 'signal', 'dispatch', 'field units', 'hardware']
  },
  {
    id: 'mod-electoral-heatmap',
    type: 'module',
    viewId: 'electoral-heatmap',
    title: 'Electoral District & Ward Heatmaps',
    description: 'Color-coded geospatial analysis of voter density, historical margins, swing wards, and turnout.',
    category: 'Data & Intelligence',
    iconName: 'Map',
    badge: 'Heatmap',
    tags: ['heatmap', 'density', 'margin', 'swing ward', 'geospatial', 'turnout', 'analysis']
  },
  {
    id: 'mod-financial-dashboard',
    type: 'module',
    viewId: 'financial-dashboard',
    title: 'Campaign Finance & Expenditure Ledger',
    description: 'Budget monitoring, donation tracking, vendor payouts, and ECI statutory spending ceiling compliance.',
    category: 'Finance & Compliance',
    iconName: 'DollarSign',
    badge: 'Finance',
    tags: ['finance', 'budget', 'donations', 'expenditure', 'eci limits', 'treasury', 'money', 'ledger']
  },
  {
    id: 'mod-booth-canvassing',
    type: 'module',
    viewId: 'booth-canvassing',
    title: 'Booth Canvassing Intelligence & Run Sheets',
    description: 'Generate voter slip distributions, booth captain run-sheets, and door-to-door verification lists.',
    category: 'Field Operations',
    iconName: 'CheckSquare',
    badge: 'Canvassing',
    tags: ['booth canvassing', 'run sheets', 'voter slips', 'door to door', 'booth captain']
  },
  {
    id: 'mod-volunteers',
    type: 'module',
    viewId: 'volunteers',
    title: 'Volunteer Mobilization Directory & Roster',
    description: 'Manage registered ground workers, skills, ward assignments, attendance records, and badges.',
    category: 'Personnel',
    iconName: 'UserCheck',
    badge: 'Volunteers',
    tags: ['volunteers', 'roster', 'directory', 'field workers', 'recruitment', 'onboarding']
  },
  {
    id: 'mod-tasks',
    type: 'module',
    viewId: 'task-assignment',
    title: 'Campaign Task Delegation & Tracking',
    description: 'Assign and monitor priority tasks across campaign managers, booth agents, and volunteer squads.',
    category: 'Campaign Operations',
    iconName: 'ListTodo',
    badge: 'Tasks',
    tags: ['tasks', 'delegation', 'action items', 'todo', 'urgent', 'assignments', 'due dates']
  },
  {
    id: 'mod-ai-hub',
    type: 'module',
    viewId: 'ai-hub',
    title: 'AI Campaign Tools Suite (Gemini Engine)',
    description: 'Hinglish Speech Generator, Local Manifesto Writer, Social Media Post Creator, and Opposition Intel.',
    category: 'AI Tools',
    iconName: 'Sparkles',
    badge: 'AI Powered',
    tags: ['ai', 'gemini', 'speech generator', 'manifesto', 'social media', 'opposition intel', 'campaign planner']
  },
  {
    id: 'mod-campaign-roadmap',
    type: 'module',
    viewId: 'campaign-roadmap',
    title: 'Campaign Roadmap & Milestone Timeline',
    description: 'Gantt timeline of election milestones, rallies, ECI filing deadlines, and roadshows.',
    category: 'Campaign Operations',
    iconName: 'Calendar',
    badge: 'Timeline',
    tags: ['roadmap', 'timeline', 'milestones', 'calendar', 'election countdown', 'rallies']
  },
  {
    id: 'mod-cms',
    type: 'module',
    viewId: 'cms',
    title: 'Public Pages CMS & Policy Publisher',
    description: 'Publish candidate blog posts, policy manifestos, volunteer signup forms, and media releases.',
    category: 'Public Site',
    iconName: 'Globe',
    badge: 'CMS',
    tags: ['cms', 'public website', 'blogs', 'policies', 'press releases', 'faqs']
  },
  {
    id: 'mod-citizen-grievances',
    type: 'module',
    viewId: 'citizen-grievances',
    title: 'Citizen Grievances & Civic Redressal Console',
    description: 'Constituency ward complaints, public civic issues, SLA tracking, AI remediation plan, and redressal desk.',
    category: 'Administration',
    iconName: 'AlertTriangle',
    badge: 'Civic',
    tags: ['citizen grievances', 'grievances', 'ward issues', 'civic redressal', 'complaints', 'potholes', 'water supply', 'sla', 'tickets']
  },
  {
    id: 'mod-contact-messages',
    type: 'module',
    viewId: 'contact-messages',
    title: 'Citizen Grievances & Contact Inquiries',
    description: 'Public grievance portal, citizen feedback queue, WhatsApp inquiries, and voter response triage.',
    category: 'Public Site',
    iconName: 'MessageSquare',
    badge: 'Inbox',
    tags: ['contact', 'messages', 'grievances', 'inquiries', 'citizen feedback', 'inbox']
  },
  {
    id: 'mod-subscribers',
    type: 'module',
    viewId: 'subscribers',
    title: 'Newsletter Subscribers & Broadcast CRM',
    description: 'Manage email/WhatsApp broadcast subscribers, campaign supporters, and donor outreach list.',
    category: 'Public Site',
    iconName: 'Mail',
    badge: 'Supporters',
    tags: ['subscribers', 'newsletter', 'broadcast', 'supporters', 'email list', 'outreach']
  },
  {
    id: 'mod-user-mgmt',
    type: 'module',
    viewId: 'user-management',
    title: 'User Security & Role-Based Access Control',
    description: 'Manage system accounts, assign RBAC permissions (SuperAdmin, Admin, Manager, Candidate, Volunteer).',
    category: 'Administration',
    iconName: 'Shield',
    badge: 'Security',
    tags: ['users', 'roles', 'permissions', 'rbac', 'access control', 'security audit']
  },
  {
    id: 'mod-settings',
    type: 'module',
    viewId: 'system-settings',
    title: 'System Settings & Branding Configuration',
    description: 'Configure election portal logo, candidate theme colors, API integrations, and database connections.',
    category: 'Administration',
    iconName: 'Settings',
    badge: 'Config',
    tags: ['settings', 'branding', 'logo', 'theme', 'database setup', 'api keys', 'system configuration']
  }
];

// Curated Master Personnel List (Managers, Leads & Coordinators)
export const MASTER_PERSONNEL = [
  {
    id: 'cm-tariq',
    type: 'personnel',
    role: 'Campaign Manager',
    designation: 'Zonal Campaign Lead (Zone 1)',
    name: 'Mohd. Tariq',
    phone: '+91 98111 22334',
    email: 'tariq.campaign@election-os.org',
    zone: 'Zone 1: Jamia Nagar & Batla House Core',
    wards: 'Wards 1 to 4 (4 Wards, 94 Booths)',
    coverage: '94% Booth Coverage',
    status: 'Active',
    managedVoters: 92400,
    photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    tags: ['manager', 'tariq', 'zone 1', 'jamia', 'batla house', 'zonal lead']
  },
  {
    id: 'cm-rahul',
    type: 'personnel',
    role: 'Campaign Manager',
    designation: 'Ground Operations Manager (Zone 2)',
    name: 'Rahul Kumar',
    phone: '+91 98222 33445',
    email: 'rahul.kumar@campaign.in',
    zone: 'Zone 2: Abul Fazal Enclave & Shaheen Bagh',
    wards: 'Wards 5 to 8 (4 Wards, 88 Booths)',
    coverage: '91% Booth Coverage',
    status: 'Active',
    managedVoters: 86500,
    photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    tags: ['manager', 'rahul', 'zone 2', 'ground operations', 'shaheen bagh', 'abul fazal']
  },
  {
    id: 'cm-amit',
    type: 'personnel',
    role: 'Campaign Manager',
    designation: 'Zonal Campaign Incharge (Zone 3)',
    name: 'Amit Verma',
    phone: '+91 98333 44556',
    email: 'amit.verma@campaign.in',
    zone: 'Zone 3: Okhla Industrial Area & Jasola Vihar',
    wards: 'Wards 9 to 12 (4 Wards, 84 Booths)',
    coverage: '86% Booth Coverage',
    status: 'Active',
    managedVoters: 84200,
    photoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    tags: ['manager', 'amit', 'zone 3', 'okhla industrial', 'jasola', 'incharge']
  },
  {
    id: 'cm-suresh',
    type: 'personnel',
    role: 'Campaign Manager',
    designation: 'Field Logistics Coordinator (Zone 4)',
    name: 'Suresh Patel',
    phone: '+91 98444 55667',
    email: 'suresh.patel@campaign.in',
    zone: 'Zone 4: Sarita Vihar & Madanpur Khadar Extension',
    wards: 'Wards 13 to 16 (4 Wards, 76 Booths)',
    coverage: '76% Booth Coverage',
    status: 'Active',
    managedVoters: 75400,
    photoUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    tags: ['manager', 'suresh', 'zone 4', 'logistics', 'sarita vihar', 'madanpur']
  },
  {
    id: 'vol-priya',
    type: 'personnel',
    role: 'Booth Captain',
    designation: 'Lead Booth Captain & Women Outreach Head',
    name: 'Priya Sharma',
    phone: '+91 98555 66778',
    email: 'priya.sharma@volunteers.in',
    zone: 'Ward 12 (Godowlia / Lanka)',
    wards: 'Booth #88 & #89 (2,100 Electors)',
    coverage: '100% Surveyed',
    status: 'Active',
    managedVoters: 2100,
    photoUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    tags: ['priya', 'priya sharma', 'booth captain', 'women outreach', 'ward 12']
  },
  {
    id: 'vol-rajesh',
    type: 'personnel',
    role: 'Field Coordinator',
    designation: 'Polling Station Verification Officer',
    name: 'Rajesh Kumar',
    phone: '+91 98888 99001',
    email: 'rajesh.k@volunteers.in',
    zone: 'Ward 4 (Assi Ghat & Madanpura)',
    wards: 'Booths #42 to #48',
    coverage: '92% Verified',
    status: 'Active',
    managedVoters: 4500,
    photoUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
    tags: ['rajesh', 'field coordinator', 'polling station', 'booth 42']
  },
  {
    id: 'cand-asyed',
    type: 'personnel',
    role: 'Candidate',
    designation: 'Assembly Candidate (Okhla AC #54)',
    name: 'A syed',
    phone: '+91 98765 43210',
    email: 'aftabsyyed007@gmail.com',
    zone: 'Okhla Assembly Constituency (342 Booths)',
    wards: '16 Municipal Wards • 338,500 Electors',
    coverage: '86% Campaign Readiness',
    status: 'Approved Candidate',
    managedVoters: 338500,
    photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    tags: ['candidate', 'a syed', 'aap', 'okhla', 'mla candidate']
  },
  {
    id: 'cand-ananya',
    type: 'personnel',
    role: 'Candidate',
    designation: 'Assembly Candidate (Varanasi Cantt. AC #390)',
    name: 'Dr. Ananya Verma',
    phone: '+91 98112 23344',
    email: 'ananya.verma@campaign.in',
    zone: 'Varanasi Cantt. Assembly Constituency',
    wards: '18 Wards • 284,000 Electors',
    coverage: '88% Campaign Readiness',
    status: 'Approved Candidate',
    managedVoters: 284000,
    photoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80',
    tags: ['candidate', 'ananya verma', 'pdf', 'varanasi', 'cantt']
  }
];

// Curated Electoral Data (Constituencies, Key Polling Stations, Political Parties)
export const MASTER_ELECTORAL_DATA = [
  {
    id: 'ac-okhla-54',
    type: 'electoral_data',
    category: 'Assembly Constituency (AC)',
    title: 'Okhla Assembly Constituency (AC #54)',
    subtitle: 'Delhi (NCT) • East Delhi Parliamentary (PC #03)',
    electorate: '338,500 Registered Electors',
    boothCount: '342 Polling Booths (16 Wards)',
    margin: 'Winning Margin: 71,827 votes (58.9% Turnout)',
    demographics: 'Minority & Artisan Enclaves 48% • OBC 24% • General 18%',
    leadManager: 'Mohd. Tariq',
    tags: ['okhla', 'ac 54', 'delhi', 'east delhi', 'assembly constituency', 'jamia', 'batla house', 'shaheen bagh']
  },
  {
    id: 'ac-vns-cantt-390',
    type: 'electoral_data',
    category: 'Assembly Constituency (AC)',
    title: 'Varanasi Cantt. Assembly Constituency (AC #390)',
    subtitle: 'Uttar Pradesh • Varanasi Parliamentary (PC #77)',
    electorate: '284,000 Registered Electors',
    boothCount: '384 Polling Booths (18 Wards)',
    margin: 'Historical Margin: 66,844 votes (58.4% Turnout)',
    demographics: 'Artisans & Traders 38% • OBC 26% • Youth 32%',
    leadManager: 'Dr. Ananya Verma / Team',
    tags: ['varanasi', 'varanasi cantt', 'ac 390', 'uttar pradesh', 'kashi', 'godowlia', 'assi ghat']
  },
  {
    id: 'pc-east-delhi-03',
    type: 'electoral_data',
    category: 'Parliamentary Constituency (PC)',
    title: 'East Delhi Parliamentary Constituency (PC #03)',
    subtitle: 'NCT of Delhi • 10 Assembly Segments',
    electorate: '1,620,000 Registered Electors',
    boothCount: '1,540 Polling Stations',
    margin: 'Lok Sabha ECI Segment',
    demographics: 'Urban Middle Class & Working Enclaves',
    leadManager: 'Central Parliamentary Desk',
    tags: ['east delhi', 'pc 03', 'parliamentary constituency', 'lok sabha', 'delhi']
  },
  {
    id: 'pc-varanasi-77',
    type: 'electoral_data',
    category: 'Parliamentary Constituency (PC)',
    title: 'Varanasi Parliamentary Constituency (PC #77)',
    subtitle: 'Uttar Pradesh • 5 Assembly Segments',
    electorate: '1,840,000 Registered Electors',
    boothCount: '1,820 Polling Stations',
    margin: 'Key National Constituency',
    demographics: 'Heritage Urban Core + Semi-Rural Periphery',
    leadManager: 'State Campaign HQ',
    tags: ['varanasi', 'pc 77', 'parliamentary', 'kashi', 'lok sabha']
  },
  {
    id: 'booth-42-madanpura',
    type: 'electoral_data',
    category: 'Polling Booth',
    title: 'Polling Booth #42: Primary School Building, Madanpura West',
    subtitle: 'Ward 4 • Okhla / Varanasi Artisan Cluster',
    electorate: '890 Registered Electors (480 M / 410 F)',
    boothCount: '1 EVM Unit • VVPAT Station #42',
    margin: 'Priority Swing Booth (Target +180 votes)',
    demographics: 'Weaver Families & Small Shopkeepers',
    leadManager: 'Rajesh Kumar (Booth Captain)',
    tags: ['booth 42', 'booth', 'madanpura', 'primary school', 'polling station', 'evm']
  },
  {
    id: 'booth-88-jamia',
    type: 'electoral_data',
    category: 'Polling Booth',
    title: 'Polling Booth #88: Community Hall, Jamia Nagar Extension',
    subtitle: 'Ward 8 • Zone 1 Main Hub',
    electorate: '1,040 Registered Electors (540 M / 500 F)',
    boothCount: '2 EVM Units • VVPAT Station #88',
    margin: 'Stronghold Booth (88% Favorable Sentiment)',
    demographics: 'University Staff & Local Residents',
    leadManager: 'Priya Sharma (Booth Captain)',
    tags: ['booth 88', 'booth', 'jamia nagar', 'community hall', 'polling booth', 'evm']
  },
  {
    id: 'party-aap',
    type: 'electoral_data',
    category: 'Political Party',
    title: 'Aam Aadmi Party (AAP)',
    subtitle: 'National Party • Recognized Symbol: Broom (Jharoo)',
    electorate: 'Ruling Party in Delhi & Punjab',
    boothCount: 'State Convener: Arvind Kejriwal / Sanjay Singh',
    margin: 'Key Manifesto: 200 Units Free Power, Quality Mohalla Clinics',
    demographics: 'Clean Governance & Public Service Focus',
    leadManager: 'A syed (Okhla Nominee)',
    tags: ['aap', 'aam aadmi party', 'party', 'symbol', 'jharoo', 'broom']
  },
  {
    id: 'party-pdf',
    type: 'electoral_data',
    category: 'Political Party',
    title: 'Progressive Democratic Front (PDF / Independent)',
    subtitle: 'Regional Coalition • Symbol: Torch of Justice',
    electorate: 'Citizen Reform Coalition in UP & North India',
    boothCount: 'President: Dr. Ananya Verma',
    margin: 'Key Manifesto: Artisan Welfare & Solar Subsidies',
    demographics: 'Youth Employment & Healthcare Access',
    leadManager: 'Campaign Steering Committee',
    tags: ['pdf', 'progressive democratic front', 'party', 'independent', 'torch']
  }
];

// Curated Live Tasks & Operations
export const MASTER_TASKS_DATA = [
  {
    id: 'task-voter-verification',
    type: 'task',
    category: 'Ground Verification',
    title: 'Verify Polling Booth #42-48 Voter Lists & Delivery Slips',
    description: 'Ensure 4,500 voter slip packets are delivered door-to-door with phone verification logs.',
    assignee: 'Rajesh Kumar (Field Coordinator)',
    priority: 'Urgent',
    status: 'In Progress',
    dueDate: 'Today, 5:00 PM',
    progress: '68% Completed',
    tags: ['verification', 'voter list', 'booth 42', 'delivery slips', 'urgent task']
  },
  {
    id: 'task-handloom-speech',
    type: 'task',
    category: 'AI Content & Speech',
    title: 'Draft Handloom Weaver Community Keynote Speech',
    description: 'Synthesize ₹15 Crore solar loom subsidy pledge and raw material stabilization plan in Hinglish.',
    assignee: 'AI Speech Engine (Gemini 3.6)',
    priority: 'High',
    status: 'Ready for Review',
    dueDate: 'Tomorrow, 10:00 AM',
    progress: '100% Drafted',
    tags: ['speech', 'handloom', 'weaver', 'ai content', 'keynote', 'rally']
  },
  {
    id: 'task-canvassing-ward12',
    type: 'task',
    category: 'Field Operations',
    title: 'Coordinate Door-to-Door Canvassing Team in Ward 12',
    description: 'Mobilize 26 field volunteers for residential perimeter canvassing in Ravindrapuri Sectors A, B, C.',
    assignee: 'Priya Sharma (Booth Captain)',
    priority: 'High',
    status: 'In Progress',
    dueDate: 'Aug 24, 2026',
    progress: '45% Canvassed',
    tags: ['canvassing', 'ward 12', 'door to door', 'priya sharma', 'volunteers']
  },
  {
    id: 'task-eci-filing',
    type: 'task',
    category: 'Statutory Compliance',
    title: 'File ECI Weekly Expenditure Disclosure Form & Bank Reconciliation',
    description: 'Reconcile campaign expenditure ledger with statutory election observer guidelines.',
    assignee: 'Campaign Treasury Desk',
    priority: 'High',
    status: 'Completed',
    dueDate: 'Aug 20, 2026',
    progress: 'Submitted & Acknowledged',
    tags: ['eci', 'expenditure', 'statutory', 'finance', 'compliance', 'bank statement']
  },
  {
    id: 'task-water-logging',
    type: 'task',
    category: 'Public Grievance',
    title: 'Resolve Water Logging Grievance Escalation in Ward 7 (Lanka Crossing)',
    description: 'Deploy municipal coordination team to unclog main drainage culvert before candidate roadshow.',
    assignee: 'Amit Verma (Zonal Incharge)',
    priority: 'Urgent',
    status: 'In Progress',
    dueDate: 'Aug 22, 2026',
    progress: '40% Cleared',
    tags: ['waterlogging', 'drainage', 'ward 7', 'grievance', 'lanka crossing', 'urgent']
  }
];

// Helper to highlight matching text in strings
export function highlightMatch(text, query) {
  if (!text || !query) return text;
  const parts = String(text).split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
  return parts;
}

// Local Storage Key for Recent Queries
const RECENT_SEARCHES_KEY = 'campaign_os_recent_searches_v1';

export function getRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    return raw ? JSON.parse(raw) : ['Voters Database', 'Mohd. Tariq', 'Booth #42', 'Handloom Speech', 'Okhla AC'];
  } catch (e) {
    return ['Voters Database', 'Mohd. Tariq', 'Booth #42', 'Okhla AC'];
  }
}

export function saveRecentSearch(query) {
  if (!query || query.trim().length < 2) return;
  try {
    const current = getRecentSearches();
    const filtered = current.filter((q) => q.toLowerCase() !== query.trim().toLowerCase());
    const updated = [query.trim(), ...filtered].slice(0, 8);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Error saving recent search:', e);
  }
}

export function clearRecentSearches() {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch (e) {}
}

/**
 * Main Search Engine Function
 * @param {string} query - The search query
 * @param {Object} options - Search filters ({ category, limit, scope })
 */
export function searchGlobal(query = '', options = {}) {
  const trimmed = query.trim().toLowerCase();
  const activeCategory = options.category || 'all'; // 'all', 'modules', 'personnel', 'data', 'tasks', 'finance'

  // If query is empty, return suggested top items
  if (!trimmed) {
    return {
      totalMatches: SYSTEM_MODULES.length + MASTER_PERSONNEL.length,
      modules: SYSTEM_MODULES.slice(0, 6),
      personnel: MASTER_PERSONNEL.slice(0, 4),
      data: MASTER_ELECTORAL_DATA.slice(0, 4),
      tasks: MASTER_TASKS_DATA.slice(0, 4),
      allResults: [
        ...SYSTEM_MODULES.slice(0, 4),
        ...MASTER_PERSONNEL.slice(0, 3),
        ...MASTER_ELECTORAL_DATA.slice(0, 3),
        ...MASTER_TASKS_DATA.slice(0, 2)
      ]
    };
  }

  // Matching helper
  const matches = (item) => {
    const titleMatch = (item.title || item.name || '').toLowerCase().includes(trimmed);
    const descMatch = (item.description || item.subtitle || item.designation || '').toLowerCase().includes(trimmed);
    const roleMatch = (item.role || item.category || item.zone || '').toLowerCase().includes(trimmed);
    const tagMatch = Array.isArray(item.tags) && item.tags.some((t) => t.toLowerCase().includes(trimmed));
    const phoneMatch = item.phone ? item.phone.replace(/[^0-9]/g, '').includes(trimmed.replace(/[^0-9]/g, '')) : false;
    const emailMatch = (item.email || '').toLowerCase().includes(trimmed);
    const electorMatch = (item.electorate || item.wards || item.assignee || '').toLowerCase().includes(trimmed);

    return titleMatch || descMatch || roleMatch || tagMatch || phoneMatch || emailMatch || electorMatch;
  };

  const matchedModules = SYSTEM_MODULES.filter(matches);
  const matchedPersonnel = MASTER_PERSONNEL.filter(matches);
  const matchedData = MASTER_ELECTORAL_DATA.filter(matches);
  const matchedTasks = MASTER_TASKS_DATA.filter(matches);

  let combined = [];

  if (activeCategory === 'all') {
    combined = [...matchedModules, ...matchedPersonnel, ...matchedData, ...matchedTasks];
  } else if (activeCategory === 'modules') {
    combined = matchedModules;
  } else if (activeCategory === 'personnel' || activeCategory === 'managers') {
    combined = matchedPersonnel;
  } else if (activeCategory === 'data' || activeCategory === 'constituency') {
    combined = matchedData;
  } else if (activeCategory === 'tasks' || activeCategory === 'operations') {
    combined = matchedTasks;
  }

  return {
    query: trimmed,
    totalMatches: combined.length,
    modules: matchedModules,
    personnel: matchedPersonnel,
    data: matchedData,
    tasks: matchedTasks,
    allResults: combined
  };
}
