// scripts/update_canonical_manuals.js
import fs from 'fs';
import path from 'path';

console.log('Preparing canonical manual sections for SuperAdmin in userManualRoutes.js...');

const newSections = [
  {
    id: 'super-admin-core-operations',
    slug: 'super-admin-core-operations-guide',
    category: 'Core Operations',
    title: 'SuperAdmin Core Operations — Admin Dashboard, Campaign Hub, Live Command & KPIs',
    short_description: 'Operational manual for Super Administrators covering the 4 Core Operations modules: Campaign Admin Dashboard, Campaign Manager Hub, Live Command Center, and Campaign KPIs Dashboard.',
    roles: ['super_admin', 'admin'],
    order_index: 37,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'campaign-admin', label: 'Campaign Admin Dashboard' },
      { id: 'campaign-manager', label: 'Campaign Manager Hub' },
      { id: 'dashboard', label: 'Live Command Center' },
      { id: 'campaign-kpis', label: 'Campaign KPIs Dashboard' }
    ],
    tips: [
      'Use the top-level tenancy selector to pivot seamlessly between statewide aggregate views and individual candidate workspaces.',
      'During live campaign rallies and Polling Day, keep the Live Command Center open on a primary war room display with audio alerts enabled.',
      'Check the Constituency Health Status Table in Campaign Admin Dashboard every morning to spot unstaffed sectors early.'
    ],
    important_notes: [
      'SuperAdmin possesses cross-campaign, multi-tenant administrative oversight; mutations affect live campaign environments in real time.',
      'Telemetry events stream via WebSocket; if network latency exceeds 300ms, the UI automatically switches to optimized polling.'
    ],
    warnings: [
      'Emergency broadcasts transmitted from the Live Command Center reach all connected field workers immediately; verify text before transmitting.',
      'Do not modify active campaign delegation structures without notifying the designated Campaign Manager.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Operate the Campaign Admin Dashboard (Module A1)',
        action: 'Navigate to Sidebar → Core Operations → Campaign Admin Dashboard to inspect cross-campaign health.',
        detail: 'Monitor platform task velocity burn-downs, candidate onboarding statuses, and constituency health indicators across all active campaigns.',
        subSteps: [
          'Review top-level metric counters: Active Campaigns, Candidates Onboarded, Field Volunteers Mobilized, Voters Enrolled.',
          'Inspect Constituency Health Status Table; filter by State or District to isolate lagging campaigns (Red/Amber flags).',
          'Click on any red-flagged constituency row to expand drill-down modal showing active managers and open P1 tasks.',
          'Use "Broadcast War Room Directive" to alert coordinators of operational bottlenecks.'
        ],
        tips: ['Green indicates >80% booth check-in rate; Amber indicates 50-80%; Red indicates <50% daily field coverage.']
      },
      {
        stepNumber: 2,
        title: 'Supervise Tactical Execution in Campaign Manager Hub (Module A2)',
        action: 'Navigate to Sidebar → Core Operations → Campaign Manager Hub to audit the 3-tier delegation pipeline.',
        detail: 'Audit Candidate Directives → Manager Scoping → Volunteer Execution workflows, resolve stuck approvals, and balance sector workloads.',
        subSteps: [
          'Select target constituency from tenancy dropdown.',
          'Inspect the Kanban pipeline: Backlog, Assigned, In Progress, Submitted, Under Review, Approved.',
          'To override a stuck task, open task card, click "SuperAdmin Actions → Force Reassign", and select a new supervisor.',
          'Inspect geo-tagged completion photos and timestamps in the Evidence Queue before granting platform sign-off.'
        ],
        tips: ['Use Batch Dispatch to create identical compliance tasks across 50+ booths simultaneously.']
      },
      {
        stepNumber: 3,
        title: 'Direct Live War Room Command Center (Module A3)',
        action: 'Open Live Command Center for high-frequency situational awareness during rallies and Polling Day.',
        detail: 'Monitor live volunteer check-ins, voter slip distribution events, and urgent incident reports streaming over WebSockets.',
        subSteps: [
          'Set Live Feed filter to "Incidents & Warnings" during live election monitoring.',
          'Review incoming P1 alerts (e.g., booth disturbance, polling delays, EVM malfunction).',
          'Click event card to inspect exact booth coordinates, reporting agent name, and timestamp.',
          'Trigger "Emergency Broadcast" to dispatch push notifications to mobile clients with statutory compliance safeguards.'
        ],
        tips: ['Emergency broadcasts automatically respect ECI 48-hour silence period restrictions.']
      },
      {
        stepNumber: 4,
        title: 'Analyze Performance in Campaign KPIs Dashboard (Module A4)',
        action: 'Navigate to Campaign KPIs Dashboard to evaluate outreach velocity and conversion funnels.',
        detail: 'Evaluate voter contact velocity, supporter conversion rates, volunteer retention, and comparative constituency rankings.',
        subSteps: [
          'Select time horizon: Last 24 Hours, Last 7 Days, Month-to-Date, Full Campaign Cycle.',
          'Inspect the Outreach Funnel: Identified Voters → Contacted Voters → Identified Supporters → Committed Voters → Pledged Slips.',
          'Identify underperforming campaign offices and locate conversion bottlenecks.',
          'Click "Export Full KPI Pack" to generate an executive briefing in PDF or CSV format.'
        ],
        tips: ['Benchmark adjacent constituencies to reallocate surplus volunteer squads to deficit battlegrounds.']
      }
    ]
  },
  {
    id: 'super-admin-field-operations',
    slug: 'super-admin-field-operations-guide',
    category: 'Field Operations & Voters',
    title: 'SuperAdmin Field Operations & Voters — Public Site, Tasks, Voter Database & CRM',
    short_description: 'Operational manual for Super Administrators covering the 6 Field Operations modules: Preview Public Site, Action & Task Assignments, Voter Database & Tags, Electoral Roadmap, Volunteer Directory, and Candidate Approvals & CRM.',
    roles: ['super_admin', 'admin'],
    order_index: 38,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'public-landing', label: 'Preview Public Site' },
      { id: 'volunteer-tasks', label: 'Action & Task Assignments' },
      { id: 'voters', label: 'Voter Database & Tags' },
      { id: 'campaign-roadmap', label: 'Electoral Roadmap & Timeline' },
      { id: 'volunteers', label: 'Volunteer Directory' },
      { id: 'crm', label: 'Candidate Approvals & CRM' }
    ],
    tips: [
      'Always preview public candidate sites in both mobile (375px) and desktop (1440px) viewports before public launch.',
      'Enforce digital watermarking on all voter roll exports to guarantee compliance with statutory data privacy norms.',
      'Check statutory Form 26 affidavit disclosures thoroughly before approving candidate nominations.'
    ],
    important_notes: [
      'Candidate approvals and campaign tenant provisioning are strictly restricted to the SuperAdmin role.',
      'All voter search queries and export downloads are permanently logged in the PostgreSQL audit_logs table.'
    ],
    warnings: [
      'Never export unmasked voter rolls over public or unsecured Wi-Fi networks.',
      'Candidate suspensions immediately revoke all linked campaign manager and volunteer mobile tokens.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Audit & Preview Public Campaign Sites (Module B1)',
        action: 'Navigate to Sidebar → Field Operations & Voters → Preview Public Site.',
        detail: 'Verify public manifesto disclosures, volunteer enrollment forms, donation link integrity, and citizen polling station locators.',
        subSteps: [
          'Toggle viewport switch to inspect mobile smartphone and desktop browser rendering.',
          'Test volunteer signup form with sandbox data to verify confirmation SMS delivery.',
          'Verify that candidate Form 26 criminal background affidavits are prominently linked as required by ECI rules.',
          'Click "Edit in CMS" to update outdated policy copy or media banners.'
        ],
        tips: ['Ensure all images and embedded assets load securely over HTTPS with no mixed content warnings.']
      },
      {
        stepNumber: 2,
        title: 'Dispatch & Audit Ground Tasks (Module B2)',
        action: 'Navigate to Action & Task Assignments to supervise operational directives and proof reviews.',
        detail: 'Create bulk missions from templates, assign booth-level directives, and review volunteer completion evidence.',
        subSteps: [
          'Filter Kanban board by constituency and priority (P1 Urgent, High, Medium, Low).',
          'Use "Batch Create Tasks" to generate 50+ booth-level directives (e.g., banner inspection, voter slip distribution).',
          'Review submitted evidence photos in the Under Review column; inspect embedded GPS coordinates and timestamps.',
          'Click "Approve" to award volunteer activity points, or "Reject with Feedback" to request re-execution.'
        ],
        tips: ['P1 tasks remaining unreviewed for over 4 hours automatically trigger war room amber alerts.']
      },
      {
        stepNumber: 3,
        title: 'Govern Voter Database & Sentiment Tags (Module B3)',
        action: 'Navigate to Voter Database & Tags to manage elector records and privacy-compliant exports.',
        detail: 'Search voter rolls, inspect household family clusters, update political sentiment tags, and export certified canvassing sheets.',
        subSteps: [
          'Use rapid multi-attribute search: EPIC Number, Full Name, Relative Name, Age, Gender, Booth, House Number.',
          'Review the Voter Dossier drawer for interaction history, survey answers, and linked family members.',
          'Assign sentiment tags: Strong Supporter, Leaning Supporter, Undecided / Swing, Leaning Opponent, Hard Opponent.',
          'Export booth voter lists with dynamic SuperAdmin watermarking and audit logging.'
        ],
        tips: ['Voter phone numbers are dynamically masked for non-admin viewers to comply with data protection regulations.']
      },
      {
        stepNumber: 4,
        title: 'Enforce Statutory Electoral Roadmap & Milestones (Module B4)',
        action: 'Navigate to Electoral Roadmap & Timeline to track statutory election phases.',
        detail: 'Track statutory milestones: Gazette Notification, Nominations, Scrutiny, Withdrawal, Silence Period, Polling, Counting.',
        subSteps: [
          'Verify that phase dates match official ECI press releases and gazette notifications.',
          'Add campaign-specific milestones (e.g., Round 1 Canvassing Complete, Mega Rally, Manifesto Launch).',
          'Verify that the automated 48-Hour Silence Period rule is enabled to lock outbound broadcasts before polling.',
          'Monitor the real-time statutory countdown timer to ensure campaign teams file disclosures on schedule.'
        ],
        tips: ['Updating a phase date propagates automatically across all linked candidate campaign schedules.']
      },
      {
        stepNumber: 5,
        title: 'Oversee Volunteer Directory & Cadre Management (Module B5)',
        action: 'Navigate to Volunteer Directory to manage the statewide field workforce.',
        detail: 'Verify volunteer identity documents (KYC), assign supervisory cadres, track logged hours, and investigate misconduct complaints.',
        subSteps: [
          'Filter directory by status: Verified, Pending KYC, Rejected, Suspended.',
          'Inspect volunteer dossier: ID documents, completed tasks, GPS tracks, and engagement score.',
          'Promote active field workers to "Booth Captain" or "Sector In-Charge" and assign their supervisory boundary.',
          'Use "Suspend Account" to instantly revoke mobile app access for policy violators.'
        ],
        tips: ['High engagement scores automatically elevate volunteers on the campaign gamification leaderboard.']
      },
      {
        stepNumber: 6,
        title: 'Execute Candidate Approvals & Onboard Campaigns (Module B6)',
        action: 'Navigate to Candidate Approvals & CRM to review nominations and provision campaign tenancies.',
        detail: 'Examine candidate nomination packets, verify party authorization letters, check constituency conflicts, and provision workspaces.',
        subSteps: [
          'Inspect pending candidate dossier: Form 26, party ticket certification, educational and asset affidavits.',
          'Cross-reference the assigned constituency in Electoral Data Hub to confirm zero candidate collisions.',
          'Click "Approve & Provision Campaign" to trigger the automated database provisioning sequence.',
          'Verify that the candidate user account is created, constituency mapped, and invitation email dispatched.'
        ],
        tips: ['Campaign workspaces provision in under 2 seconds with default managers, ledgers, and roadmap milestones.']
      }
    ]
  },
  {
    id: 'super-admin-geospatial-intelligence',
    slug: 'super-admin-geospatial-intelligence-guide',
    category: 'Geospatial & Field Intelligence',
    title: 'SuperAdmin Geospatial & Field Intelligence — GIS, GPS, Telemetry & Ingestion',
    short_description: 'Operational manual for Super Administrators covering the 9 Geospatial & Field Intelligence modules: Booth Map & GIS, Volunteer GPS, Field Telemetry, Turnout Forecast, Electoral Heatmap, Electoral Data Hub, Candidate Management, Party Lifecycle, and Roll Ingestion Center.',
    roles: ['super_admin', 'admin'],
    order_index: 39,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'constituency-intel', label: 'Booth Map & GIS' },
      { id: 'gps-tracking', label: 'Volunteer GPS' },
      { id: 'field-telemetry', label: 'Field Telemetry' },
      { id: 'booth-canvassing', label: 'Turnout Forecast & Canvassing' },
      { id: 'electoral-heatmap', label: 'Electoral District Heatmap' },
      { id: 'electoral-data-hub', label: 'Electoral Data Hub' },
      { id: 'candidate-management', label: 'Candidate Management' },
      { id: 'party-lifecycle', label: 'Party & Candidate Lifecycle' },
      { id: 'electoral-import', label: 'Roll Ingestion Center' }
    ],
    tips: [
      'Verify that polling station GPS coordinates lie strictly inside the official boundary polygon of the Assembly Constituency.',
      'Use the breadcrumb route replay tool in Volunteer GPS to audit the veracity of reported door-to-door coverage.',
      'Set deduplication policy to Policy A during voter roll ingestion to update shifting voter addresses without creating duplicates.'
    ],
    important_notes: [
      'Master electoral geography modifications cascade to all linked polling booths and voter lists; always backup before bulk changes.',
      'Location tracking is automatically disabled after 21:00 PM or when volunteers tap End Field Session.'
    ],
    warnings: [
      'Never hard-delete a Parliamentary or Assembly constituency record that has linked voters or financial transactions.',
      'Ingesting corrupted CSV files without validating column mappings can corrupt booth voter counts.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Audit Polling Stations on Booth Map & GIS (Module C1)',
        action: 'Navigate to Booth Map & GIS to inspect polling station coordinates, clustering, and vulnerability layers.',
        detail: 'Examine spatial clustering, identify unmapped booths, inspect vulnerability classifications (Red/Amber), and correct inaccurate GPS coordinates.',
        subSteps: [
          'Filter by State → District → PC → AC.',
          'Toggle map layers: All Polling Stations, Vulnerable Booths, Historic Turnout Chloropleth, Active Volunteer Positions.',
          'Click any booth pin to view Booth Number, Location, Electors, Vulnerability Rating, and Assigned Captain.',
          'Click "Edit Coordinates", drag marker to physical building entrance, and click "Save Geopoint".'
        ],
        tips: ['Use satellite view to verify building gates and ensure accurate driving navigation for field teams.']
      },
      {
        stepNumber: 2,
        title: 'Track Ground Movement in Volunteer GPS (Module C2)',
        action: 'Navigate to Volunteer GPS to monitor live canvasser locations and replay historical walking routes.',
        detail: 'Monitor live field canvassers, detect geofence boundary deviations, and review historical door-to-door breadcrumbs.',
        subSteps: [
          'Filter map by status: Active Now, Idle > 30 Mins, Offline.',
          'Click a volunteer pin to open their Live Field Card showing battery level, network type, and active task.',
          'Click "Replay Route (Today)" to trace the volunteer\'s walking path, speed, and stops.',
          'Investigate SOS emergency alerts immediately if an emergency marker flashes on the map.'
        ],
        tips: ['The platform automatically detects and rejects mock GPS location spoofing apps.']
      },
      {
        stepNumber: 3,
        title: 'Monitor Live Events in Field Telemetry (Module C3)',
        action: 'Navigate to Field Telemetry to supervise the high-velocity stream of platform check-ins and device statuses.',
        detail: 'Supervise platform data ingestion rates, detect localized network outages, and triage high-priority incident alerts.',
        subSteps: [
          'Inspect real-time event stream: Check-ins, Voter Form Submissions, GPS Pings, Sync Completions.',
          'Monitor network health indicators (packet loss, latency, offline sync backlog).',
          'Expand technical event payloads: Client IP, Device Model, Battery, Network Type, Geo-Coordinates.',
          'Click "Escalate to War Room" on critical incidents to alert campaign legal and security officers.'
        ],
        tips: ['Normal field operational throughput ranges from 200 to 2,000 telemetry events per minute.']
      },
      {
        stepNumber: 4,
        title: 'Track Turnout Forecast & Canvassing (Module C4)',
        action: 'Navigate to Turnout Forecast & Canvassing to monitor Polling Day voting trends and dispatch GOTV squads.',
        detail: 'Compare actual hourly voter turnout against AI predictive benchmarks, identify deficit booths, and mobilize transport squads.',
        subSteps: [
          'Review morning turnout projections against historic 2014, 2019, and 2024 baselines.',
          'At 09:00, 11:00, 13:00, 15:00, and 17:00, verify incoming hourly turnout reports from booth polling agents.',
          'Inspect the Turnout Deficit Table to pinpoint booths where actual turnout is >15% below supporter targets.',
          'Click "Trigger GOTV Mobilization" to dispatch transport shuttles and door-to-door reminder squads.'
        ],
        tips: ['Prioritize mobilizing committed supporters in high-density booths during the final two hours of polling.']
      },
      {
        stepNumber: 5,
        title: 'Visualize Topography in Electoral District Heatmap (Module C5)',
        action: 'Navigate to Electoral District Heatmap to view D3 vector chloropleth maps of voter density and sentiment.',
        detail: 'Inspect statewide and district-level political battlegrounds, margin of victory projections, and canvassing coverage density.',
        subSteps: [
          'Select State and Election Type (Lok Sabha PC or Vidhan Sabha AC).',
          'Choose thematic layer: Battleground Heatmap, Voter Density, Canvassing Reach, Anti-Incumbency Index.',
          'Hover over any constituency polygon to view summary tooltips (Electors, Projected Margin, Top Local Issues).',
          'Click a constituency to open its comprehensive political dossier and jump to its command dashboard.'
        ],
        tips: ['Use scenario comparison to evaluate how shifts in turnout percentages alter projected seat tallies.']
      },
      {
        stepNumber: 6,
        title: 'Maintain Master Data in Electoral Data Hub (Module C6)',
        action: 'Navigate to Electoral Data Hub to govern the 6-tier master electoral geography hierarchy.',
        detail: 'Maintain States, Districts, PCs, ACs, Wards, and Polling Stations. Configure constituency relationships and reservation categories.',
        subSteps: [
          'Navigate the hierarchy tree: State → District → PC → AC → Ward → Booth.',
          'To create a missing constituency: Click "Add AC", select Parent District and PC, enter AC Code, Name, and Category (GEN/SC/ST).',
          'Manage PC-to-AC child linkages to ensure accurate representation in Lok Sabha campaigns.',
          'Click "Execute Master Hierarchy Reconciliation" to detect and repair orphan records.'
        ],
        tips: ['Ensure ECI 3-digit constituency codes match official Delimitation Commission schedules exactly.']
      },
      {
        stepNumber: 7,
        title: 'Manage Candidate Roster & Spending Limits (Module C7)',
        action: 'Navigate to Candidate Management to oversee candidate allocations and statutory budget caps.',
        detail: 'Track platform-wide candidates, monitor expenditures against statutory ECI limits (₹95L / ₹40L), and execute suspensions if required.',
        subSteps: [
          'Search candidate directory by Name, Party, or Constituency Code.',
          'Inspect real-time statutory spending progress bars; flag campaigns approaching 90% threshold.',
          'To adjust statutory limits, click "Edit Limits", enter revised cap with supporting ECI notification, and save.',
          'If nomination is rejected by Returning Officer, click "Emergency Actions → Suspend Campaign Cascade" to freeze write operations.'
        ],
        tips: ['Suspension cascade revokes active JWT tokens while preserving historical financial records for audit.']
      },
      {
        stepNumber: 8,
        title: 'Guide Candidates Through Party & Candidate Lifecycle (Module C8)',
        action: 'Navigate to Party & Candidate Lifecycle to advance campaigns through the 7 statutory election stages.',
        detail: 'Manage candidate progression from ticket vetting, nomination filing, scrutiny clearance (Form 7A), to silence and polling.',
        subSteps: [
          'Select Political Party and active Election Phase.',
          'Inspect candidate counts across the 7 pipeline stages.',
          'Following official Scrutiny Day, select cleared candidates and click "Advance to Stage 4 (Active Campaigning)".',
          'The platform automatically unlocks voter canvassing, SMS broadcasting, and volunteer dispatch tools.'
        ],
        tips: ['Campaign tools remain restricted during Pre-Nomination Stage 1 to prevent statutory compliance violations.']
      },
      {
        stepNumber: 9,
        title: 'Ingest Voter Rolls in Roll Ingestion Center (Module C9)',
        action: 'Navigate to Roll Ingestion Center to execute high-throughput CSV/Excel electoral roll imports.',
        detail: 'Upload official voter rolls, map spreadsheet columns to canonical schema fields, resolve duplicates, and commit batch records.',
        subSteps: [
          'Select Target State, District, and Assembly Constituency.',
          'Upload official roll file (.csv or .xlsx up to 100MB).',
          'Verify auto-mapped canonical headers (epic_number, voter_name, relative_name, age, gender, house_number, booth_number).',
          'Select Deduplication Policy (Policy A: Update Existing Records on Duplicate EPIC).',
          'Click "Execute Batch Ingestion" and monitor real-time progress bar (approx. 2,500 records/batch).',
          'Review ingestion summary and download audit receipt with SHA-256 file checksum.'
        ],
        tips: ['Ingest rolls in constituency-by-constituency sequence to optimize PostgreSQL memory and index updates.']
      }
    ]
  }
];

// Read userManualRoutes.js
const routesPath = path.resolve('src/server/userManualRoutes.js');
let code = fs.readFileSync(routesPath, 'utf8');

// Check if sections already added
if (code.includes('super-admin-core-operations')) {
  console.log('Sections already present in userManualRoutes.js. Skipping insertion.');
} else {
  // Find where CANONICAL_MANUAL_SECTIONS array is defined and insert new sections
  const insertMarker = "export const CANONICAL_MANUAL_SECTIONS = [";
  const markerIdx = code.indexOf(insertMarker);
  if (markerIdx === -1) {
    console.error('Could not find CANONICAL_MANUAL_SECTIONS declaration in userManualRoutes.js');
    process.exit(1);
  }

  // Format new sections as JSON code
  const sectionsCode = JSON.stringify(newSections, null, 2).slice(1, -1).trim() + ',';

  code = code.slice(0, markerIdx + insertMarker.length) + '\n' + sectionsCode + '\n' + code.slice(markerIdx + insertMarker.length);
  fs.writeFileSync(routesPath, code, 'utf8');
  console.log('Successfully inserted new SuperAdmin canonical sections into userManualRoutes.js.');
}
