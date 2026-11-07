// src/server/userManualRoutes.js
/**
 * Dynamic User Manual & Role-Based Operational Help System API
 * Backed by PostgreSQL / Neon Database
 * 
 * Supports:
 * - Real-time CRUD for Super Admins (Add, Edit, Reorder, Publish/Unpublish, Delete)
 * - Flexible Role-Based filtering (Super Admin, Party, Candidate, Campaign Manager, Volunteer, Survey / Intel)
 * - Rich step-by-step workflow definitions with sub-steps, tips, notes, warnings, and screenshots
 * - Self-healing schema generation & canonical seed data initialization
 */

import { requireAuth } from './authMiddleware.js';
import { buildSingleManualPdf, buildAllManualsPdf } from './pdfManualGenerator.js';

// Canonical initial operational guides matching the user specifications
export const CANONICAL_MANUAL_SECTIONS = [
{
    "id": "super-admin-core-operations",
    "slug": "super-admin-core-operations-guide",
    "category": "Core Operations",
    "title": "SuperAdmin Core Operations — Admin Dashboard, Campaign Hub, Live Command & KPIs",
    "short_description": "Operational manual for Super Administrators covering the 4 Core Operations modules: Campaign Admin Dashboard, Campaign Manager Hub, Live Command Center, and Campaign KPIs Dashboard.",
    "roles": [
      "super_admin",
      "admin"
    ],
    "order_index": 37,
    "is_published": true,
    "image_url": "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80",
    "related_modules": [
      {
        "id": "campaign-admin",
        "label": "Campaign Admin Dashboard"
      },
      {
        "id": "campaign-manager",
        "label": "Campaign Manager Hub"
      },
      {
        "id": "dashboard",
        "label": "Live Command Center"
      },
      {
        "id": "campaign-kpis",
        "label": "Campaign KPIs Dashboard"
      }
    ],
    "tips": [
      "Use the top-level tenancy selector to pivot seamlessly between statewide aggregate views and individual candidate workspaces.",
      "During live campaign rallies and Polling Day, keep the Live Command Center open on a primary war room display with audio alerts enabled.",
      "Check the Constituency Health Status Table in Campaign Admin Dashboard every morning to spot unstaffed sectors early."
    ],
    "important_notes": [
      "SuperAdmin possesses cross-campaign, multi-tenant administrative oversight; mutations affect live campaign environments in real time.",
      "Telemetry events stream via WebSocket; if network latency exceeds 300ms, the UI automatically switches to optimized polling."
    ],
    "warnings": [
      "Emergency broadcasts transmitted from the Live Command Center reach all connected field workers immediately; verify text before transmitting.",
      "Do not modify active campaign delegation structures without notifying the designated Campaign Manager."
    ],
    "steps": [
      {
        "stepNumber": 1,
        "title": "Operate the Campaign Admin Dashboard (Module A1)",
        "action": "Navigate to Sidebar → Core Operations → Campaign Admin Dashboard to inspect cross-campaign health.",
        "detail": "Monitor platform task velocity burn-downs, candidate onboarding statuses, and constituency health indicators across all active campaigns.",
        "subSteps": [
          "Review top-level metric counters: Active Campaigns, Candidates Onboarded, Field Volunteers Mobilized, Voters Enrolled.",
          "Inspect Constituency Health Status Table; filter by State or District to isolate lagging campaigns (Red/Amber flags).",
          "Click on any red-flagged constituency row to expand drill-down modal showing active managers and open P1 tasks.",
          "Use \"Broadcast War Room Directive\" to alert coordinators of operational bottlenecks."
        ],
        "tips": [
          "Green indicates >80% booth check-in rate; Amber indicates 50-80%; Red indicates <50% daily field coverage."
        ]
      },
      {
        "stepNumber": 2,
        "title": "Supervise Tactical Execution in Campaign Manager Hub (Module A2)",
        "action": "Navigate to Sidebar → Core Operations → Campaign Manager Hub to audit the 3-tier delegation pipeline.",
        "detail": "Audit Candidate Directives → Manager Scoping → Volunteer Execution workflows, resolve stuck approvals, and balance sector workloads.",
        "subSteps": [
          "Select target constituency from tenancy dropdown.",
          "Inspect the Kanban pipeline: Backlog, Assigned, In Progress, Submitted, Under Review, Approved.",
          "To override a stuck task, open task card, click \"SuperAdmin Actions → Force Reassign\", and select a new supervisor.",
          "Inspect geo-tagged completion photos and timestamps in the Evidence Queue before granting platform sign-off."
        ],
        "tips": [
          "Use Batch Dispatch to create identical compliance tasks across 50+ booths simultaneously."
        ]
      },
      {
        "stepNumber": 3,
        "title": "Direct Live War Room Command Center (Module A3)",
        "action": "Open Live Command Center for high-frequency situational awareness during rallies and Polling Day.",
        "detail": "Monitor live volunteer check-ins, voter slip distribution events, and urgent incident reports streaming over WebSockets.",
        "subSteps": [
          "Set Live Feed filter to \"Incidents & Warnings\" during live election monitoring.",
          "Review incoming P1 alerts (e.g., booth disturbance, polling delays, EVM malfunction).",
          "Click event card to inspect exact booth coordinates, reporting agent name, and timestamp.",
          "Trigger \"Emergency Broadcast\" to dispatch push notifications to mobile clients with statutory compliance safeguards."
        ],
        "tips": [
          "Emergency broadcasts automatically respect ECI 48-hour silence period restrictions."
        ]
      },
      {
        "stepNumber": 4,
        "title": "Analyze Performance in Campaign KPIs Dashboard (Module A4)",
        "action": "Navigate to Campaign KPIs Dashboard to evaluate outreach velocity and conversion funnels.",
        "detail": "Evaluate voter contact velocity, supporter conversion rates, volunteer retention, and comparative constituency rankings.",
        "subSteps": [
          "Select time horizon: Last 24 Hours, Last 7 Days, Month-to-Date, Full Campaign Cycle.",
          "Inspect the Outreach Funnel: Identified Voters → Contacted Voters → Identified Supporters → Committed Voters → Pledged Slips.",
          "Identify underperforming campaign offices and locate conversion bottlenecks.",
          "Click \"Export Full KPI Pack\" to generate an executive briefing in PDF or CSV format."
        ],
        "tips": [
          "Benchmark adjacent constituencies to reallocate surplus volunteer squads to deficit battlegrounds."
        ]
      }
    ]
  },
  {
    "id": "super-admin-field-operations",
    "slug": "super-admin-field-operations-guide",
    "category": "Field Operations & Voters",
    "title": "SuperAdmin Field Operations & Voters — Public Site, Tasks, Voter Database & CRM",
    "short_description": "Operational manual for Super Administrators covering the 6 Field Operations modules: Preview Public Site, Action & Task Assignments, Voter Database & Tags, Electoral Roadmap, Volunteer Directory, and Candidate Approvals & CRM.",
    "roles": [
      "super_admin",
      "admin"
    ],
    "order_index": 38,
    "is_published": true,
    "image_url": "https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80",
    "related_modules": [
      {
        "id": "public-landing",
        "label": "Preview Public Site"
      },
      {
        "id": "volunteer-tasks",
        "label": "Action & Task Assignments"
      },
      {
        "id": "voters",
        "label": "Voter Database & Tags"
      },
      {
        "id": "campaign-roadmap",
        "label": "Electoral Roadmap & Timeline"
      },
      {
        "id": "volunteers",
        "label": "Volunteer Directory"
      },
      {
        "id": "crm",
        "label": "Candidate Approvals & CRM"
      }
    ],
    "tips": [
      "Always preview public candidate sites in both mobile (375px) and desktop (1440px) viewports before public launch.",
      "Enforce digital watermarking on all voter roll exports to guarantee compliance with statutory data privacy norms.",
      "Check statutory Form 26 affidavit disclosures thoroughly before approving candidate nominations."
    ],
    "important_notes": [
      "Candidate approvals and campaign tenant provisioning are strictly restricted to the SuperAdmin role.",
      "All voter search queries and export downloads are permanently logged in the PostgreSQL audit_logs table."
    ],
    "warnings": [
      "Never export unmasked voter rolls over public or unsecured Wi-Fi networks.",
      "Candidate suspensions immediately revoke all linked campaign manager and volunteer mobile tokens."
    ],
    "steps": [
      {
        "stepNumber": 1,
        "title": "Audit & Preview Public Campaign Sites (Module B1)",
        "action": "Navigate to Sidebar → Field Operations & Voters → Preview Public Site.",
        "detail": "Verify public manifesto disclosures, volunteer enrollment forms, donation link integrity, and citizen polling station locators.",
        "subSteps": [
          "Toggle viewport switch to inspect mobile smartphone and desktop browser rendering.",
          "Test volunteer signup form with sandbox data to verify confirmation SMS delivery.",
          "Verify that candidate Form 26 criminal background affidavits are prominently linked as required by ECI rules.",
          "Click \"Edit in CMS\" to update outdated policy copy or media banners."
        ],
        "tips": [
          "Ensure all images and embedded assets load securely over HTTPS with no mixed content warnings."
        ]
      },
      {
        "stepNumber": 2,
        "title": "Dispatch & Audit Ground Tasks (Module B2)",
        "action": "Navigate to Action & Task Assignments to supervise operational directives and proof reviews.",
        "detail": "Create bulk missions from templates, assign booth-level directives, and review volunteer completion evidence.",
        "subSteps": [
          "Filter Kanban board by constituency and priority (P1 Urgent, High, Medium, Low).",
          "Use \"Batch Create Tasks\" to generate 50+ booth-level directives (e.g., banner inspection, voter slip distribution).",
          "Review submitted evidence photos in the Under Review column; inspect embedded GPS coordinates and timestamps.",
          "Click \"Approve\" to award volunteer activity points, or \"Reject with Feedback\" to request re-execution."
        ],
        "tips": [
          "P1 tasks remaining unreviewed for over 4 hours automatically trigger war room amber alerts."
        ]
      },
      {
        "stepNumber": 3,
        "title": "Govern Voter Database & Sentiment Tags (Module B3)",
        "action": "Navigate to Voter Database & Tags to manage elector records and privacy-compliant exports.",
        "detail": "Search voter rolls, inspect household family clusters, update political sentiment tags, and export certified canvassing sheets.",
        "subSteps": [
          "Use rapid multi-attribute search: EPIC Number, Full Name, Relative Name, Age, Gender, Booth, House Number.",
          "Review the Voter Dossier drawer for interaction history, survey answers, and linked family members.",
          "Assign sentiment tags: Strong Supporter, Leaning Supporter, Undecided / Swing, Leaning Opponent, Hard Opponent.",
          "Export booth voter lists with dynamic SuperAdmin watermarking and audit logging."
        ],
        "tips": [
          "Voter phone numbers are dynamically masked for non-admin viewers to comply with data protection regulations."
        ]
      },
      {
        "stepNumber": 4,
        "title": "Enforce Statutory Electoral Roadmap & Milestones (Module B4)",
        "action": "Navigate to Electoral Roadmap & Timeline to track statutory election phases.",
        "detail": "Track statutory milestones: Gazette Notification, Nominations, Scrutiny, Withdrawal, Silence Period, Polling, Counting.",
        "subSteps": [
          "Verify that phase dates match official ECI press releases and gazette notifications.",
          "Add campaign-specific milestones (e.g., Round 1 Canvassing Complete, Mega Rally, Manifesto Launch).",
          "Verify that the automated 48-Hour Silence Period rule is enabled to lock outbound broadcasts before polling.",
          "Monitor the real-time statutory countdown timer to ensure campaign teams file disclosures on schedule."
        ],
        "tips": [
          "Updating a phase date propagates automatically across all linked candidate campaign schedules."
        ]
      },
      {
        "stepNumber": 5,
        "title": "Oversee Volunteer Directory & Cadre Management (Module B5)",
        "action": "Navigate to Volunteer Directory to manage the statewide field workforce.",
        "detail": "Verify volunteer identity documents (KYC), assign supervisory cadres, track logged hours, and investigate misconduct complaints.",
        "subSteps": [
          "Filter directory by status: Verified, Pending KYC, Rejected, Suspended.",
          "Inspect volunteer dossier: ID documents, completed tasks, GPS tracks, and engagement score.",
          "Promote active field workers to \"Booth Captain\" or \"Sector In-Charge\" and assign their supervisory boundary.",
          "Use \"Suspend Account\" to instantly revoke mobile app access for policy violators."
        ],
        "tips": [
          "High engagement scores automatically elevate volunteers on the campaign gamification leaderboard."
        ]
      },
      {
        "stepNumber": 6,
        "title": "Execute Candidate Approvals & Onboard Campaigns (Module B6)",
        "action": "Navigate to Candidate Approvals & CRM to review nominations and provision campaign tenancies.",
        "detail": "Examine candidate nomination packets, verify party authorization letters, check constituency conflicts, and provision workspaces.",
        "subSteps": [
          "Inspect pending candidate dossier: Form 26, party ticket certification, educational and asset affidavits.",
          "Cross-reference the assigned constituency in Electoral Data Hub to confirm zero candidate collisions.",
          "Click \"Approve & Provision Campaign\" to trigger the automated database provisioning sequence.",
          "Verify that the candidate user account is created, constituency mapped, and invitation email dispatched."
        ],
        "tips": [
          "Campaign workspaces provision in under 2 seconds with default managers, ledgers, and roadmap milestones."
        ]
      }
    ]
  },
  {
    "id": "super-admin-geospatial-intelligence",
    "slug": "super-admin-geospatial-intelligence-guide",
    "category": "Geospatial & Field Intelligence",
    "title": "SuperAdmin Geospatial & Field Intelligence — GIS, GPS, Telemetry & Ingestion",
    "short_description": "Operational manual for Super Administrators covering the 9 Geospatial & Field Intelligence modules: Booth Map & GIS, Volunteer GPS, Field Telemetry, Turnout Forecast, Electoral Heatmap, Electoral Data Hub, Candidate Management, Party Lifecycle, and Roll Ingestion Center.",
    "roles": [
      "super_admin",
      "admin"
    ],
    "order_index": 39,
    "is_published": true,
    "image_url": "https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=1200&q=80",
    "related_modules": [
      {
        "id": "constituency-intel",
        "label": "Booth Map & GIS"
      },
      {
        "id": "gps-tracking",
        "label": "Volunteer GPS"
      },
      {
        "id": "field-telemetry",
        "label": "Field Telemetry"
      },
      {
        "id": "booth-canvassing",
        "label": "Turnout Forecast & Canvassing"
      },
      {
        "id": "electoral-heatmap",
        "label": "Electoral District Heatmap"
      },
      {
        "id": "electoral-data-hub",
        "label": "Electoral Data Hub"
      },
      {
        "id": "candidate-management",
        "label": "Candidate Management"
      },
      {
        "id": "party-lifecycle",
        "label": "Party & Candidate Lifecycle"
      },
      {
        "id": "electoral-import",
        "label": "Roll Ingestion Center"
      }
    ],
    "tips": [
      "Verify that polling station GPS coordinates lie strictly inside the official boundary polygon of the Assembly Constituency.",
      "Use the breadcrumb route replay tool in Volunteer GPS to audit the veracity of reported door-to-door coverage.",
      "Set deduplication policy to Policy A during voter roll ingestion to update shifting voter addresses without creating duplicates."
    ],
    "important_notes": [
      "Master electoral geography modifications cascade to all linked polling booths and voter lists; always backup before bulk changes.",
      "Location tracking is automatically disabled after 21:00 PM or when volunteers tap End Field Session."
    ],
    "warnings": [
      "Never hard-delete a Parliamentary or Assembly constituency record that has linked voters or financial transactions.",
      "Ingesting corrupted CSV files without validating column mappings can corrupt booth voter counts."
    ],
    "steps": [
      {
        "stepNumber": 1,
        "title": "Audit Polling Stations on Booth Map & GIS (Module C1)",
        "action": "Navigate to Booth Map & GIS to inspect polling station coordinates, clustering, and vulnerability layers.",
        "detail": "Examine spatial clustering, identify unmapped booths, inspect vulnerability classifications (Red/Amber), and correct inaccurate GPS coordinates.",
        "subSteps": [
          "Filter by State → District → PC → AC.",
          "Toggle map layers: All Polling Stations, Vulnerable Booths, Historic Turnout Chloropleth, Active Volunteer Positions.",
          "Click any booth pin to view Booth Number, Location, Electors, Vulnerability Rating, and Assigned Captain.",
          "Click \"Edit Coordinates\", drag marker to physical building entrance, and click \"Save Geopoint\"."
        ],
        "tips": [
          "Use satellite view to verify building gates and ensure accurate driving navigation for field teams."
        ]
      },
      {
        "stepNumber": 2,
        "title": "Track Ground Movement in Volunteer GPS (Module C2)",
        "action": "Navigate to Volunteer GPS to monitor live canvasser locations and replay historical walking routes.",
        "detail": "Monitor live field canvassers, detect geofence boundary deviations, and review historical door-to-door breadcrumbs.",
        "subSteps": [
          "Filter map by status: Active Now, Idle > 30 Mins, Offline.",
          "Click a volunteer pin to open their Live Field Card showing battery level, network type, and active task.",
          "Click \"Replay Route (Today)\" to trace the volunteer's walking path, speed, and stops.",
          "Investigate SOS emergency alerts immediately if an emergency marker flashes on the map."
        ],
        "tips": [
          "The platform automatically detects and rejects mock GPS location spoofing apps."
        ]
      },
      {
        "stepNumber": 3,
        "title": "Monitor Live Events in Field Telemetry (Module C3)",
        "action": "Navigate to Field Telemetry to supervise the high-velocity stream of platform check-ins and device statuses.",
        "detail": "Supervise platform data ingestion rates, detect localized network outages, and triage high-priority incident alerts.",
        "subSteps": [
          "Inspect real-time event stream: Check-ins, Voter Form Submissions, GPS Pings, Sync Completions.",
          "Monitor network health indicators (packet loss, latency, offline sync backlog).",
          "Expand technical event payloads: Client IP, Device Model, Battery, Network Type, Geo-Coordinates.",
          "Click \"Escalate to War Room\" on critical incidents to alert campaign legal and security officers."
        ],
        "tips": [
          "Normal field operational throughput ranges from 200 to 2,000 telemetry events per minute."
        ]
      },
      {
        "stepNumber": 4,
        "title": "Track Turnout Forecast & Canvassing (Module C4)",
        "action": "Navigate to Turnout Forecast & Canvassing to monitor Polling Day voting trends and dispatch GOTV squads.",
        "detail": "Compare actual hourly voter turnout against AI predictive benchmarks, identify deficit booths, and mobilize transport squads.",
        "subSteps": [
          "Review morning turnout projections against historic 2014, 2019, and 2024 baselines.",
          "At 09:00, 11:00, 13:00, 15:00, and 17:00, verify incoming hourly turnout reports from booth polling agents.",
          "Inspect the Turnout Deficit Table to pinpoint booths where actual turnout is >15% below supporter targets.",
          "Click \"Trigger GOTV Mobilization\" to dispatch transport shuttles and door-to-door reminder squads."
        ],
        "tips": [
          "Prioritize mobilizing committed supporters in high-density booths during the final two hours of polling."
        ]
      },
      {
        "stepNumber": 5,
        "title": "Visualize Topography in Electoral District Heatmap (Module C5)",
        "action": "Navigate to Electoral District Heatmap to view D3 vector chloropleth maps of voter density and sentiment.",
        "detail": "Inspect statewide and district-level political battlegrounds, margin of victory projections, and canvassing coverage density.",
        "subSteps": [
          "Select State and Election Type (Lok Sabha PC or Vidhan Sabha AC).",
          "Choose thematic layer: Battleground Heatmap, Voter Density, Canvassing Reach, Anti-Incumbency Index.",
          "Hover over any constituency polygon to view summary tooltips (Electors, Projected Margin, Top Local Issues).",
          "Click a constituency to open its comprehensive political dossier and jump to its command dashboard."
        ],
        "tips": [
          "Use scenario comparison to evaluate how shifts in turnout percentages alter projected seat tallies."
        ]
      },
      {
        "stepNumber": 6,
        "title": "Maintain Master Data in Electoral Data Hub (Module C6)",
        "action": "Navigate to Electoral Data Hub to govern the 6-tier master electoral geography hierarchy.",
        "detail": "Maintain States, Districts, PCs, ACs, Wards, and Polling Stations. Configure constituency relationships and reservation categories.",
        "subSteps": [
          "Navigate the hierarchy tree: State → District → PC → AC → Ward → Booth.",
          "To create a missing constituency: Click \"Add AC\", select Parent District and PC, enter AC Code, Name, and Category (GEN/SC/ST).",
          "Manage PC-to-AC child linkages to ensure accurate representation in Lok Sabha campaigns.",
          "Click \"Execute Master Hierarchy Reconciliation\" to detect and repair orphan records."
        ],
        "tips": [
          "Ensure ECI 3-digit constituency codes match official Delimitation Commission schedules exactly."
        ]
      },
      {
        "stepNumber": 7,
        "title": "Manage Candidate Roster & Spending Limits (Module C7)",
        "action": "Navigate to Candidate Management to oversee candidate allocations and statutory budget caps.",
        "detail": "Track platform-wide candidates, monitor expenditures against statutory ECI limits (₹95L / ₹40L), and execute suspensions if required.",
        "subSteps": [
          "Search candidate directory by Name, Party, or Constituency Code.",
          "Inspect real-time statutory spending progress bars; flag campaigns approaching 90% threshold.",
          "To adjust statutory limits, click \"Edit Limits\", enter revised cap with supporting ECI notification, and save.",
          "If nomination is rejected by Returning Officer, click \"Emergency Actions → Suspend Campaign Cascade\" to freeze write operations."
        ],
        "tips": [
          "Suspension cascade revokes active JWT tokens while preserving historical financial records for audit."
        ]
      },
      {
        "stepNumber": 8,
        "title": "Guide Candidates Through Party & Candidate Lifecycle (Module C8)",
        "action": "Navigate to Party & Candidate Lifecycle to advance campaigns through the 7 statutory election stages.",
        "detail": "Manage candidate progression from ticket vetting, nomination filing, scrutiny clearance (Form 7A), to silence and polling.",
        "subSteps": [
          "Select Political Party and active Election Phase.",
          "Inspect candidate counts across the 7 pipeline stages.",
          "Following official Scrutiny Day, select cleared candidates and click \"Advance to Stage 4 (Active Campaigning)\".",
          "The platform automatically unlocks voter canvassing, SMS broadcasting, and volunteer dispatch tools."
        ],
        "tips": [
          "Campaign tools remain restricted during Pre-Nomination Stage 1 to prevent statutory compliance violations."
        ]
      },
      {
        "stepNumber": 9,
        "title": "Ingest Voter Rolls in Roll Ingestion Center (Module C9)",
        "action": "Navigate to Roll Ingestion Center to execute high-throughput CSV/Excel electoral roll imports.",
        "detail": "Upload official voter rolls, map spreadsheet columns to canonical schema fields, resolve duplicates, and commit batch records.",
        "subSteps": [
          "Select Target State, District, and Assembly Constituency.",
          "Upload official roll file (.csv or .xlsx up to 100MB).",
          "Verify auto-mapped canonical headers (epic_number, voter_name, relative_name, age, gender, house_number, booth_number).",
          "Select Deduplication Policy (Policy A: Update Existing Records on Duplicate EPIC).",
          "Click \"Execute Batch Ingestion\" and monitor real-time progress bar (approx. 2,500 records/batch).",
          "Review ingestion summary and download audit receipt with SHA-256 file checksum."
        ],
        "tips": [
          "Ingest rolls in constituency-by-constituency sequence to optimize PostgreSQL memory and index updates."
        ]
      }
    ]
  },

  {
    id: 'manual-glossary-guide',
    slug: 'manual-glossary-guide',
    category: 'Beginner Glossary & Terminology',
    title: 'Beginner Operational Glossary & Platform Terminology',
    short_description: 'Plain-language operational dictionary defining core platform concepts, task statuses, role boundaries, and technical GIS/telemetry terms with clear illustrative examples.',
    roles: ['candidate', 'campaign_manager', 'volunteer', 'admin', 'super_admin', 'party', 'survey_intel'],
    order_index: 5,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'candidate-dashboard', label: 'Candidate Dashboard' },
      { id: 'campaign-manager-hub', label: 'Campaign Manager Hub OS' },
      { id: 'volunteer-portal', label: 'Volunteer Portal' },
      { id: 'electoral-hub', label: 'Electoral Data Hub' }
    ],
    tips: [
      'Refer to this glossary whenever you encounter unfamiliar terminology in task cards or war room analytics.',
      'All task statuses follow a strict sequential progression: Created/Backlog → Assigned → In Progress → Submitted → Under Review → Approved/Completed.'
    ],
    important_notes: [
      'Terminology is standardized across all candidate, campaign manager, and volunteer interfaces to ensure seamless war room communication.'
    ],
    warnings: [
      'Do not confuse Task Owner (the creator/delegator) with Assignee (the person responsible for executing fieldwork).'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Core Dashboard & Operational Scope Terms',
        action: 'Understand fundamental navigation and scope definitions.',
        detail: 'Definitions of high-level campaign views and geographical boundaries.',
        subSteps: [
          'Dashboard: The central post-login operational screen displaying metrics, active tasks, alerts, and quick actions tailored to your user role.',
          'Operational Scope: The specific geographical boundary (Constituency, Sector, Ward, or Polling Booth) assigned to a user account restricting data visibility and action authority.'
        ],
        tips: ['Example: A Campaign Manager assigned to Ward 12 has an Operational Scope restricted to Ward 12 booths.']
      },
      {
        stepNumber: 2,
        title: 'Task Management & Ownership Terms',
        action: 'Understand task lifecycle roles and metadata.',
        detail: 'Key roles and parameters used when defining operational directives.',
        subSteps: [
          'Task: A discrete, actionable directive assigned to campaign personnel with specific instructions, location, priority, and deadline.',
          'Task Owner: The authorized user (Candidate or Campaign Manager) who created and issued the task directive.',
          'Assignee: The verified team member or volunteer responsible for performing the task fieldwork.',
          'Priority: The urgency classification of a task (P1 Urgent, High, Medium, Low) determining war room escalation order.',
          'Deadline: The required calendar date and time by which a task must be completed and submitted.'
        ],
        tips: ['Example: Candidate (Task Owner) assigns "Banner Installation" to John (Assignee) with High Priority and 5:00 PM Deadline.']
      },
      {
        stepNumber: 3,
        title: 'Task Status Lifecycle Terms',
        action: 'Understand progress states from creation to completion.',
        detail: 'Sequential status indicators used across all war room dashboards.',
        subSteps: [
          'Created / Backlog: Task is created in system but fieldwork has not yet commenced.',
          'Assigned: Task is assigned to a designated manager or volunteer and awaiting check-in.',
          'In Progress: Assignee has acknowledged the task and active ground execution is underway.',
          'Submitted: Assignee has finished fieldwork and submitted completion proof for manager review.',
          'Under Review: Task proof is currently under inspection by the Task Owner or Campaign Manager.',
          'Approved / Completed: Task proof has been verified and approved; work is closed.'
        ],
        tips: ['Example: When a volunteer taps "Mark Completed", the status moves from "In Progress" to "Submitted".']
      },
      {
        stepNumber: 4,
        title: 'Field Coordination & Volunteer Management Terms',
        action: 'Understand volunteer management and telemetry concepts.',
        detail: 'Tools and systems used for ground team coordination.',
        subSteps: [
          'Volunteer Management System (VMS): The module for onboarding, assigning, tracking, and evaluating ground volunteers.',
          'Sector In-Charge: A field supervisor overseeing a cluster of 5 to 10 polling booths.',
          'Field Check-in: A geotagged digital confirmation logged by field personnel upon arriving at a task location.'
        ],
        tips: ['VMS allows Campaign Managers to broadcast announcements and reallocate volunteers based on midday turnout.']
      },
      {
        stepNumber: 5,
        title: 'Geospatial, Telemetry & Analytical Terms',
        action: 'Master GIS mapping, tracking, and electoral data structures.',
        detail: 'Technical intelligence terms used in campaign analytics.',
        subSteps: [
          'GIS (Geographic Information System): Spatial mapping technology used to visualize polling booth locations and voter density.',
          'GPS (Global Positioning System): Satellite location tracking used for volunteer dispatch and field verification.',
          'Telemetry: Real-time operational data feeds (battery level, GPS coordinates, task completion speed) sent from field devices.',
          'Turnout Forecast: Algorithmic prediction of voter turnout percentage based on historical data and live polling trends.',
          'Electoral Data Hub: The master 8-tier database hierarchy (India → State → District → PC → AC → Ward → Booth → Voter Roll).'
        ],
        tips: ['Example: The Electoral Data Hub organizes 1,500 voters under Booth #42 inside Assembly Constituency #108.']
      }
    ]
  },
  {
    id: 'candidate-sequence-guide',
    slug: 'candidate-sequence-guide',
    category: 'Candidate Command & Delegation',
    title: 'Candidate Dashboard — Complete Step-by-Step Operating Sequence',
    short_description: 'Master operating sequence for Candidates. Step-by-step navigation through all 9 Candidate dashboard areas: Live Command Center, Tasks & Assignments, Campaign Team, Campaign Activities, Reports & Review, Performance, Constituency, My Profile, and Alerts.',
    roles: ['candidate', 'super_admin', 'party'],
    order_index: 8,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'candidate-dashboard', label: 'Candidate Dashboard' },
      { id: 'candidate-tasks', label: 'Tasks & Assignments' },
      { id: 'candidate-managers', label: 'Campaign Team' },
      { id: 'constituency-intel', label: 'Constituency Intel' }
    ],
    tips: [
      'Always follow the 9-tab sequence after logging in to maintain complete operational control over your war room.',
      'Check Live Command Center first every morning at 8:00 AM to review overnight field updates.'
    ],
    important_notes: [
      'All Candidate actions affect your active campaign constituency in PostgreSQL.',
      'If a tab is unavailable, verify your Candidate KYC activation status in Candidate Approvals.'
    ],
    warnings: [
      'Never share your Candidate credentials or OTP tokens with unverified team members.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Candidate Dashboard Sequence Reference Table',
        action: 'Review the master operating order for Candidate post-login navigation.',
        detail: 'Follow this exact learning and operating sequence across all Candidate war room screens:',
        subSteps: [
          'Sequence 1: Live Command Center (`/candidate-command`) | Purpose: High-level war room telemetry & headline metrics | Action: Review pending alerts | Next: Tasks & Assignments.',
          'Sequence 2: Tasks & Assignments (`action-task-assignments`) | Purpose: Create, delegate & manage tasks | Action: Create new candidate directive | Next: Campaign Team.',
          'Sequence 3: Campaign Team (`campaign-managers`, `volunteers`) | Purpose: Appoint managers & set operational scope | Action: Confirm manager assignments | Next: Campaign Activities.',
          'Sequence 4: Campaign Activities | Purpose: Live ground activity & check-in feed | Action: Monitor active field runs | Next: Reports & Review.',
          'Sequence 5: Reports & Review | Purpose: Verify submitted field proofs & completion notes | Action: Approve or request rework | Next: Performance.',
          'Sequence 6: Performance Analytics | Purpose: Analyze voter reach, booth coverage & volunteer velocity | Action: Identify low-contact booths | Next: Constituency Intel.',
          'Sequence 7: Constituency Intel (`constituency-intel`) | Purpose: Boundary maps, booth demographics & swing booths | Action: Inspect swing booth clusters | Next: My Profile.',
          'Sequence 8: My Profile (`candidate-profile`) | Purpose: Statutory KYC, affidavit data & symbol settings | Action: Verify legal disclosures | Next: Alerts.',
          'Sequence 9: Alerts & Notifications | Purpose: Priority broadcast alerts & system warnings | Action: Clear verified alerts.'
        ],
        tips: ['Bookmark this sequence table for daily war room operations.']
      },
      {
        stepNumber: 2,
        title: 'Area 1 — Live Command Center',
        action: 'Open Live Command Center to review campaign health.',
        detail: 'Purpose: Real-time war room monitoring dashboard displaying active tasks, volunteer count, and urgent alerts. Entry Point: `/candidate-command` or Live Command Center tab.',
        subSteps: [
          'When to open: Immediately after login every morning and evening.',
          'What to check first: Total active tasks, overdue warnings, and active volunteer check-ins.',
          'Available actions: View headline metrics, click "+ New Candidate Task", or jump to pending reviews.',
          'Verification: Confirm headline metrics match PostgreSQL database counts.',
          'Where to go next: Proceed to Area 2 — Tasks & Assignments.'
        ]
      },
      {
        stepNumber: 3,
        title: 'Area 2 — Tasks & Assignments',
        action: 'Open Tasks & Assignments to create and delegate campaign directives.',
        detail: 'Purpose: Kanban and list board for defining, assigning, and tracking field directives. Entry Point: Tasks & Assignments tab.',
        subSteps: [
          'When to open: When issuing new instructions or reallocating delayed tasks.',
          'Available actions: Click "+ New Candidate Task", fill Title/Description/Priority/Deadline, assign Campaign Manager, and click "Save & Dispatch".',
          'Verification: Verify task card appears in "Assigned" column with blue badge.',
          'Where to go next: Proceed to Area 3 — Campaign Team.'
        ]
      },
      {
        stepNumber: 4,
        title: 'Area 3 — Campaign Team',
        action: 'Open Campaign Team to manage managers and volunteer leads.',
        detail: 'Purpose: Appoint Campaign Managers, set operational scope (Ward/Booth cluster), and manage team permissions. Entry Point: Campaign Team tab.',
        subSteps: [
          'When to open: When onboarding new managers or assigning ward scopes.',
          'Available actions: Click "+ Assign Manager", enter contact details, select Ward/Sector scope, and click "Confirm Appointment".',
          'Verification: Verify manager card displays "Active" green badge and assigned scope.',
          'Where to go next: Proceed to Area 4 — Campaign Activities.'
        ]
      },
      {
        stepNumber: 5,
        title: 'Area 4 — Campaign Activities',
        action: 'Open Campaign Activities to inspect live ground execution.',
        detail: 'Purpose: Real-time stream of field check-ins, voter interaction notes, and photo uploads. Entry Point: Campaign Activities tab.',
        subSteps: [
          'When to open: Throughout the day during active canvassing runs.',
          'Available actions: Filter feed by Ward, Category, or Urgency; click check-in card to view geotagged details.',
          'Verification: Confirm timestamps and GPS locations match assigned task parameters.',
          'Where to go next: Proceed to Area 5 — Reports & Review.'
        ]
      },
      {
        stepNumber: 6,
        title: 'Area 5 — Reports & Review',
        action: 'Open Reports & Review to inspect submitted field work.',
        detail: 'Purpose: Verification queue for reviewing submitted task proofs, voter slip tallies, and photo evidence. Entry Point: Reports & Review tab.',
        subSteps: [
          'When to open: When tasks move to "Submitted" or "Review Pending" status.',
          'Available actions: Click submitted task card, review photo proof & notes, click "Approve & Mark Completed" or "Request Rework".',
          'Verification: Task status transitions to "Completed" (green checkmark) in database.',
          'Where to go next: Proceed to Area 6 — Performance.'
        ]
      },
      {
        stepNumber: 7,
        title: 'Area 7 — Constituency Intel',
        action: 'Open Constituency Intel to inspect polling booth boundaries and demographics.',
        detail: 'Purpose: GIS mapping of Assembly/Parliamentary Constituency boundaries, booth locations, and victory margin analysis. Entry Point: Constituency Intel tab.',
        subSteps: [
          'When to open: When planning rally locations or targeting swing voter booths.',
          'Available actions: Filter by Ward/AC, click booth marker, inspect total voters and gender ratio.',
          'Verification: Confirm booth markers render color-coded contact status.',
          'Where to go next: Proceed to Area 8 — My Profile.'
        ]
      },
      {
        stepNumber: 8,
        title: 'Area 8 & 9 — My Profile & Alerts',
        action: 'Verify account disclosures and review notification center.',
        detail: 'Purpose: Statutory KYC data, ECI Form 26 affidavit records, party symbol, and alert notifications. Entry Point: My Profile and Alerts tabs.',
        subSteps: [
          'When to open: Weekly or when receiving priority system alerts.',
          'Available actions: Verify Form 26 filing details, update contact mobile, and clear read alerts.',
          'Where to go next: Return to Area 1 — Live Command Center for daily cycle.'
        ]
      }
    ]
  },
  {
    id: 'task-delegation-workflow-guide',
    slug: 'task-delegation-workflow-guide',
    category: 'Candidate Command & Delegation',
    title: 'Candidate Task Creation, Manager Delegation & Review Lifecycle',
    short_description: 'Complete 12-step end-to-end workflow guide for Candidates. Create directives, assign Campaign Managers, define operational scope, monitor progress, inspect evidence, and complete reviews.',
    roles: ['candidate', 'super_admin'],
    order_index: 12,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'candidate-tasks', label: 'Tasks & Assignments' },
      { id: 'candidate-managers', label: 'Campaign Team' },
      { id: 'reports', label: 'Reports & Review' }
    ],
    tips: [
      'Follow all 12 steps in sequence to ensure flawless delegation and review governance.',
      'Always enter clear, actionable descriptions and specific booth numbers in task fields.'
    ],
    important_notes: [
      'Tasks created by Candidates update PostgreSQL immediately and notify assignees via push notification.'
    ],
    warnings: [
      'Assigning a task does not automatically grant Campaign Manager appointment permissions; appoint managers in Campaign Team first.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Workflow: End-to-End Task Creation & Delegation (12 Steps)',
        action: 'Execute complete task lifecycle from creation to final review.',
        detail: 'Workflow Name: Candidate Task Delegation & Review Lifecycle | Authorized Role: Candidate (Task Owner).',
        subSteps: [
          'When to use it: Whenever a key campaign objective requires structured field execution by a Campaign Manager.',
          'Starting Dashboard: Candidate Command Center Dashboard.',
          'Exact Navigation Path: Candidate Dashboard → Live Command Center → Tasks & Assignments → Click "+ New Candidate Task".',
          'ILLUSTRATIVE EXAMPLE — NOT A LIVE DATABASE RECORD',
          '  - Task Title: Ward-Level Field Visit',
          '  - Description: Visit assigned area, conduct door-to-door canvassing, and submit field activity report.',
          '  - Priority: High',
          '  - Deadline: November 20, 2026, 5:00 PM',
          '  - Assignee: Illustrative Campaign Manager, Rajesh Kumar',
          '  - Operational Scope: Ward 14 / Booth #52',
          'Step 1 (Open Live Command Center): Log in and open Live Command Center. Inspect pending tasks and headline metrics.',
          'Step 2 (Open Tasks & Assignments): Click Tasks & Assignments tab. Locate the blue "+ New Candidate Task" button.',
          'Step 3 (Enter task details): Enter Title: "Ward-Level Field Visit", Description: "Visit assigned area and submit field activity report", Location: "Ward 14 / Booth #52", Category: "Field Canvassing".',
          'Step 4 (Set priority, deadline & scope): Select Priority: High, Deadline: "November 20, 2026, 5:00 PM", Operational Scope: "Ward 14".',
          'Step 5 (Assign Campaign Manager): Open Assignee dropdown, search and select "Rajesh Kumar (Campaign Manager)".',
          'Step 6 (Save and verify): Click "Save & Dispatch Task". Verify task card appears in "Assigned" column on Kanban board.',
          'Step 7 (Open Campaign Team): Click Campaign Team tab to verify Rajesh Kumar displays "Active" status and Ward 14 scope.',
          'Step 8 (Return to Live Command Center): Reopen Live Command Center to track task status badge ("Assigned - Pending Check-in").',
          'Step 9 (Open Campaign Activities): Click Campaign Activities tab to inspect incoming check-in logs and ground notes.',
          'Step 10 (Open Reports & Review): When status becomes "Submitted", click Reports & Review tab, open submission modal, inspect photo proof, and click "Approve & Mark Completed".',
          'Step 11 (Open Performance): Click Performance tab to verify voter reach metrics update in Ward 14.',
          'Step 12 (Check Alerts): Open Alerts tab to confirm task completion event is logged in campaign audit history.'
        ],
        tips: [
          'Where to go next: Return to Live Command Center to review next priority directives.'
        ]
      }
    ]
  },
  {
    id: 'manager-scope-delegation-guide',
    slug: 'manager-scope-delegation-guide',
    category: 'Campaign Manager Operations',
    title: 'Campaign Manager Scope Definition & Multi-Tier Delegation Guide',
    short_description: 'Comprehensive 12-step guide explaining how Candidates define Campaign Manager scope, delegate tasks, and distinguish team membership from operational authority.',
    roles: ['candidate', 'campaign_manager', 'super_admin'],
    order_index: 18,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'campaign-managers', label: 'Campaign Team' },
      { id: 'tasks', label: 'Task Management Board' },
      { id: 'campaign-manager-hub', label: 'Manager Hub OS' }
    ],
    tips: [
      'Understand the 4 distinct administrative actions: Adding team member, Defining scope, Assigning task, Granting permissions.'
    ],
    important_notes: [
      'A Campaign Manager cannot assign tasks or volunteers outside their designated operational scope.'
    ],
    warnings: [
      'Adding a person to the campaign team does NOT automatically assign them tasks or grant manager permissions.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Core Administrative Distinctions Explained',
        action: 'Master the four separate administrative levels in the platform.',
        detail: 'Do not confuse team membership with operational authority or task assignment:',
        subSteps: [
          '1. Adding a Person to Team: Creates user account record linked to campaign in PostgreSQL directory.',
          '2. Defining Operational Scope: Binds user account to specific Ward or Booth cluster, restricting data access.',
          '3. Assigning a Specific Task: Issues a discrete directive with title, deadline, and required deliverables.',
          '4. Granting Permissions: Configures access toggles (e.g. VMS Dispatch Allowed, Financial Ledger Blocked).'
        ]
      },
      {
        stepNumber: 2,
        title: 'Workflow: Manager Appointment, Scope & Task Intake (12 Steps)',
        action: 'Execute manager appointment and task delegation sequence.',
        detail: 'Workflow Name: Manager Scope Definition & Task Intake | Authorized Role: Candidate & Campaign Manager.',
        subSteps: [
          'ILLUSTRATIVE EXAMPLE — NOT A LIVE DATABASE RECORD',
          '  - Candidate: Candidate Command Principal',
          '  - Manager: Illustrative Campaign Manager, Rajesh Kumar',
          '  - Assigned Scope: Ward 14 / Booths #50-55',
          '  - Directive: Ward-Level Field Visit',
          'Step 1 (Open Campaign Team): Candidate opens Candidate Dashboard → Campaign Team tab.',
          'Step 2 (Invite/Appoint Manager): Click "+ Assign Manager". Enter Rajesh Kumar, mobile, and email.',
          'Step 3 (Define Operational Scope): Select "Ward 14 (Booths #50-55)" from geographical scope picker.',
          'Step 4 (Save & Verify Manager): Click "Confirm Appointment". Verify Rajesh Kumar card shows green "Active - Ward 14" badge.',
          'Step 5 (Open Tasks & Assignments): Candidate opens Tasks & Assignments tab and clicks "+ New Candidate Task".',
          'Step 6 (Assign Task to Manager): Enter "Ward-Level Field Visit", select "Rajesh Kumar" in Assignee dropdown, and click "Dispatch Task".',
          'Step 7 (Manager Login & Intake): Campaign Manager Rajesh Kumar logs in and enters Campaign Manager Hub OS.',
          'Step 8 (Confirm Scope & Instructions): Manager clicks Assigned Tasks, verifies task location matches Ward 14 scope, and reads instructions.',
          'Step 9 (Report Progress/Blockers): Manager updates status to "In Progress" and logs field check-in notes.',
          'Step 10 (Candidate Checks Update): Candidate opens Campaign Activities or Live Command Center to view manager update.',
          'Step 11 (Follow up on Delayed Work): If task breaches deadline, Candidate uses 1-click reassign or extends deadline.',
          'Step 12 (Verify Final Status): Both Candidate and Manager confirm task transitions to "Completed" after review.'
        ],
        tips: [
          'Where to go next: Proceed to Manager-Volunteer Delegation Guide for volunteer dispatch instructions.'
        ]
      }
    ]
  },
  {
    id: 'manager-volunteer-delegation-guide',
    slug: 'manager-volunteer-delegation-guide',
    category: 'Campaign Manager Operations',
    title: 'Connected Candidate → Manager → Volunteer Dispatch Sequence',
    short_description: 'Complete 14-step connected workflow guide tracing directives from Candidate creation to Manager VMS dispatch, Volunteer ground execution, submission, and final review.',
    roles: ['candidate', 'campaign_manager', 'volunteer', 'super_admin'],
    order_index: 22,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'campaign-manager-hub', label: 'Manager Hub OS' },
      { id: 'volunteers', label: 'Volunteer Directory (VMS)' },
      { id: 'volunteer-portal', label: 'Volunteer Portal' }
    ],
    tips: [
      'Ensures seamless 3-tier chain of command from Candidate to Manager to Ground Volunteer.'
    ],
    important_notes: [
      'Campaign Managers can only dispatch volunteers within their assigned ward scope.'
    ],
    warnings: [
      'If a volunteer is unavailable or offline, the Campaign Manager must reassign the mission in VMS before deadline.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Workflow: 3-Tier Connected Dispatch Sequence (14 Steps)',
        action: 'Execute connected Candidate → Manager → Volunteer mission sequence.',
        detail: 'Workflow Name: Connected Candidate-Manager-Volunteer Dispatch | Authorized Roles: Candidate, Manager, Volunteer.',
        subSteps: [
          'ILLUSTRATIVE EXAMPLE — NOT A LIVE DATABASE RECORD',
          '  - Candidate Directive: Ward-Level Field Visit',
          '  - Manager Dispatch: Deliver 80 voter slips in Ward 14, Lane 4',
          '  - Volunteer Assignee: Illustrative Volunteer, Anil Sharma',
          '  - Scope: Ward 14 / Booth #52',
          'Step 1 (Candidate creates directive): Candidate creates "Ward-Level Field Visit" task and assigns to Campaign Manager Rajesh Kumar.',
          'Step 2 (Manager signs in): Manager Rajesh Kumar logs in and enters Campaign Manager Hub OS.',
          'Step 3 (Manager verifies scope): Manager checks task location ("Ward 14 / Booth #52"), priority (High), and deadline.',
          'Step 4 (Manager opens VMS): Manager opens Volunteer Directory (VMS) tab in Ward 14.',
          'Step 5 (Manager selects volunteer): Manager selects active volunteer "Anil Sharma" from Ward 14 roster.',
          'Step 6 (Manager dispatches mission): Manager attaches 80 voter slip digital records, sets mission instructions, and clicks "Dispatch Volunteer Mission".',
          'Step 7 (Manager verifies dispatch): Manager confirms mission card displays "Assigned - Waiting Volunteer Intake".',
          'Step 8 (Volunteer signs in): Volunteer Anil Sharma logs in to Volunteer Portal and opens "My Assigned Tasks".',
          'Step 9 (Volunteer acknowledges task): Volunteer reads instructions ("Deliver 80 voter slips in Lane 4"), checks deadline, and taps "Accept & Start Mission".',
          'Step 10 (Volunteer performs fieldwork): Volunteer conducts door-to-door visits in Lane 4 and distributes slips.',
          'Step 11 (Volunteer submits report): Volunteer logs "75 slips delivered, 5 absent", attaches geotagged photo, and taps "Submit for Review".',
          'Step 12 (Manager reviews submission): Campaign Manager receives notification, opens VMS Review queue, inspects photo proof, and clicks "Approve Submission".',
          'Step 13 (Candidate monitors escalation/completion): Candidate monitors Live Command Center board as overall task status updates to "Completed".',
          'Step 14 (Final status verification): Candidate, Manager, and Volunteer verify "Completed" green badge in their respective dashboards.'
        ],
        tips: [
          'Where to go next: Candidate returns to Live Command Center; Manager returns to Manager Hub OS; Volunteer returns to Volunteer Portal.'
        ]
      }
    ]
  },
  {
    id: 'task-status-review-lifecycle-guide',
    slug: 'task-status-review-lifecycle-guide',
    category: 'Campaign Administration',
    title: 'Task Status Progression, Evidence Submission & Approval Workflow',
    short_description: 'Complete guide explaining valid task status transitions (Created/Backlog → Assigned → In Progress → Submitted → Under Review → Approved/Completed), submission requirements, and review protocols.',
    roles: ['candidate', 'campaign_manager', 'volunteer', 'admin', 'super_admin'],
    order_index: 28,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'reports', label: 'Reports & Review Queue' },
      { id: 'tasks', label: 'Task Management Board' }
    ],
    tips: [
      'Never skip status stages; follow the valid transition sequence in PostgreSQL.'
    ],
    important_notes: [
      'Submitting proof is an Assignee action; Reviewing and Approving is a Manager/Candidate action.'
    ],
    warnings: [
      'If a submission is rejected, state clear feedback notes before clicking "Request Rework".'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Supported Task Lifecycle Status Sequence',
        action: 'Master the 6 supported task lifecycle states.',
        detail: 'The platform enforces the following valid status progression in PostgreSQL:',
        subSteps: [
          '1. Created / Backlog: Task created by Candidate/Manager; no active field worker assigned yet.',
          '2. Assigned: Task assigned to a specific manager/volunteer; awaiting field check-in.',
          '3. In Progress: Assignee checked in at task location; active fieldwork underway.',
          '4. Submitted: Assignee completed fieldwork and submitted photo/text proof.',
          '5. Under Review: Manager or Candidate is inspecting submitted proof in Reports & Review.',
          '6. Approved / Completed: Submission approved; task closed and points credited to volunteer.'
        ]
      },
      {
        stepNumber: 2,
        title: 'Workflow: Field Report Submission & Review (10 Steps)',
        action: 'Execute submission, evidence verification, and review decision.',
        detail: 'Workflow Name: Task Evidence Submission & Review | Authorized Roles: Assignee (Submitter), Candidate/Manager (Reviewer).',
        subSteps: [
          'ILLUSTRATIVE EXAMPLE — NOT A LIVE DATABASE RECORD',
          '  - Task: Ward-Level Field Visit (Ward 14)',
          '  - Submitter: Campaign Manager Rajesh Kumar',
          '  - Reviewer: Candidate Command Principal',
          '  - Evidence: 12 Geotagged photos + 80 voter slip handover log',
          'Step 1 (Who creates task): Candidate creates task in Tasks & Assignments with status "Created/Backlog".',
          'Step 2 (Who assigns task): Candidate assigns task to Rajesh Kumar; status becomes "Assigned".',
          'Step 3 (Who starts task): Rajesh Kumar logs in, opens task, taps "Start Task", status becomes "In Progress".',
          'Step 4 (Who submits details): After fieldwork, Rajesh fills completion notes, attaches photo proof, and clicks "Submit Field Report"; status becomes "Submitted".',
          'Step 5 (Who reviews submission): Candidate opens Reports & Review tab; status becomes "Under Review".',
          'Step 6 (Evidence inspection): Candidate inspects photo proof, voter slip delivery counts, and geotagged timestamps.',
          'Step 7 (Correction protocol): If proof is incomplete, Candidate clicks "Request Rework", enters feedback notes, and task status reverts to "In Progress - Rework Requested".',
          'Step 8 (Approval recording): If proof is satisfactory, Candidate clicks "Approve & Mark Completed".',
          'Step 9 (Status verification): System updates PostgreSQL record to "Approved / Completed" with green checkmark badge.',
          'Step 10 (Audit trail confirmation): Both Candidate and Manager confirm completed status in their respective dashboards.'
        ],
        tips: [
          'Where to go next: Reviewer returns to Reports & Review queue; Submitter returns to Tasks Board.'
        ]
      }
    ]
  },
  {
    id: 'gps-checkin-tracking-guide',
    slug: 'gps-checkin-tracking-guide',
    category: 'Geospatial & Field Intelligence',
    title: 'GPS Check-in, Spatial Verification & Live Location Telemetry Guide',
    short_description: 'Detailed operational manual distinguishing point-in-time GPS Check-ins from Live Location Telemetry. Covers device permissions, location verification, manager views, and permission troubleshooting.',
    roles: ['volunteer', 'campaign_manager', 'candidate', 'survey_intel', 'super_admin'],
    order_index: 38,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'gps-tracking', label: 'Volunteer GPS' },
      { id: 'field-telemetry', label: 'Field Telemetry' }
    ],
    tips: [
      'Ensure device location permissions are set to "Allow While Using App" before starting fieldwork.'
    ],
    important_notes: [
      'GPS Check-in is a point-in-time timestamped location event logged when starting a task.',
      'Live Location Telemetry broadcasts spatial coordinates every 60s ONLY during active tasks.'
    ],
    warnings: [
      'Denying location permissions will prevent successful task check-in and submission.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Core Distinction: GPS Check-in vs. Live Location Telemetry',
        action: 'Understand the difference between check-in events and live tracking.',
        detail: 'Do not confuse point-in-time check-ins with continuous telemetry streaming:',
        subSteps: [
          'GPS Check-in: A single, point-in-time location fix recorded when a user taps "Start Task" or "Submit Report".',
          'Live Location Telemetry: Periodic GPS coordinate updates (every 60s) transmitted to the war room map while a task is in "In Progress" status.',
          'Privacy Control: Tracking automatically STOPS when a task is completed, paused, or submitted.'
        ]
      },
      {
        stepNumber: 2,
        title: 'Workflow: Executing GPS Check-in & Telemetry (10 Steps)',
        action: 'Execute GPS check-in and verify location telemetry.',
        detail: 'Workflow Name: GPS Check-in & Location Verification | Authorized Roles: Volunteer/Canvasser (Field), Manager/Candidate (Viewer).',
        subSteps: [
          'ILLUSTRATIVE EXAMPLE — NOT A LIVE DATABASE RECORD',
          '  - Field Canvasser: Illustrative Volunteer, Anil Sharma',
          '  - Location: Ward 14 / Booth #52 (Lat 18.5204, Long 73.8567)',
          '  - Device: Mobile Web Browser (Location Allowed)',
          'Step 1 (Open assigned task): Volunteer opens Volunteer Portal → My Assigned Tasks → Taps task card.',
          'Step 2 (Locate check-in action): Locate the blue "Start Task / GPS Check-in" button.',
          'Step 3 (Browser permission prompt): Tap "Start Task". Browser prompts: "Voterise wants to access your location".',
          'Step 4 (Allow location access): Tap "Allow / Grant Permission".',
          'Step 5 (Check-in indicator): App displays green check-in badge: "GPS Check-in Verified (Accuracy: 4m)".',
          'Step 6 (Verify check-in record): Task status updates to "In Progress"; latitude/longitude coordinates saved in PostgreSQL task log.',
          'Step 7 (Proceed with fieldwork): Volunteer completes door-to-door canvassing while telemetry streams active position.',
          'Step 8 (Manager location view): Campaign Manager opens Volunteer GPS tab (`gps-tracking`) to view Anil Sharma pin on Ward 14 map.',
          'Step 9 (Candidate activity view): Candidate opens Campaign Activities tab to view geotagged check-in event in telemetry feed.',
          'Step 10 (Troubleshooting location errors): If permission is denied, browser shows "Location Access Blocked". Open browser settings → Site Permissions → Location → Select "Allow" → Refresh app.'
        ],
        tips: [
          'Where to go next: Field worker proceeds with canvassing; Manager monitors Volunteer GPS map.'
        ]
      }
    ]
  },
  {
    id: 'candidate-field-operations-guide',
    slug: 'candidate-field-operations-guide',
    category: 'Field Operations & Voters',
    title: 'Candidate Field Operations & Voters Guide',
    short_description: 'Comprehensive 12-point operational guide for Candidates covering Preview Public Site, Action & Task Assignments, Voter Database & Tags, Electoral Roadmap & Timeline, and Volunteer Directory.',
    roles: ['candidate', 'super_admin', 'admin'],
    order_index: 14,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'public-landing', label: 'Preview Public Site' },
      { id: 'volunteer-tasks', label: 'Action & Task Assignments' },
      { id: 'voters', label: 'Voter Database & Tags' },
      { id: 'campaign-roadmap', label: 'Electoral Roadmap & Timeline' },
      { id: 'volunteers', label: 'Volunteer Directory' }
    ],
    tips: [
      'Preview candidate public landing pages on both mobile and desktop viewports before public release.',
      'Always include mandatory due dates when creating directives in Action & Task Assignments.',
      'Mask constituent phone numbers when exporting voter lists to comply with data protection regulations.'
    ],
    important_notes: [
      'All 5 Category A modules are fully operational and integrated with PostgreSQL database services.',
      'Candidate task creation requires selecting an appointed Campaign Manager and operational zone.'
    ],
    warnings: [
      'Exported voter rolls carry digital watermarks; unauthorized dissemination is logged permanently.',
      'Statutory 48-hour silence period locks outbound SMS/broadcast systems automatically.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Preview Public Site — Operation & Verification',
        action: 'Navigate to Candidate Dashboard → Field Operations & Voters → Preview Public Site (/public-landing).',
        detail: 'Comprehensive 12-point operational procedure for auditing, editing, and publishing the candidate public-facing campaign site.',
        subSteps: [
          '1. Menu Name & Navigation Path: Preview Public Site (`public-landing`) | Candidate Dashboard → Field Operations & Voters → Preview Public Site (`/public-landing`).',
          '2. Purpose: Audit and preview the public candidate website, manifesto pledges, civic priorities, donation links, and volunteer sign-up widgets before public launch.',
          '3. Functionality Overview: Dual viewport preview (Mobile 375px / Desktop 1440px) rendering `PublicLandingPage.jsx` and `CandidatePublicProfile.jsx`. Enables CMS editing of manifesto copy and media banners.',
          '4. Access & Permissions: Candidate (`candidate`), Campaign Admin (`admin`), SuperAdmin (`super_admin`). Public visitors access published `/public`.',
          '5. Step-by-Step Working Procedure: Step 1: Open Preview Public Site. Step 2: Toggle Mobile/Desktop toolbar buttons. Step 3: Test volunteer signup form with sandbox inputs. Step 4: Verify ECI Form 26 PDF link. Step 5: Click "Publish Changes" to sync to PostgreSQL `campaign_public_config`.',
          '6. Sample Practical Example (Illustrative Scenario): Candidate Z Basu updates slogan to "Clean & Smart Lucknow Central 2026", tests mobile signup with sandbox phone `+91 98765 43210`, and confirms SMS delivery.',
          '7. Expected Result: Website renders across viewports; volunteer signups persist to PostgreSQL `volunteers` table with status `pending_kyc`.',
          '8. Common Errors & Troubleshooting: Missing image thumbnail -> Upload high-res PNG/JPEG via profile Cloudinary manager; Form 26 link broken -> Verify HTTPS URL.',
          '9. Privacy, Security, & Data Integrity: Displays no unmasked volunteer data. Public submission endpoints use rate-limiting middleware against spam.',
          '10. Related Menus & Workflows: Electoral Roadmap (`campaign-roadmap`), Volunteer Directory (`volunteers`), Candidate Profile (`candidate-profile`).',
          '11. Feature Verification Status: Verified and Operational.',
          '12. Source References for Maintenance: `src/components/public/PublicLandingPage.jsx`, `src/components/candidate/CandidatePublicProfile.jsx`, `GET /api/public/campaign/:campaignId`, `POST /api/public/volunteer-signup`, tables: `campaigns`, `volunteers`, `campaign_public_config`.'
        ]
      },
      {
        stepNumber: 2,
        title: 'Action & Task Assignments — Operation & Verification',
        action: 'Navigate to Candidate Dashboard → Field Operations & Voters → Action & Task Assignments.',
        detail: 'Comprehensive 12-point operational procedure for creating, delegating, tracking, and reviewing campaign directives.',
        subSteps: [
          '1. Menu Name & Navigation Path: Action & Task Assignments (`volunteer-tasks`) | Candidate Dashboard → Field Operations & Voters → Action & Task Assignments.',
          '2. Purpose: Central directive board for creating, delegating, and tracking field directives across campaign wards and polling booths.',
          '3. Functionality Overview: Kanban and list views (`CandidateTasksTab.jsx`, `CreateCandidateTaskModal.jsx`) supporting multi-attribute filtering (Priority, Ward, Assignee, Status), manager scope binding, and evidence inspection.',
          '4. Access & Permissions: Candidate (`candidate`) (Task Owner), Campaign Manager (`campaign_manager`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).',
          '5. Step-by-Step Working Procedure: Step 1: Open Action & Task Assignments. Step 2: Click "+ New Candidate Task". Step 3: Enter Title, Description, Priority, Category, Due Date/Time. Step 4: Select State, District, PC, AC, Ward. Step 5: Select Campaign Manager and click "Save & Dispatch Task". Step 6: Track progress on Kanban board.',
          '6. Sample Practical Example (Illustrative Scenario): Candidate Z Basu creates task "Distribute 500 Voter Slips in Ward 14 / Booth #52", assigns Manager Rajesh Kumar with deadline "Nov 20, 2026, 5:00 PM". Manager dispatches Volunteer Anil Sharma.',
          '7. Expected Result: Task saved in PostgreSQL `tasks` table with status `assigned`; assignee receives instant notification.',
          '8. Common Errors & Troubleshooting: HTTP 400 Missing dueDate -> Select deadline date/time before saving; HTTP 403 Forbidden -> Ensure manager is active in `campaign_managers`.',
          '9. Privacy, Security, & Data Integrity: Multi-tenant campaign isolation enforced on `/api/candidate/tasks`. Directives cannot be edited by rival campaigns.',
          '10. Related Menus & Workflows: Campaign Team (`campaign-managers`), Reports & Review (`review`), Volunteer Directory (`volunteers`), Live Command Center (`/candidate-command`).',
          '11. Feature Verification Status: Verified and Operational.',
          '12. Source References for Maintenance: `src/components/candidate/CandidateTasksTab.jsx`, `src/components/candidate/CreateCandidateTaskModal.jsx`, `GET /api/candidate/tasks`, `POST /api/candidate/tasks`, `PUT /api/candidate/tasks/:id/status`, tables: `tasks`, `task_assignments`, `campaign_managers`.'
        ]
      },
      {
        stepNumber: 3,
        title: 'Voter Database & Tags — Operation & Verification',
        action: 'Navigate to Candidate Dashboard → Field Operations & Voters → Voter Database & Tags (/voters).',
        detail: 'Comprehensive 12-point operational procedure for searching electors, tagging political sentiment, and exporting certified voter lists.',
        subSteps: [
          '1. Menu Name & Navigation Path: Voter Database & Tags (`voters`) | Candidate Dashboard → Field Operations & Voters → Voter Database & Tags (`/voters`).',
          '2. Purpose: Search, filter, and classify electors across Assembly Constituency polling booths; assign sentiment tags; manage family clusters; export certified canvassing sheets.',
          '3. Functionality Overview: High-speed elector search drawer (`VotersManagementModule.jsx`, `VoterDossierDrawer.jsx`) querying master voter rolls. Filters by EPIC number, voter name, age, gender, booth number, house number, sentiment tag.',
          '4. Access & Permissions: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).',
          '5. Step-by-Step Working Procedure: Step 1: Open Voter Database & Tags. Step 2: Search EPIC Number or Name. Step 3: Filter by Polling Booth Number. Step 4: Click voter row to open `VoterDossierDrawer.jsx`. Step 5: Update Sentiment Tag and save. Step 6: Click "Export Canvassing Sheet (PDF/CSV)".',
          '6. Sample Practical Example (Illustrative Scenario): Candidate Z Basu inspects Booth #52 voter roll (1,200 electors), filters by "Undecided / Swing" (180 voters in Lane 3), reviews Ramesh Verma dossier, and assigns follow-up task to Manager Rajesh Kumar.',
          '7. Expected Result: Voter sentiment updates in PostgreSQL `voters` table; exported PDF contains digital watermarking.',
          '8. Common Errors & Troubleshooting: Search returns empty -> Use 3-character wildcard string; Export blocked -> Verify candidate authorization; exports logged in `audit_logs`.',
          '9. Privacy, Security, & Data Integrity: Phone numbers masked for non-admin viewers. Exports carry digital watermarks to prevent data leakages.',
          '10. Related Menus & Workflows: Booth Map & GIS (`constituency-intel`), Turnout Forecast & Canvassing (`booth-canvassing`), Action & Task Assignments (`volunteer-tasks`).',
          '11. Feature Verification Status: Verified and Operational.',
          '12. Source References for Maintenance: `src/components/voters/VotersManagementModule.jsx`, `src/components/voters/VoterDossierDrawer.jsx`, `GET /api/voters`, `PUT /api/voters/:id/sentiment`, `GET /api/voters/export`, tables: `voters`, `voter_sentiment_logs`, `audit_logs`.'
        ]
      },
      {
        stepNumber: 4,
        title: 'Electoral Roadmap & Timeline — Operation & Verification',
        action: 'Navigate to Candidate Dashboard → Field Operations & Voters → Electoral Roadmap & Timeline (/campaign-roadmap).',
        detail: 'Comprehensive 12-point operational procedure for tracking statutory ECI election phases, countdowns, and rally milestones.',
        subSteps: [
          '1. Menu Name & Navigation Path: Electoral Roadmap & Timeline (`campaign-roadmap`) | Candidate Dashboard → Field Operations & Voters → Electoral Roadmap & Timeline (`/campaign-roadmap`).',
          '2. Purpose: Track statutory ECI election schedule phases, gazette notifications, nomination filing, scrutiny clearance, 48-hour silence period, polling countdown, and rally milestones.',
          '3. Functionality Overview: Interactive statutory timeline engine (`CampaignRoadmapModule.jsx`, `UserElectionCountdown.jsx`). Visualizes 7 canonical statutory phases with real-time countdown clocks and automated broadcast lock warnings.',
          '4. Access & Permissions: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).',
          '5. Step-by-Step Working Procedure: Step 1: Open Electoral Roadmap & Timeline. Step 2: Review live countdown timer. Step 3: Inspect 7 statutory phases. Step 4: Click "+ Add Campaign Milestone" for rallies. Step 5: Verify 48-Hour Silence Period rule is enabled.',
          '6. Sample Practical Example (Illustrative Scenario): Candidate Z Basu checks roadmap 12 days before Polling Day, confirms Phase 5 (Active Campaigning), and schedules "Mega Town Hall Rally" for Nov 21 with police NOC attached.',
          '7. Expected Result: Milestone saved in PostgreSQL `campaign_milestones` table; countdown timer synchronizes across all dashboards.',
          '8. Common Errors & Troubleshooting: Negative countdown offset -> Sync system clock or check timezone (Asia/Kolkata); Cannot add milestone past Polling Day -> Select post-polling category.',
          '9. Privacy, Security, & Data Integrity: Statutory dates read-only from ECI master schedules. Candidate milestones isolated to active campaign ID.',
          '10. Related Menus & Workflows: Public Site Preview (`public-landing`), Candidate Profile (`candidate-profile`), Live Command Center (`/candidate-command`).',
          '11. Feature Verification Status: Verified and Operational.',
          '12. Source References for Maintenance: `src/components/roadmap/CampaignRoadmapModule.jsx`, `src/components/common/UserElectionCountdown.jsx`, `GET /api/campaign/roadmap`, `POST /api/campaign/milestones`, tables: `campaign_roadmap`, `campaign_milestones`.'
        ]
      },
      {
        stepNumber: 5,
        title: 'Module 4.7 — Volunteer Management System (VMS) Complete User Manual',
        action: 'Navigate to Candidate Dashboard → Field Operations & Voters → Volunteer Directory (/volunteers).',
        detail: 'Authoritative operational manual for Module 4.7 (Volunteer Management System - VMS). Covers topics 4.7.1 through 4.7.7 with complete step-by-step procedures, permissions, export/import mechanics, and task management.',
        subSteps: [
          'TOPIC 4.7.1 — Onboarding & Directory (VMS-O-001): 1. Purpose: Recruit, register, verify KYC, and manage active ground volunteer rosters. 2. When to Use: Daily morning campaign setup and volunteer recruitment drives. 3. Access Required: Candidate, Campaign Manager, SuperAdmin. 4. Navigation Path: Candidate Dashboard → Field Operations & Voters → Volunteer Directory (`/volunteers`). 5. Prerequisites: Authorized candidate campaign session. 6. Step-by-Step Instructions: Step 1: Open Volunteer Directory. Step 2: Click "+ Add Volunteer" or "Generate Invite Link". Step 3: Enter volunteer credentials (Name, Email, Phone, Ward, Assigned Booth). Step 4: System generates secure cryptographic single-use invitation token via `POST /api/campaign/team/:candidateId/invite`. Step 5: Copy invite link and share with volunteer or submit direct registration form. 7. Expected Results: Volunteer record persisted in PostgreSQL `volunteers` table with status `Approved` and active duty badge. 8. Status Indicators: Green [Approved], Amber [Pending KYC], Red [Suspended]. 9. Troubleshooting: Duplicate phone/email detection -> Use unique contact numbers. 10. Permissions & Restrictions: Strict constituency scoping; volunteers cannot view other campaigns.',
          'TOPIC 4.7.2 — Campaign Action & Volunteer Task Management (VMS-O-002): 1. Purpose: Create, dispatch, and track tactical field directives and volunteer tasks. 2. When to Use: Dispatching door-to-door canvassing missions, voter slip distribution, or banner placement. 3. Access Required: Candidate, Campaign Manager. 4. Navigation Path: Volunteer Directory → Tasks / Missions Tab, or Action & Task Assignments (`volunteer-tasks`). 5. Prerequisites: Active volunteers onboarded in roster. 6. Step-by-Step Instructions: Step 1: Click "+ Assign Campaign Action" or "+ New Task". Step 2: Complete assignment form (Task Title, Category, Priority P1-P4, Deadline, Target Ward/Booth). Step 3: Select eligible volunteers from roster. Step 4: Verify candidate and geographic scope (must match authorized constituency). Step 5: Click "Confirm & Dispatch Mission". 7. Expected Results: Mission pushed to volunteer mobile portal; status logged as `Assigned`. 8. Status Indicators: [Assigned] (amber), [In Progress] (emerald), [Submitted] (blue), [Completed] (green). 9. Troubleshooting: Unresponsive volunteer -> Reassign mission to alternate booth captain. 10. Permissions & Restrictions: Volunteers can only accept tasks assigned to their account; only Managers/Candidates can approve completed work.',
          'TOPIC 4.7.3 — Booth Mapping & Spatial Assignment (VMS-O-003): 1. Purpose: Link volunteers to specific polling booths and ward clusters. 2. When to Use: Organizing booth committees and assigning Booth Captains. 3. Access Required: Candidate, Campaign Manager. 4. Navigation Path: Volunteer Directory → Booth Mapping tab (`volunteer-booth`). 5. Prerequisites: Constituency GIS wards and polling stations loaded. 6. Step-by-Step Instructions: Step 1: Open Booth Mapping or Volunteer edit modal. Step 2: Select Ward from dropdown. Step 3: Select Polling Booth (e.g., Booth #104 - Godowlia Girls School). Step 4: Assign Booth Captain role. Step 5: Save assignment. 7. Expected Results: Booth assignment synchronized in PostgreSQL `volunteers` table; booth coverage meter updates. 8. Status Indicators: [Staffed] (green check), [Unstaffed] (red alert). 9. Troubleshooting: Booth not listed -> Check constituency GIS configuration. 10. Permissions & Restrictions: Booth assignments are restricted to the manager ward cluster.',
          'TOPIC 4.7.4 — Attendance & Rally Reports (VMS-O-004): 1. Purpose: Track daily volunteer attendance, shift check-ins, and rally mobilization counts. 2. When to Use: Morning roll call and evening debriefs. 3. Access Required: Candidate, Campaign Manager. 4. Navigation Path: Volunteer Directory → Attendance & Reports tabs. 5. Prerequisites: Active duty volunteers. 6. Step-by-Step Instructions: Step 1: Open Attendance tab. Step 2: Review check-in timestamps and GPS coordinates. Step 3: Record rally turnout figures and march logs. Step 4: Save attendance log. 7. Expected Results: Attendance records persisted in `attendance_logs` table; attendance rate percentage calculated. 8. Status Indicators: [Present] (green), [Absent] (red), [Late] (amber). 10. Permissions & Restrictions: Attendance logs contribute to volunteer performance scores and leadership leaderboards.',
          'TOPIC 4.7.5 — Live GPS & Field Coverage (VMS-O-005): 1. Purpose: Real-time map monitoring of active field volunteers transmitting location telemetry. 2. When to Use: Polling Day monitoring and active canvassing shifts. 3. Access Required: Candidate, Campaign Manager. 4. Navigation Path: Volunteer Directory → GPS Tracking tab (`gps-tracking`). 5. Prerequisites: Smartphone location permission granted by volunteer. 6. Step-by-Step Instructions: Step 1: Volunteer taps "Start Task / GPS Check-in". Step 2: Browser captures coordinates (Lat/Long). Step 3: Live map updates volunteer marker every 60 seconds. Step 4: When task is submitted, location broadcasting stops automatically. 7. Expected Results: Real-time GPS telemetry streamed on candidate map. 10. Permissions & Restrictions: PRIVACY GUARANTEE: Tracking is strictly task-bounded and stops immediately upon task submission.',
          'TOPIC 4.7.6 — Roles & Permissions Hierarchy (VMS-O-006): 1. Purpose: Enforce strict role-based access control and candidate hierarchy. 2. When to Use: Auditing team privileges and deleting inactive accounts. 3. Access Required: Candidate (restricted hierarchy), SuperAdmin (full platform). 4. Navigation Path: Volunteer Directory → Roles & Permissions Charter. 5. Prerequisites: Authorized authentication context. 6. Step-by-Step Instructions: Step 1: Review role hierarchy: SuperAdmin > Campaign Admin > Candidate > Campaign Manager > Booth Captain > Ground Volunteer. Step 2: Candidates can delete Campaign Managers, Coordinators, Booth Captains, and Volunteers, but CANNOT delete SuperAdmin, Admin, or other Candidate accounts. 7. Expected Results: Unauthorized delete attempts are blocked by frontend checks and backend middleware. 10. Permissions & Restrictions: Strict protection of platform administrative accounts.',
          'TOPIC 4.7.7 — Volunteer Roster Table, Export Excel & Import CSV (VMS-O-007): 1. Purpose: Advanced roster table filtering, search, XLSX/CSV export, and secure CSV/XLSX bulk import. 2. When to Use: Monthly audits, bulk data migration, and roster backups. 3. Access Required: Candidate, SuperAdmin, or users with `volunteer_import_export` permission. 4. Navigation Path: Volunteer Directory → Roster Table → Export / Import buttons. 5. Prerequisites: Active volunteer roster data. 6. Step-by-Step Instructions for Export Excel: Step 1: Filter roster using search bar or region dropdown. Step 2: Click "Export Roster (XLSX / CSV)". Step 3: System formats filtered records (ID, Name, Role, Constituency, Email, Phone, Region, Booth, Task Status, Hours) via `xlsx` library and downloads file `Volunteer_Roster_[Constituency]_[Date].xlsx`. Step 4: Audit event logged in PostgreSQL `audit_logs`. 7. Step-by-Step Instructions for Import CSV: Step 1: Click "Download Sample Template" to obtain official XLSX/CSV template. Step 2: Fill template columns (Full Name, Email, Initial Password, Phone, Role, Constituency, Ward / Region, Assigned Booth, Skills). Step 3: Click "Import Roster" and select file. Step 4: Ingestion engine validates data against candidate constituency scope, duplicate phone/email rules, and role hierarchy. Step 5: Review validation summary (Valid, Duplicate, Invalid rows). Step 6: Click "Execute Bulk Import" to ingest authorized rows via `POST /api/volunteers/bulk`. 8. Expected Results: Roster exported or bulk imported successfully with zero data leakage. 9. Troubleshooting: Import rejection on cross-constituency record -> Ensure constituency column matches authorized constituency exactly. 10. Permissions & Restrictions: Export/Import requires `canImportExport` privilege; restricted by SuperAdmin policy if disabled.'
        ]
      }
    ]
  },
  {
    id: 'candidate-campaign-team-management',
    slug: 'candidate-campaign-team-management-guide',
    category: 'Candidate Campaign Operations',
    title: 'Candidate Dashboard — My Campaign Team Command Center, Roster & Hierarchy',
    short_description: 'Authoritative operational user manual for Candidate Dashboard → Campaign Team → My Campaign Team Command Center. Covers complete workforce governance, direct member addition, official invitations, 24-designation master across 4 Tiers, 10-level geographic scope master, 3 core concepts distinction, CSV/XLSX import/export, reporting hierarchy, and assignment audit logging.',
    roles: ['candidate', 'super_admin', 'admin', 'campaign_manager'],
    order_index: 14,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'campaign-managers', label: 'My Campaign Team' },
      { id: 'volunteers', label: 'Volunteer Directory' },
      { id: 'volunteer-tasks', label: 'Task Assignments Board' },
      { id: 'constituency-intel', label: 'Booth Map & GIS' }
    ],
    tips: [
      'Understand the 4 distinct administrative attributes: Personnel Identity, System Access Role, Operational Designation, and Authorized Geographic Scope.',
      'Always verify email and phone uniqueness before adding or inviting new cadres to prevent duplicate campaign accounts.',
      'Use the XLSX / CSV Bulk Import template for onboarding multi-booth canvassing teams efficiently across municipal wards.'
    ],
    important_notes: [
      'SOLE CANDIDATE AUTHORITY: All campaign manager and volunteer assignments for candidate Z Basu (Lucknow Central AC-101 / PC-35) are governed exclusively by authorized command.',
      'POSTGRESQL SINGLE SOURCE OF TRUTH: All roster updates, reporting manager links, and territory allocations persist directly in PostgreSQL tables (scoped_team_members, campaign_managers, volunteers, security_audit_logs).'
    ],
    warnings: [
      'CROSS-CONSTITUENCY GEOGRAPHY VIOLATION: Assigning wards or booths outside candidate Z Basu\'s authorized Lucknow Central (AC-101) territory (e.g. Varanasi wards) will be rejected by backend validation with HTTP 400 Bad Request.',
      'DESIGNATION IS NOT PERMISSION: Granting a senior designation title (e.g. Senior Campaign Strategist) does NOT automatically grant administrative financial or profile editing privileges unless explicitly assigned by SuperAdmin.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Topic 1 — Campaign Team Command Center Overview',
        action: 'Navigate to Candidate Dashboard → Campaign Team → My Campaign Team Command Center.',
        detail: 'Comprehensive overview of the candidate\'s primary command interface for building, managing, supervising, and auditing the campaign workforce.',
        subSteps: [
          '1. Menu Name & Navigation Path: Campaign Team Command Center (`campaign-managers`) | Candidate Dashboard → Campaign Team → My Campaign Team Command Center.',
          '2. Purpose: Command interface for Candidate Z Basu (Lucknow Central AC-101) to exercise sole assignment authority over campaign managers, coordinators, booth captains, and field volunteers.',
          '3. Dashboard Indicators: Displays live dynamic counters: (a) PostgreSQL Cadre Registry Active, (b) Campaign Managers, (c) Field Volunteers, (d) Pending Invites & Approvals, (e) Audit Logged Assignment Actions.',
          '4. Team Role Distribution Widget: Provides visual breakdown charts: By Role, By Status, Role Proportions, Active Volunteers, Administrative Staff, Candidates & Leaders, and Active Capacity.',
          '5. Dashboard Controls: Features real-time search bar (by Name, Phone, Email, Designation, Scope), All Field Scopes dropdown filter, All Statuses dropdown filter, and rows-per-page selector (10 / 25 / 50 / 100 rows per page).'
        ]
      },
      {
        stepNumber: 2,
        title: 'Topic 2 — Campaign Team Organizational Structure',
        action: 'Inspect the 13-Level Campaign Organizational Hierarchy.',
        detail: 'Defines the full political and grassroots organizational chain of command.',
        subSteps: [
          '1. Hierarchy Pyramid: Candidate / Campaign Owner (Apex) → Campaign Manager → Central Campaign Incharge → Ground Operations Manager → Constituency Coordinator → Zone Coordinator → Ward Coordinator → Mandal Coordinator → Sector Coordinator → Booth Captain / Pramukh → Specialized Wing Coordinators → Field Volunteers → Panna Pramukh / Karyakarta.',
          '2. Command Delegation: Candidates possess sole authority to appoint Campaign Managers and Coordinators; Campaign Managers supervise assigned Ward and Booth Coordinators; Booth Captains direct Panna Pramukhs and Ground Canvassers.',
          '3. Constituency Scope Boundaries: Reporting relationships and delegable authority are bounded by Candidate Z Basu\'s authorized Lucknow Central (AC-101 / PC-35) electoral perimeter.'
        ]
      },
      {
        stepNumber: 3,
        title: 'Topic 3 — Campaign Team Roster Management',
        action: 'Operate the Centralized Campaign Roster Table.',
        detail: 'Detailed operational procedures for filtering, searching, viewing, and managing personnel records.',
        subSteps: [
          '1. Roster Table Columns: Manager Name & Avatar, Email & Phone, Status (Active, Inactive, On-Leave, Suspended, Invited), Designation & Role, Scope Level & Territory, Subordinates (Cadres count), Assigned Date, Actions.',
          '2. Search & Filter: Filter by keyword string, All Field Scopes dropdown (PC, AC, Zone, Ward, Booth), or Status dropdown (Active, Invited, Suspended).',
          '3. Row Operations: Click "Eye" icon to view personnel details, "Edit" icon to modify operational scope, "Reassign" icon to update reporting superior, or "Status" dropdown to suspend/activate.'
        ]
      },
      {
        stepNumber: 4,
        title: 'Topic 4 — Add Team Member Directly',
        action: 'Click "+ Add Team Member Directly" to onboard personnel instantly.',
        detail: 'Step-by-step procedure for instant active personnel onboarding.',
        subSteps: [
          '1. Open Modal: Click "+ Add Team Member Directly" in the Command Center header.',
          '2. Complete Personal Info: Enter Full Name, Email Address, Mobile Phone Number, and Temporary Password (auto-generated Camp@XXXX).',
          '3. Uniqueness Check: System performs real-time backend check (`POST /api/volunteers/check-uniqueness`) to prevent duplicate email or phone registrations across campaigns.',
          '4. Select Designation & Role: Choose from the 24 Designation Master entries. System automatically maps default access role (`campaign_manager`, `coordinator`, `booth_incharge`, `volunteer`).',
          '5. Assign Geographic Scope: Select hierarchy path (PC: Lucknow PC-35 → AC: Lucknow Central AC-101 → Ward: Ward 1 to 9 → Booth: Booth #1 to #342 → Panna Number).',
          '6. Select Reporting Manager: Select direct superior from active leadership dropdown (Defaults to Candidate Z Basu or assigned Campaign Manager).',
          '7. Save & Persist: Click "+ Add & Activate Member Directly" to insert record into PostgreSQL `scoped_team_members` table with status `Active`.'
        ]
      },
      {
        stepNumber: 5,
        title: 'Topic 5 — Import / Export (CSV/XLSX)',
        action: 'Operate Bulk Data Ingestion and Roster Export.',
        detail: 'Complete mechanics for XLSX/CSV export and batch roster import.',
        subSteps: [
          '1. Roster Export: Click "Export Roster (XLSX / CSV)". System generates timestamped Excel spreadsheet containing filtered roster records with digital security watermarking.',
          '2. Template Download: Click "Import / Export (CSV/XLSX) → Download Official Sample Template" to obtain pre-formatted template with canonical column headers.',
          '3. Required Import Headers: Full Name, Email, Temp Password, Mobile Phone, Role, Constituency, Ward / Region, Assigned Booth, Designation, Reporting Manager ID/Email.',
          '4. Batch Validation: Upload populated file. Ingestion engine validates candidate constituency scope (Lucknow Central AC-101), checks duplicate emails/phones, and displays validation summary (Accepted vs Rejected rows).',
          '5. Execution: Click "Execute Bulk Import" to commit valid rows transactionally into PostgreSQL `scoped_team_members` table.'
        ]
      },
      {
        stepNumber: 6,
        title: 'Topic 6 — Campaign Manager Management',
        action: 'Appoint and Supervise Campaign Managers (+ Manager Workflow).',
        detail: 'Procedure for appointing executive leads and assigning scoped managerial authority.',
        subSteps: [
          '1. Click "+ Manager": Select "+ Manager" button to open executive appointment drawer.',
          '2. Select Designation: Choose Tier 1 Executive title (Campaign Manager, Central Campaign Incharge, Ground Operations Manager, Senior Campaign Strategist).',
          '3. Assign Territory: Assign PC, AC, or Zonal operational scope details and booth/ward counts.',
          '4. Scope Modification: To update existing manager scope, click "Edit Scope" on manager row to open `EditMemberScopeModal.jsx`.'
        ]
      },
      {
        stepNumber: 7,
        title: 'Topic 7 — Official Invitations',
        action: 'Dispatch Official Campaign Joining Invitations.',
        detail: 'Procedure for invitation token generation, link sharing, and verification.',
        subSteps: [
          '1. Select Invite Mode: In Add Team Member modal, select "Send Official Invitation".',
          '2. Generate Token: Enter recipient email and scope. System generates single-use cryptographic token (`POST /api/campaign/team/:candidateId/invite`).',
          '3. Copy Link: Copy invitation URL (`/join-campaign?token=...&candidate=...`) and dispatch via email/SMS.',
          '4. Acceptance & Activation: Recipient opens link, completes password setup and KYC verification. Record updates to `Active` upon completion.'
        ]
      },
      {
        stepNumber: 8,
        title: 'Topic 8 — Import History & Reports',
        action: 'Review Import Batches and Audit Ingestion Failure Logs.',
        detail: 'Procedure for reviewing bulk import history and resolving failed records.',
        subSteps: [
          '1. Open Import History: Click "Import History & Reports" button.',
          '2. Inspect Batches: Review historical import batches (Batch ID, Upload Date, File Name, Accepted Rows, Rejected Rows).',
          '3. Resolve Failures: Click "View Rejection Log" to identify row-level errors (e.g. cross-constituency ward, invalid phone format) and re-upload corrected rows.'
        ]
      },
      {
        stepNumber: 9,
        title: 'Topic 9 — Reporting Hierarchy',
        action: 'Inspect and Manage the Chain of Command.',
        detail: 'Procedure for managing direct reporting relationships and subordinate counts.',
        subSteps: [
          '1. Open Hierarchy View: Click "Reporting Hierarchy" sub-tab to view visual organization tree.',
          '2. Direct Subordinates Count: Direct reports count (`Cadres`) calculates active subordinates whose `reporting_manager_id` matches manager ID.',
          '3. Reassign Manager: Click "Reassign Manager" on any member card to re-link reporting superior without recreating records.'
        ]
      },
      {
        stepNumber: 10,
        title: 'Topic 10 — Pending Approvals & Invites',
        action: 'Review and Approve Pending Onboarding Requests.',
        detail: 'Procedure for approving or rejecting pending team member requests.',
        subSteps: [
          '1. Open Pending Tab: Navigate to "Pending Invites & Approvals" tab.',
          '2. Review Requests: Inspect applicant details, self-selected ward/booth, and background skills.',
          '3. Approve / Reject: Click "Approve & Assign Scope" (`PUT /api/campaign/team/:candidateId/members/:memberId/approve`) to activate record, or "Reject" to decline application.'
        ]
      },
      {
        stepNumber: 11,
        title: 'Topic 11 — Assignment Audit Trail',
        action: 'Audit Immutable Assignment Mutation Logs.',
        detail: 'Procedure for tracking assignment changes and maintaining campaign accountability.',
        subSteps: [
          '1. Open Audit Trail: Navigate to "Assignment Audit Trail" tab.',
          '2. Review Event Logs: Inspect immutable audit entries: Actor Name/Role, Action Type (e.g. `UPDATE_MEMBER_SCOPE`, `REASSIGN_MANAGER`), Target Member, Timestamp, Previous Scope vs New Scope.',
          '3. Verification: Audit logs persist permanently in PostgreSQL `security_audit_logs` table.'
        ]
      },
      {
        stepNumber: 12,
        title: 'PART 4 — Comprehensive Designation Master (24 Designations across 4 Tiers)',
        action: 'Review the 24 Canonical Campaign Designations.',
        detail: 'Complete catalogue of campaign positions grouped by Tier Level and Category.',
        subSteps: [
          'TIER 1 — EXECUTIVE COMMAND (4 Designations): 1. Campaign Manager (Role: campaign_manager | Scope: PC, AC, District | Overall operations co-lead). 2. Central Campaign Incharge (Role: campaign_manager | Scope: PC, AC | War room & HQ lead). 3. Ground Operations Manager (Role: campaign_manager | Scope: PC, AC, Zone | Ground forces & fleet lead). 4. Senior Campaign Strategist (Role: campaign_manager | Scope: PC, AC | Strategy & polling advisory).',
          'TIER 2 — COORDINATION & GOVERNANCE (6 Designations): 5. Constituency Coordinator (Role: coordinator | Scope: PC, AC | AC segment coordinator). 6. Zone Coordinator (Role: coordinator | Scope: Zone, Mandal | Zonal cluster supervisor). 7. Area Coordinator (Role: coordinator | Scope: Area, Ward | Neighborhood lead). 8. Ward Coordinator (Role: coordinator | Scope: Ward | Ward operations lead). 9. Mandal Coordinator / Mandal Karyakarta (Role: coordinator | Scope: Mandal, Sector | Mandal organizational lead). 10. Sector Coordinator / Sector Karyakarta (Role: coordinator | Scope: Sector, Ward | Sector cluster coordinator).',
          'TIER 3 — BOOTH & FIELD COMMAND / SPECIALIZED WINGS (7 Designations): 11. Booth Pramukh / Captain (Role: booth_incharge | Scope: Booth | Booth station lead). 12. Youth Mobilization Lead / Youth Volunteer (Role: coordinator | Scope: PC, AC, Zone, Ward | Youth wing lead). 13. Women Outreach Coordinator / Women Volunteer (Role: coordinator | Scope: PC, AC, Ward | Women wing lead). 14. Social Media & Digital Outreach Lead / Volunteer (Role: coordinator | Scope: PC, AC | Digital media lead). 15. Data & Analytics Volunteer / Poll Analyst (Role: coordinator | Scope: PC, AC | Polling analytics lead). 16. Voter Turnout / Slip Distribution Incharge (Role: coordinator | Scope: Ward, Zone, AC | Voter slip & GOTV lead). 17. Event & Rally Management Coordinator (Role: coordinator | Scope: PC, AC, Ward | Rally logistics lead).',
          'TIER 4 — FIELD & GRASSROOTS CADRES (7 Designations): 18. Panna Pramukh / Karyakarta (Role: volunteer | Scope: Panna, Booth | Voter list page lead). 19. Ground Canvasser (Role: volunteer | Scope: Booth, Ward, Area | Door-to-door canvasser). 20. Jansampark Karyakarta (Role: volunteer | Scope: Ward, Area, Booth | Grassroots public outreach). 21. Field Volunteer (Role: volunteer | Scope: Booth, Ward | General field helper). 22. Booth Volunteer (Role: volunteer | Scope: Booth | Booth day helper). 23. Community / Religious / Samajik Outreach Volunteer (Role: volunteer | Scope: Area, Ward, Zone | Civic community helper). 24. Survey & Tele-calling Incharge / Agent (Role: volunteer | Scope: AC, PC | Calling & survey agent).'
        ]
      },
      {
        stepNumber: 13,
        title: 'PART 5 — Geographic Scope Master (10 Assignment Levels)',
        action: 'Review the 10 Geographic Assignment Levels.',
        detail: 'Defines canonical electoral and operational territory assignment boundaries.',
        subSteps: [
          'CANONICAL ELECTORAL & OPERATIONAL SCOPE LEVELS: 1. PC (Parliamentary Constituency) — Lok Sabha constituency. 2. AC (Assembly Constituency) — Vidhan Sabha constituency (Lucknow Central AC-101). 3. District — Administrative district (Lucknow). 4. Zone — Operational cluster of 5-10 wards. 5. Mandal — Political organizational block. 6. Sector — Cluster of 10-15 polling stations. 7. Area — Locality or mohalla perimeter. 8. Ward — Municipal ward division (Ward 1 to 9). 9. Booth — Individual polling station (Booth #1 to #342). 10. Panna — Single page of electoral roll (~30 voters / 10 households).',
          'ELECTORAL HIERARCHY RELATIONSHIP: India → Uttar Pradesh → Lucknow District → Lucknow Lok Sabha (PC-35) → Lucknow Central (AC-101) → Municipal Wards (1-9) → Polling Booths (1-342) → Electors.',
          'SCOPE ENFORCEMENT RULE: Subordinates cannot receive geographical authority exceeding the delegable scope of their reporting superior or candidate.'
        ]
      },
      {
        stepNumber: 14,
        title: 'PART 6 — Three Concepts That Must Never Be Confused',
        action: 'Understand the Distinctions: Designation vs System Role vs Geographic Scope.',
        detail: 'Crucial conceptual framework preventing common administrative misconfigurations.',
        subSteps: [
          '1. Designation (Organizational Position): Human-readable position title (e.g. "Senior Campaign Strategist", "Ward Coordinator"). Determines operational role in campaign hierarchy.',
          '2. System Access Role (Technical Permission Category): System RBAC access level (`campaign_manager` | `coordinator` | `booth_incharge` | `volunteer`). Controls API endpoint authorization and UI tab access.',
          '3. Geographic Scope (Authorized Territory): Permitted geographic perimeter (e.g. "Lucknow Central AC-101", "Ward 5", "Booth #42"). Limits data visibility and task dispatch perimeter.',
          '4. Reporting Manager (Chain of Command): Direct superior ID (e.g. "Sameer Mangan"). Determines supervisory evaluation line.',
          'CRITICAL RULE: Changing a designation title does NOT automatically alter system access permissions or authorized constituency boundaries.'
        ]
      },
      {
        stepNumber: 15,
        title: 'PART 7 — Candidate Assignment Authority',
        action: 'Understand Candidate Command Boundaries.',
        detail: 'Defines the exclusive assignment authority of candidate Z Basu.',
        subSteps: [
          '1. Apex Command Authority: Candidate Z Basu possesses sole assignment authority for campaign managers, coordinators, and volunteers in Lucknow Central (AC-101).',
          '2. Multi-Tenant Campaign Isolation: Backend middleware (`verifyCampaignTeamAccess`) strictly blocks cross-campaign data access and unauthorized member assignments.',
          '3. Least-Privilege Delegation: Candidate can delegate task dispatch and field supervision to Campaign Managers without transferring candidate profile editing or financial settings access.'
        ]
      },
      {
        stepNumber: 16,
        title: 'PART 8 — Recommended Operational Sequence',
        action: 'Follow the 18-Step Team Building Sequence.',
        detail: 'Practical step-by-step operating sequence from Candidate Command to Booth-Level workforce.',
        subSteps: [
          'Step 1: Review Candidate Z Basu\'s authorized AC-101 scope. Step 2: Open My Campaign Team Command Center. Step 3: Review existing roster counters. Step 4: Consult Designation Master. Step 5: Identify executive needs. Step 6: Appoint Campaign Managers (+ Manager). Step 7: Define manager territory scopes. Step 8: Appoint Ward & Sector Coordinators. Step 9: Appoint Booth Captains. Step 10: Onboard field volunteers via direct add or invitation links. Step 11: Map volunteers to specific Wards and Booths. Step 12: Review Pending Invites & Approvals. Step 13: Verify Reporting Hierarchy tree. Step 14: Inspect Direct Reporting Cadre counts. Step 15: Review Assignment Audit Trail. Step 16: Export team roster (XLSX) for offline war room briefings. Step 17: Issue task directives to managers. Step 18: Monitor live field execution.'
        ]
      },
      {
        stepNumber: 17,
        title: 'PART 9 — Comprehensive Troubleshooting Guide',
        action: 'Resolve Common Campaign Team Issues.',
        detail: 'Step-by-step resolution procedures for 15 common operational failure modes.',
        subSteps: [
          '1. "Duplicate email or mobile number detected" -> Verify if member is already registered in roster or search by phone; use unique contact numbers.',
          '2. "No Wards Available" or "No Booths Available" in scope modal -> Ensure candidate AC ID is set to 1029 (Lucknow Central); system loads authoritative wards from PostgreSQL.',
          '3. Manager displays "0 Cadres" -> Ensure subordinate\'s `reporting_manager_id` matches manager ID exactly; refresh roster.',
          '4. "Cross-constituency geography violation" -> Ensure selected ward belongs to Lucknow Central (AC-101); Varanasi wards (e.g. Assi, Godowlia) are blocked.',
          '5. Import rejected -> Download official XLSX sample template, ensure constituency column is "Lucknow Central", and verify phone numbers contain 10 digits.',
          '6. Invitation link expired -> Re-open member record and click "Resend Invitation" to generate a fresh token.',
          '7. Member cannot see assigned tasks -> Verify that reporting manager has dispatched task to member\'s assigned ward/booth.',
          '8. Roster count differs from summary card -> Summary cards reflect active/approved members; check Pending tab for unapproved recruits.'
        ]
      },
      {
        stepNumber: 18,
        title: 'PART 10 — Security, Privacy and Data Integrity',
        action: 'Review Security, Isolation & Audit Safeguards.',
        detail: 'Protections guaranteeing candidate data isolation and compliance.',
        subSteps: [
          '1. PostgreSQL Single Source of Truth: All roster records, reporting relationships, and scope allocations persist in PostgreSQL database tables (`scoped_team_members`, `volunteers`, `campaign_managers`).',
          '2. Multi-Tenant Candidate Isolation: Candidate records are strictly isolated by `candidate_id` and `constituency_name`.',
          '3. Contact Information Protection: Phone numbers and email addresses carry privacy masking options for non-admin viewers.',
          '4. Immutable Audit Logging: All assignment additions, scope modifications, manager reassignments, and status changes are permanently logged in PostgreSQL `security_audit_logs`.'
        ]
      }
    ]
  },
  {
    id: 'candidate-geospatial-intelligence-guide',
    slug: 'candidate-geospatial-intelligence-guide',
    category: 'Geospatial & Field Intelligence',
    title: 'Candidate Geospatial & Field Intelligence Guide',
    short_description: 'Comprehensive 12-point operational guide for Candidates covering Booth Map & GIS, Volunteer GPS Live, Turnout Forecast & Canvassing Forecast, and Electoral District Heatmap (D3).',
    roles: ['candidate', 'super_admin', 'admin'],
    order_index: 15,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'constituency-intel', label: 'Booth Map & GIS' },
      { id: 'gps-tracking', label: 'Volunteer GPS Live' },
      { id: 'booth-canvassing', label: 'Turnout Forecast & Canvassing' },
      { id: 'electoral-heatmap', label: 'Electoral District Heatmap' }
    ],
    tips: [
      'Use satellite view in Booth Map & GIS to verify polling station building gates and parking access.',
      'Route replay in Volunteer GPS helps verify door-to-door canvassing coverage density.',
      'Prioritize GOTV shuttle dispatch to polling booths where turnout lags target projections by over 15%.'
    ],
    important_notes: [
      'Location tracking functions only during active task sessions and automatically pauses after 21:00 PM.',
      'D3 district heatmaps aggregate sentiment on ward polygons without exposing individual constituent addresses.'
    ],
    warnings: [
      'Do not hard-delete polling station GIS records that have linked voter rolls or field assignments.',
      'Hourly turnout submissions on Polling Day are validated against master booth elector counts.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Booth Map & GIS — Operation & Verification',
        action: 'Navigate to Candidate Dashboard → Geospatial & Field Intelligence → Booth Map & GIS (/constituency-intel).',
        detail: 'Comprehensive 12-point operational procedure for inspecting polling booth GIS layers, vulnerability classifications, and coordinates.',
        subSteps: [
          '1. Menu Name & Navigation Path: Booth Map & GIS (`constituency-intel`) | Candidate Dashboard → Geospatial & Field Intelligence → Booth Map & GIS (`/constituency-intel`).',
          '2. Purpose: High-resolution GIS spatial mapping of polling station locations, ward boundaries, voter density clusters, victory margins, and vulnerability ratings.',
          '3. Functionality Overview: Interactive vector map viewer (`CandidateConstituencyTab.jsx`, `BoothMapping.jsx`). Displays color-coded pins (Green = Strong, Amber = Swing, Red = Vulnerable) and booth demographics.',
          '4. Access & Permissions: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Survey & Intel (`survey_intel`), SuperAdmin (`super_admin`).',
          '5. Step-by-Step Working Procedure: Step 1: Open Booth Map & GIS. Step 2: Select State, District, PC, AC. Step 3: Toggle layers (Polling Stations, Ward Boundaries, Density Heatmap, Vulnerable Booths). Step 4: Click booth pin to inspect electors, gender ratio, and captain. Step 5: Click "Edit Geopoint" to update coordinates.',
          '6. Sample Practical Example (Illustrative Scenario): Candidate Z Basu inspects 210 booths in Lucknow Central, isolates 35 "Red / Vulnerable" riverfront booths with margin under 150 votes, and dispatches targeted canvassing.',
          '7. Expected Result: Polling station GIS data rendered with accurate pins; coordinate updates saved to PostgreSQL `polling_booths` table.',
          '8. Common Errors & Troubleshooting: Map tiles fail to load -> Check internet connection or Mapbox key in `.env`; Pin outside boundary -> Click "Edit Geopoint" and drag pin.',
          '9. Privacy, Security, & Data Integrity: Spatial booth aggregations rendered without exposing individual household address points.',
          '10. Related Menus & Workflows: Electoral District Heatmap (`electoral-heatmap`), Turnout Forecast & Canvassing (`booth-canvassing`), Voter Database (`voters`).',
          '11. Feature Verification Status: Verified and Operational.',
          '12. Source References for Maintenance: `src/components/candidate/CandidateConstituencyTab.jsx`, `src/components/gis/BoothMapping.jsx`, `GET /api/electoral/booths`, `PUT /api/electoral/booths/:id/coordinates`, tables: `polling_booths`, `assembly_constituencies`, `wards`.'
        ]
      },
      {
        stepNumber: 2,
        title: 'Volunteer GPS Live — Operation & Verification',
        action: 'Navigate to Candidate Dashboard → Geospatial & Field Intelligence → Volunteer GPS Live (/gps-tracking).',
        detail: 'Comprehensive 12-point operational procedure for real-time volunteer location tracking, route replay, and emergency SOS alerts.',
        subSteps: [
          '1. Menu Name & Navigation Path: Volunteer GPS Live (`gps-tracking`) | Candidate Dashboard → Geospatial & Field Intelligence → Volunteer GPS Live (`/gps-tracking`).',
          '2. Purpose: Real-time spatial tracking of active field volunteers transmitting live location telemetry; replay historical walking routes; monitor SOS emergency alerts.',
          '3. Functionality Overview: Live location tracking board (`VolunteerGpsTracking.jsx`) receiving 60s location pings. Features status filters (Active, Idle > 30m, Offline), route replay breadcrumbs, and SOS alerts.',
          '4. Access & Permissions: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).',
          '5. Step-by-Step Working Procedure: Step 1: Open Volunteer GPS Live. Step 2: View live directional markers. Step 3: Click volunteer marker to view battery %, network, active task. Step 4: Click "Replay Route Today" to animate walking path. Step 5: Investigate SOS emergency markers if triggered.',
          '6. Sample Practical Example (Illustrative Scenario): Candidate Z Basu monitors Ward 14 canvassing, sees Volunteer Anil Sharma\'s marker along Lane 4 (85 household visits logged), and detects an idle marker in Ward 12 to notify Manager Rajesh Kumar.',
          '7. Expected Result: Volunteer coordinates render accurately on map; breadcrumbs persist in PostgreSQL `volunteer_gps_telemetry` table.',
          '8. Common Errors & Troubleshooting: Marker displays "Permission Denied" -> Instruct volunteer to allow location in browser; Stale marker -> Telemetry pauses automatically when task completes.',
          '9. Privacy, Security, & Data Integrity: GPS tracking functions ONLY during active task sessions and halts after task completion or 21:00 PM.',
          '10. Related Menus & Workflows: Volunteer Directory (`volunteers`), Action & Task Assignments (`volunteer-tasks`), Live Command Center (`/candidate-command`).',
          '11. Feature Verification Status: Verified and Operational.',
          '12. Source References for Maintenance: `src/components/gps/VolunteerGpsTracking.jsx`, `GET /api/gps/volunteers/live`, `POST /api/gps/telemetry`, tables: `volunteer_gps_telemetry`, `tasks`, `volunteers`.'
        ]
      },
      {
        stepNumber: 3,
        title: 'Turnout Forecast & Canvassing Forecast — Operation & Verification',
        action: 'Navigate to Candidate Dashboard → Geospatial & Field Intelligence → Turnout Forecast & Canvassing Forecast (/booth-canvassing).',
        detail: 'Comprehensive 12-point operational procedure for predictive turnout tracking, hourly polling reports, and GOTV shuttle dispatch.',
        subSteps: [
          '1. Menu Name & Navigation Path: Turnout Forecast & Canvassing Forecast (`booth-canvassing`) | Candidate Dashboard → Geospatial & Field Intelligence → Turnout Forecast & Canvassing Forecast (`/booth-canvassing`).',
          '2. Purpose: AI turnout forecasting combined with real-time Polling Day turnout tracking, voter slip distribution tallies, and GOTV mobilization dispatch.',
          '3. Functionality Overview: Forecasting and tracking module (`BoothCanvassingModule.jsx`). Compares historic turnout baselines against live hourly Polling Day check-ins (09:00, 11:00, 13:00, 15:00, 17:00). Features Turnout Deficit Table.',
          '4. Access & Permissions: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Survey & Intel (`survey_intel`), SuperAdmin (`super_admin`).',
          '5. Step-by-Step Working Procedure: Step 1: Open Turnout Forecast. Step 2: Review morning turnout projections for AC-101. Step 3: Receive live hourly turnout numbers from polling agents. Step 4: Inspect Turnout Deficit Table for lagging booths (>15% below target). Step 5: Click "Trigger GOTV Mobilization" to dispatch transport shuttles.',
          '6. Sample Practical Example (Illustrative Scenario): On Polling Day at 14:00 PM, Candidate Z Basu identifies Booth #52 deficit (38% actual vs 55% target) and dispatches 4 GOTV shuttle vehicles and 10 reminder volunteers.',
          '7. Expected Result: Live turnout percentages update in PostgreSQL `polling_day_turnout` table; GOTV tasks dispatch instantly.',
          '8. Common Errors & Troubleshooting: Turnout count exceeds electors -> System rejects entries >100%; Delayed rural reports -> Enable offline SMS turnout code (`*101*BOOTH#TURNOUT#`).',
          '9. Privacy, Security, & Data Integrity: Operates on booth-level aggregate voter counts. Secret ballot choices are never recorded or predicted.',
          '10. Related Menus & Workflows: Booth Map & GIS (`constituency-intel`), Action & Task Assignments (`volunteer-tasks`), Live Command Center (`/candidate-command`).',
          '11. Feature Verification Status: Verified and Operational.',
          '12. Source References for Maintenance: `src/components/canvassing/BoothCanvassingModule.jsx`, `GET /api/canvassing/turnout-forecast`, `POST /api/canvassing/hourly-turnout`, tables: `polling_day_turnout`, `canvassing_logs`, `polling_booths`.'
        ]
      },
      {
        stepNumber: 4,
        title: 'Electoral District Heatmap (D3) — Operation & Verification',
        action: 'Navigate to Candidate Dashboard → Geospatial & Field Intelligence → Electoral District Heatmap (D3) (/electoral-heatmap).',
        detail: 'Comprehensive 12-point operational procedure for rendering vector D3 choropleth maps of voter sentiment and battleground margins.',
        subSteps: [
          '1. Menu Name & Navigation Path: Electoral District Heatmap (D3) (`electoral-heatmap`) | Candidate Dashboard → Geospatial & Field Intelligence → Electoral District Heatmap (D3) (`/electoral-heatmap`).',
          '2. Purpose: Macro vector choropleth map visualization (powered by D3.js) rendering voter density, sentiment intensity, battleground margin projections, and canvassing coverage.',
          '3. Functionality Overview: High-performance vector GIS rendering component (`ElectoralHeatmapModule.jsx`). Features thematic layer switching (Sentiment, Density, Reach, Anti-Incumbency), tooltips, and scenario sliders.',
          '4. Access & Permissions: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Survey & Intel (`survey_intel`), Party (`party`), SuperAdmin (`super_admin`).',
          '5. Step-by-Step Working Procedure: Step 1: Open Electoral District Heatmap. Step 2: Select State and AC. Step 3: Choose thematic layer ("Political Sentiment Heatmap"). Step 4: Hover over ward polygons for summary tooltips. Step 5: Click polygon to zoom into booth sub-sectors.',
          '6. Sample Practical Example (Illustrative Scenario): Candidate Z Basu views D3 Heatmap for Lucknow Central, observes deep blue (75%+ supporters) in Wards 1-10 but pale yellow (32% contact) in Ward 14, and reallocates 30% remaining ad spend.',
          '7. Expected Result: Interactive D3 choropleth renders smoothly at 60 FPS; ward analytics update dynamically from PostgreSQL aggregates.',
          '8. Common Errors & Troubleshooting: SVG glitch on mobile -> Component falls back to Canvas under 768px; Missing ward boundary -> Ingest GeoJSON in Roll Ingestion Center.',
          '9. Privacy, Security, & Data Integrity: Calculates metrics on anonymized ward/booth spatial aggregates, preserving constituent privacy.',
          '10. Related Menus & Workflows: Booth Map & GIS (`constituency-intel`), Readiness Score Engine (`readiness`), AI Campaign Planner (`campaign-planner`).',
          '11. Feature Verification Status: Verified and Operational.',
          '12. Source References for Maintenance: `src/components/heatmap/ElectoralHeatmapModule.jsx`, `GET /api/electoral/heatmap-data`, tables: `assembly_constituencies`, `wards`, `voter_sentiment_logs`.'
        ]
      }
    ]
  },
  {
    id: 'candidate-strategy-ai-guide',
    slug: 'candidate-strategy-ai-guide',
    category: 'Strategy & AI Operations',
    title: 'Candidate Strategy & AI Operations Guide',
    short_description: 'Comprehensive 12-point operational guide for Candidates covering AI Campaign Planner, Readiness Score Engine, AI Tools Hub (AIH), Campaign Financials (Recharts), and Fundraising & Budget Progress.',
    roles: ['candidate', 'super_admin', 'admin'],
    order_index: 16,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'campaign-planner', label: 'AI Campaign Planner' },
      { id: 'readiness', label: 'Readiness Score Engine' },
      { id: 'ai-hub', label: 'AI Tools Hub' },
      { id: 'financial-dashboard', label: 'Campaign Financials' },
      { id: 'fundraising', label: 'Fundraising & Budget Progress' }
    ],
    tips: [
      'Use the AI Campaign Planner to generate 14-day final sprint roadmaps tailored to your constituency.',
      'Check the Readiness Score Engine weekly to identify lagging operational pillars before Polling Day.',
      'Always upload digital bill vouchers when recording expenses in Campaign Financials for ECI Form 31 compliance.'
    ],
    important_notes: [
      'MANDATORY FINANCIAL BOUNDARY: Server middleware enforceFinancialAuthority strictly restricts financial endpoints (/api/campaign-finance/* and /api/fundraising/*) to Candidate and SuperAdmin, returning HTTP 403 Forbidden for Campaign Managers and Volunteers.',
      'All AI generation tools utilize server-side Gemini 2.5 Flash models via secure proxy routes.'
    ],
    warnings: [
      'Exceeding ECI statutory spending ceilings (₹95L Lok Sabha / ₹40L Vidhan Sabha) triggers legal compliance flags.',
      'Cash donations exceeding ₹2,000 are prohibited by ECI regulations and must be returned or transferred.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'AI Campaign Planner — Operation & Verification',
        action: 'Navigate to Candidate Dashboard → Strategy & AI Operations → AI Campaign Planner (/campaign-planner).',
        detail: 'Comprehensive 12-point operational procedure for generating AI tactical roadmaps, rally outlines, and speech copy.',
        subSteps: [
          '1. Menu Name & Navigation Path: AI Campaign Planner (`campaign-planner`) | Candidate Dashboard → Strategy & AI Operations → AI Campaign Planner (`/campaign-planner`).',
          '2. Purpose: Generative AI campaign planning engine synthesizing voter demographics and historic turnout to generate 30-day tactical roadmaps, rally outlines, and counter-messaging.',
          '3. Functionality Overview: AI campaign planner (`AICampaignPlanner.jsx`) leveraging server-side Gemini 2.5 Flash models via `@google/genai` SDK (`/api/ai/generate-campaign-plan`).',
          '4. Access & Permissions: Candidate (`candidate`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).',
          '5. Step-by-Step Working Procedure: Step 1: Open AI Campaign Planner. Step 2: Select Target Constituency, Focus Topic, Campaign Phase. Step 3: Input background strengths or opponent vulnerabilities. Step 4: Click "Generate AI Tactical Plan". Step 5: Review schedule, speech outlines, press release. Step 6: Click "Adopt Plan & Convert to Tasks".',
          '6. Sample Practical Example (Illustrative Scenario): Candidate Z Basu generates a 14-day final sprint plan for Lucknow Central targeting 14,200 first-time youth voters, accepts "Digital & Campus Town Hall" strategy, and spawns 6 tasks.',
          '7. Expected Result: Campaign plan generated in under 3 seconds; converted task directives persist in PostgreSQL `tasks` table.',
          '8. Common Errors & Troubleshooting: HTTP 503 AI Service Unavailable -> System retries with cached templates if Gemini API rate limits are reached; Policy rejection -> Ensure prompt uses standard political terms.',
          '9. Privacy, Security, & Data Integrity: Server-side Gemini API calls run securely via proxy routes (`/api/ai/*`). No constituent records exposed to third-party models.',
          '10. Related Menus & Workflows: Readiness Score Engine (`readiness`), AI Tools Hub (`ai-hub`), Action & Task Assignments (`volunteer-tasks`).',
          '11. Feature Verification Status: Verified and Operational.',
          '12. Source References for Maintenance: `src/components/ai/AICampaignPlanner.jsx`, `POST /api/ai/generate-campaign-plan`, tables: `ai_campaign_plans`, `tasks`.'
        ]
      },
      {
        stepNumber: 2,
        title: 'Readiness Score Engine — Operation & Verification',
        action: 'Navigate to Candidate Dashboard → Strategy & AI Operations → Readiness Score Engine (/readiness).',
        detail: 'Comprehensive 12-point operational procedure for evaluating multi-pillar war room readiness and triggering auto-fix dispatches.',
        subSteps: [
          '1. Menu Name & Navigation Path: Readiness Score Engine (`readiness`) | Candidate Dashboard → Strategy & AI Operations → Readiness Score Engine (`/readiness`).',
          '2. Purpose: Algorithmic campaign readiness diagnostic system evaluating war room preparedness (0-100 Score) across 6 core operational pillars before Polling Day.',
          '3. Functionality Overview: Diagnostic analytics dashboard (`CampaignReadinessScore.jsx`). Evaluates Booth Coverage, Voter Outreach Velocity, Volunteer Density, Legal Compliance, Financial Budget, and Media Reach.',
          '4. Access & Permissions: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).',
          '5. Step-by-Step Working Procedure: Step 1: Open Readiness Score Engine. Step 2: Review Overall Score gauge (e.g. 78/100). Step 3: Inspect 6 pillar cards. Step 4: Click Amber/Red cards to view corrective actions. Step 5: Click "Execute Auto-Fix Dispatch" to spawn tasks.',
          '6. Sample Practical Example (Illustrative Scenario): 10 days before Polling Day, Candidate Z Basu checks Readiness Score (72/100), detects Red flag in "Voter Slip Distribution" (42% in Ward 14), clicks "Execute Auto-Fix Dispatch", and raises score to 86/100.',
          '7. Expected Result: Readiness scores recalculate dynamically from real-time PostgreSQL database metrics; audit logs record score history.',
          '8. Common Errors & Troubleshooting: Score displays 0/100 -> Save campaign setup and booth captain assignments; Score fails to update -> Click "Recalculate Readiness Index".',
          '9. Privacy, Security, & Data Integrity: Diagnostic calculations draw exclusively from candidate\'s authenticated campaign database records.',
          '10. Related Menus & Workflows: AI Campaign Planner (`campaign-planner`), Performance Analytics (`kpis`), Live Command Center (`/candidate-command`).',
          '11. Feature Verification Status: Verified and Operational.',
          '12. Source References for Maintenance: `src/components/ai/CampaignReadinessScore.jsx`, `GET /api/ai/readiness-score`, `POST /api/ai/recalculate-readiness`, tables: `campaign_readiness_logs`, `polling_booths`, `tasks`.'
        ]
      },
      {
        stepNumber: 3,
        title: 'AI Tools Hub (AIH) — Operation & Verification',
        action: 'Navigate to Candidate Dashboard → Strategy & AI Operations → AI Tools Hub (AIH) (/ai-hub).',
        detail: 'Comprehensive 12-point operational procedure for utilizing AI micro-tools for speechwriting, press releases, and translations.',
        subSteps: [
          '1. Menu Name & Navigation Path: AI Tools Hub (AIH) (`ai-hub`) | Candidate Dashboard → Strategy & AI Operations → AI Tools Hub (AIH) (`/ai-hub`).',
          '2. Purpose: Central suite of specialized AI micro-tools for speechwriting, press release drafting, WhatsApp campaign copy, constituent Sentiment Analysis, and translation.',
          '3. Functionality Overview: Multi-tool AI workbench (`AIToolsHubModule.jsx`). Features 5 AI micro-tools: Speechwriter, Press Release Generator, WhatsApp Copy Crafter, Voter Sentiment Analyzer, Vernacular Translator (Hindi/Urdu/English).',
          '4. Access & Permissions: Candidate (`candidate`), Campaign Manager (`campaign_manager`), Campaign Admin (`admin`), SuperAdmin (`super_admin`).',
          '5. Step-by-Step Working Procedure: Step 1: Open AI Tools Hub. Step 2: Select AI Micro-Tool ("Speechwriter"). Step 3: Input topic, audience, and tone. Step 4: Click "Generate Copy". Step 5: Use translation toggle for Hindi/Urdu. Step 6: Copy or dispatch to broadcast queue.',
          '6. Sample Practical Example (Illustrative Scenario): Candidate Z Basu generates an urgent press release regarding Ward 14 water supply plant, translates to Hindi in 4 seconds, and dispatches to media contacts.',
          '7. Expected Result: AI-generated copy rendered accurately; copy history saved in PostgreSQL `ai_content_logs`.',
          '8. Common Errors & Troubleshooting: Copy truncated -> Increase character limit toggle; Translation error -> Dictionary preserves candidate names and statutory terms.',
          '9. Privacy, Security, & Data Integrity: AI calls process via secure backend endpoints (`/api/ai/tools`). Constituent data scrubbed prior to model processing.',
          '10. Related Menus & Workflows: AI Campaign Planner (`campaign-planner`), Public Site Preview (`public-landing`), Broadcast Communications (`communication`).',
          '11. Feature Verification Status: Verified and Operational.',
          '12. Source References for Maintenance: `src/components/ai/AIToolsHubModule.jsx`, `POST /api/ai/tool-execute`, tables: `ai_content_logs`.'
        ]
      },
      {
        stepNumber: 4,
        title: 'Campaign Financials (Recharts) — Operation & Verification',
        action: 'Navigate to Candidate Dashboard → Strategy & AI Operations → Campaign Financials (Recharts) (/financial-dashboard).',
        detail: 'Comprehensive 12-point operational procedure for managing statutory expenditure ledgers, Recharts analytics, and ECI Form 31 exports.',
        subSteps: [
          '1. Menu Name & Navigation Path: Campaign Financials (Recharts) (`financial-dashboard`) | Candidate Dashboard → Strategy & AI Operations → Campaign Financials (Recharts) (`/financial-dashboard`).',
          '2. Purpose: Statutory campaign finance accounting dashboard rendering interactive expenditure charts (Recharts), voucher ledgers, ECI statutory ceilings (₹95L / ₹40L), and bank reconciliations.',
          '3. Functionality Overview: Financial governance dashboard (`CampaignFinancialsModule.jsx`). Features Recharts breakdowns (Category, Daily Trend, Bank vs Cash), expense entry modal, voucher upload, and ECI Form 31 PDF export.',
          '4. Access & Permissions: STRICTLY RESTRICTED to Candidate (`candidate`), Campaign Admin (`admin`), SuperAdmin (`super_admin`). Campaign Managers and Volunteers BARRED by `enforceFinancialAuthority` (HTTP 403 Forbidden).',
          '5. Step-by-Step Working Procedure: Step 1: Open Campaign Financials. Step 2: Review ECI Ceiling progress bar (₹28.45L spent of ₹40L cap - 71.1%). Step 3: Inspect Recharts expenditure breakdown. Step 4: Click "+ Record Expense Voucher", enter details, attach receipt. Step 5: Click "Export ECI Form 31 Register".',
          '6. Sample Practical Example (Illustrative Scenario): Candidate Z Basu logs ₹1,25,000 rally stage expense (Voucher #LKO-2026-088), attaches RTGS receipt PDF, updates spending to ₹29,70,000 (74.25% of cap), and exports Form 31 PDF.',
          '7. Expected Result: Expense entry saved in PostgreSQL `campaign_expenses` table; Recharts graphs update instantly; ECI Form 31 PDF generated.',
          '8. Common Errors & Troubleshooting: HTTP 403 Forbidden -> Attempted access by non-financial role; Spending exceeds cap -> System displays high-priority warning modal.',
          '9. Privacy, Security, & Data Integrity: MANDATORY FINANCIAL BOUNDARY: Express middleware `enforceFinancialAuthority` enforces multi-tenant ledger isolation with permanent audit trails in `financial_audit_logs`.',
          '10. Related Menus & Workflows: Fundraising & Budget Progress (`fundraising`), Candidate Profile (`candidate-profile`), Performance Analytics (`kpis`).',
          '11. Feature Verification Status: Verified and Operational.',
          '12. Source References for Maintenance: `src/components/finance/CampaignFinancialsModule.jsx`, `GET /api/campaign-finance/summary`, `POST /api/campaign-finance/expenses`, `GET /api/campaign-finance/export/form31`, tables: `campaign_expenses`, `campaign_budgets`, `financial_audit_logs`.'
        ]
      },
      {
        stepNumber: 5,
        title: 'Fundraising & Budget Progress — Operation & Verification',
        action: 'Navigate to Candidate Dashboard → Strategy & AI Operations → Fundraising & Budget Progress (/fundraising).',
        detail: 'Comprehensive 12-point operational procedure for managing digital donation campaigns, donor CRM, tax receipts, and ECI disclosures.',
        subSteps: [
          '1. Menu Name & Navigation Path: Fundraising & Budget Progress (`fundraising`) | Candidate Dashboard → Strategy & AI Operations → Fundraising & Budget Progress (`/fundraising`).',
          '2. Purpose: Oversee digital and offline donation campaigns, track contribution progress against budget goals, manage donor CRM profiles, issue 80G tax receipts, and audit donor compliance.',
          '3. Functionality Overview: Fundraising and donor management module (`FundraisingProgressModule.jsx`). Features donation goal progress meters, contribution tier analysis, payment gateway logs, and tax receipt generators.',
          '4. Access & Permissions: STRICTLY RESTRICTED to Candidate (`candidate`), Campaign Admin (`admin`), SuperAdmin (`super_admin`). Campaign Managers and Volunteers BARRED by `enforceFinancialAuthority` (HTTP 403 Forbidden).',
          '5. Step-by-Step Working Procedure: Step 1: Open Fundraising & Budget Progress. Step 2: Review central Progress Meter (₹35.2L raised of ₹50L goal - 70.4%). Step 3: Inspect Donor CRM table. Step 4: Click donor entry to verify PAN card details. Step 5: Click "Generate Tax Receipt (PDF)". Step 6: Click "Export ECI Donor Audit Roll".',
          '6. Sample Practical Example (Illustrative Scenario): Candidate Z Basu launches "₹100 Micro-Donation for Clean Lucknow", receives 1,200 UPI micro-donations (₹1,20,000) in 48h, verifies PAN for 3 major contributions (>₹20,000), and exports donor roll.',
          '7. Expected Result: Donation records persist in PostgreSQL `campaign_donations` table; progress meters update dynamically; automated tax receipts dispatch.',
          '8. Common Errors & Troubleshooting: Payment webhook failure -> Check payment gateway API key configuration; Anonymous donation >₹2,000 -> System flags item for return or transfer to electoral fund.',
          '9. Privacy, Security, & Data Integrity: MANDATORY FINANCIAL BOUNDARY: Enforces PCI-DSS and ECI compliance. Cash donations over limits flagged automatically. Non-candidate roles blocked with HTTP 403 Forbidden.',
          '10. Related Menus & Workflows: Campaign Financials (`financial-dashboard`), Public Site Preview (`public-landing`), Candidate Profile (`candidate-profile`).',
          '11. Feature Verification Status: Verified and Operational.',
          '12. Source References for Maintenance: `src/components/finance/FundraisingProgressModule.jsx`, `GET /api/fundraising/summary`, `POST /api/fundraising/donations`, `GET /api/fundraising/export/eci-donor-roll`, tables: `campaign_donations`, `donors`, `financial_audit_logs`.'
        ]
      }
    ]
  },
  {
    id: 'candidate-operations',
    slug: 'candidate-operations-guide',
    category: 'Candidate Command & Delegation',
    title: 'Candidate Operational User Manual — Core Operations, Campaign Administration & Field Control',
    short_description: 'Authoritative operational user manual for Nominated Candidates. Master the 3 Core Operations modules (Campaign Admin Dashboard with 13 tabs, Campaign Manager Hub OS with 6 tabs & 3-tier pipeline, and Live Command Center with 9 candidate tabs), the 15-step Candidate Daily Operations workflow, and role-based data protection boundaries.',
    roles: ['candidate', 'super_admin', 'party'],
    order_index: 10,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'dashboard', label: 'Live Command Center' },
      { id: 'campaign-admin', label: 'Campaign Admin Dashboard' },
      { id: 'campaign-manager-hub', label: 'Campaign Manager Hub OS' },
      { id: 'volunteer-tasks', label: 'Action & Task Assignments' },
      { id: 'voters', label: 'Voter Database & Tags' },
      { id: 'campaign-roadmap', label: 'Electoral Roadmap & Timeline' },
      { id: 'volunteers', label: 'Volunteer Directory' },
      { id: 'constituency-intel', label: 'Booth Map & GIS' },
      { id: 'gps-tracking', label: 'Volunteer GPS' },
      { id: 'booth-canvassing', label: 'Turnout Forecast & Canvassing' },
      { id: 'electoral-heatmap', label: 'Electoral District Heatmap' }
    ],
    tips: [
      'The Candidate retains primary ownership over the campaign war room, task approvals, manager appointments, and ECI statutory filings.',
      'Check the Live Command Center at 8:00 AM daily for overnight telemetry, alerts, and pending task approvals.',
      'Always use verified electoral roll records; never fabricate voter identities or demographic data.'
    ],
    important_notes: [
      'MANDATORY FINANCIAL BOUNDARY: Campaign Managers CANNOT access, view, or modify Candidate financial ledgers or bank profiles. Server middleware enforceFinancialAuthority strictly blocks financial endpoints with HTTP 403 Forbidden.',
      'Delegating tasks to a Campaign Manager does NOT grant that manager system-level administrative or financial permissions.',
      'All voter roll data is scoped strictly to the Candidate authorized constituency in PostgreSQL.'
    ],
    warnings: [
      'Do not delegate banking or financial signing authority to field personnel. Retain signing authority.',
      'Statutory ECI nomination deadlines and silence period restrictions are legally binding and cannot be extended.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Candidate Authorization & Data Protection Boundaries',
        action: 'Understand Candidate multi-tenant isolation, role boundaries, and financial security controls.',
        detail: 'The platform enforces strict role-based access control (RBAC), multi-tenant campaign insulation, and financial security boundaries for Candidates:',
        subSteps: [
          'Multi-Tenant Campaign Scope: All Candidate queries and API endpoints are strictly scoped to the Candidate authorized constituency (ac_id) and campaign_id in PostgreSQL.',
          'Financial Isolation Boundary: Express authorization middleware `enforceFinancialAuthority` locks financial ledgers, bank profiles, and statutory expenditure routes (`/api/campaign-finance/*`) strictly to the Candidate and SuperAdmin. Campaign Managers and Volunteers are blocked with HTTP 403 Forbidden.',
          'Data Protection & Statutory Privacy: Voter phone numbers and EPIC details are masked where required by statutory compliance. Exported voter sheets feature digital watermarking and audit logging in PostgreSQL `audit_logs`.',
          'Role Access Boundaries: Candidates possess full task creation, manager appointment, evidence review, and performance monitoring authority across their constituency.'
        ],
        tips: ['Use this authorization matrix as the foundational baseline for all campaign delegation.']
      },
      {
        stepNumber: 2,
        title: 'Core Operation One — Campaign Admin Dashboard (13 Tabs Overview & Operation)',
        action: 'Operate and oversee the 13 functional modules of the Campaign Admin Dashboard.',
        detail: '1. Module Name: Campaign Admin Dashboard (`CampaignAdminRoot.jsx`) | 2. Purpose: Comprehensive executive administration, campaign setup, budget governance, and operational analytics | 3. Authorized Roles: Candidate, Super Admin, Campaign Admin.',
        subSteps: [
          'Tab 1 — Executive Dashboard (`dashboard`): Monitor top-level headline metrics (Active Volunteers, Voters Reached, Task Velocity Score, Polling Day Countdown).',
          'Tab 2 — Campaign Setup (`setup`): Configure campaign name, slogan, target Assembly Constituency, candidate bio, official party symbol, and social links.',
          'Tab 3 — Strategic Master Plan (`plan`): Track 7 statutory campaign phases, milestone dates, and strategic objectives.',
          'Tab 4 — Administrative Team (`team`): Appoint key campaign coordinators, set supervisory scopes, and review team contacts.',
          'Tab 5 — Booth Infrastructure (`booths`): Inspect polling booth lists, verify addresses, check assigned booth captains, and flag unstaffed sectors.',
          'Tab 6 — Master Task Backlog (`tasks`): Central master task repository for creating, assigning, and reviewing campaign-wide directives.',
          'Tab 7 — Canvassing Programs (`programs`): Design and launch structured outreach campaigns (e.g., Youth Canvassing, Senior Citizen Assistance).',
          'Tab 8 — Opinion Surveys & Polling (`surveys`): Create household questionnaire templates, view sample sizes, and analyze voter sentiment scores.',
          'Tab 9 — Civic Grievances & Issues (`issues`): Track citizen issue reports (water supply, roads, electricity), assign resolution leads, and track vote impact.',
          'Tab 10 — Campaign Budget & Expenditure (`budget`): Monitor campaign spending against ECI statutory ceilings (₹95L / ₹40L) across itemized categories.',
          'Tab 11 — Broadcast Communications (`communication`): Draft, schedule, and send broadcast SMS, WhatsApp announcements, and press releases.',
          'Tab 12 — Real-time Critical Alerts (`alerts`): Monitor high-priority war room warnings, statutory deadline notifications, and field emergency alerts.',
          'Tab 13 — Activity & Security Log (`activity_log`): Inspect real-time audit log stream of user logins, task state changes, and data export events.'
        ],
        tips: ['Review the Executive Dashboard tab every morning to identify lagging wards before dispatching daily teams.']
      },
      {
        stepNumber: 3,
        title: 'Core Operation Two — Campaign Manager Hub OS (6 Tabs & 3-Tier Pipeline)',
        action: 'Understand the Campaign Manager Hub OS layout, 6 operational tabs, and the 3-tier task delegation pipeline.',
        detail: '1. Module Name: Campaign Manager Hub OS (`CampaignManagerHub.jsx`) | 2. Purpose: Supervisory command deck for Campaign Managers overseeing assigned wards, volunteers, and VMS mission dispatch | 3. Authorized Roles: Campaign Manager, Candidate, Super Admin.',
        subSteps: [
          'Tab 1 — Manager Command Deck (`overview`): Displays active ward metrics, assigned tasks summary, volunteer attendance count, and urgent alerts.',
          'Tab 2 — Volunteer Directory (`team`): Roster of active ward volunteers, contact details, KYC verification status, and logged field hours.',
          'Tab 3 — Ward Hierarchy & Scope (`hierarchy`): Ward and booth cluster mapping showing manager supervisory boundaries and booth captain assignments.',
          'Tab 4 — Assigned Tasks Queue (`tasks`): Kanban and list view of tasks received from Candidate and missions dispatched to field volunteers.',
          'Tab 5 — Sector Performance (`performance`): Ward-level canvassing velocity, slip distribution percentages, and volunteer activity scores.',
          'Tab 6 — Manager Profile & Settings (`profile`): Manager contact details, assigned constituency/ward scope, and account credentials.',
          '3-Tier Delegation Pipeline: Candidate creates directive → Campaign Manager receives and defines ward sub-missions → Field Volunteer executes mission and submits geotagged proof → Manager reviews and Candidate grants final sign-off.'
        ],
        tips: ['Candidate can inspect Manager Hub OS views to verify that assigned managers are actively dispatching missions.']
      },
      {
        stepNumber: 4,
        title: 'Core Operation Three — Live Command Center (Candidate Interface Tabs 1 to 4)',
        action: 'Operate the first 4 tabs of the Live Command Center using the standard 12-point operational template.',
        detail: 'Full step-by-step guidance for Candidate Interface Tabs 1 through 4:',
        subSteps: [
          'TAB 1: Live Command Center Overview (`overview`) — 1. Name: Live Command Center | 2. Purpose: Real-time war room telemetry, volunteer check-ins, and headline metrics | 3. Roles: Candidate, SuperAdmin | 4. Navigation: Candidate Dashboard → Live Command Center tab (`/candidate-command`) | 5. Prerequisites: Valid candidate authentication | 6. Step-by-Step: Step 1: Open Live Command Center. Step 2: Review top 6 KPI counters (Active Volunteers, Voter Outreach, Tasks Active, Field Velocity). Step 3: Check Polling Day countdown. Step 4: Click "+ New Candidate Task" or jump to pending reviews | 7. Actions: View metrics, trigger tasks, open alerts modal | 8. Results: Real-time PostgreSQL summary rendered | 9. Errors: Mismatched campaign ID triggers empty stats warning | 10. Permissions: Scoped to candidate campaign ID | 11. Related: Tasks & Assignments, Performance | 12. Checklist: Headline metrics verified [ ]; Countdown active [ ]; Alerts checked [ ].',
          'TAB 2: Tasks & Assignments (`tasks`) — 1. Name: Direct Candidate Mandates | 2. Purpose: Create, delegate, and manage campaign directives | 3. Roles: Candidate (Owner), SuperAdmin | 4. Navigation: Candidate Dashboard → Tasks & Assignments tab | 5. Prerequisites: At least 1 active manager appointed | 6. Step-by-Step: Step 1: Open Tasks tab. Step 2: Click "+ New Candidate Task". Step 3: Enter Title, Description, Priority, Deadline, and Location. Step 4: Select Campaign Manager. Step 5: Click "Save & Dispatch Task" | 7. Actions: Create task, edit fields, reassign manager, review submission | 8. Results: Task record saved in PostgreSQL `tasks` table with initial status `assigned` | 9. Errors: Missing required title or assignee triggers validation alert | 10. Permissions: Candidate is Task Owner | 11. Related: Campaign Team, Reports & Review | 12. Checklist: Task title clear [ ]; Manager selected [ ]; Deadline configured [ ].',
          'TAB 3: Campaign Team (`team`) — 1. Name: Campaign Team Management | 2. Purpose: Appoint Campaign Managers and assign ward operational scopes | 3. Roles: Candidate, SuperAdmin | 4. Navigation: Candidate Dashboard → Campaign Team tab | 5. Prerequisites: Candidate account approved | 6. Step-by-Step: Step 1: Open Campaign Team. Step 2: Click "+ Assign Manager". Step 3: Select manager, assign Ward/Sector scope. Step 4: Click "Confirm Appointment" | 7. Actions: Appoint manager, update scope, view volunteer density | 8. Results: Manager record updated with active green scope badge | 9. Errors: Duplicate assignment alert if manager is already linked | 10. Permissions: Candidate can appoint managers within assigned constituency | 11. Related: Tasks & Assignments, Volunteer Directory | 12. Checklist: Manager appointed [ ]; Ward scope set [ ]; Contact saved [ ].',
          'TAB 4: Campaign Activities (`campaign`) — 1. Name: Campaign Ground Feed | 2. Purpose: Real-time stream of field check-ins, rallies, and canvassing logs | 3. Roles: Candidate, SuperAdmin | 4. Navigation: Candidate Dashboard → Campaign Activities tab | 5. Prerequisites: Active field check-ins | 6. Step-by-Step: Step 1: Open Campaign Activities. Step 2: Filter feed by Ward, Urgency, or Category. Step 3: Click check-in card to view geotagged photo proof and GPS coordinates | 7. Actions: Filter activity feed, inspect geotagged photos, check timestamps | 8. Results: Stream of field check-ins rendered with live timestamps | 9. Errors: Empty feed if no check-ins logged today | 10. Permissions: Scoped to candidate constituency | 11. Related: Live Command Center, Volunteer GPS | 12. Checklist: Live feed verified [ ]; Geotagged photos inspected [ ].'
        ]
      },
      {
        stepNumber: 5,
        title: 'Core Operation Three — Live Command Center (Candidate Interface Tabs 5 to 9)',
        action: 'Operate remaining 5 tabs of the Live Command Center using the standard 12-point operational template.',
        detail: 'Full step-by-step guidance for Candidate Interface Tabs 5 through 9:',
        subSteps: [
          'TAB 5: Reports & Review (`review`) — 1. Name: Evidence Review Queue | 2. Purpose: Inspect submitted task completion proofs and grant final sign-off | 3. Roles: Candidate (Owner), SuperAdmin | 4. Navigation: Candidate Dashboard → Reports & Review tab | 5. Prerequisites: Tasks in `Submitted` or `Submitted for Review` status | 6. Step-by-Step: Step 1: Open Reports & Review tab. Step 2: Select submitted task card. Step 3: Inspect attached photo proof, voter tally, and geotagged timestamp. Step 4: Click "Approve & Mark Completed" or "Request Rework" with notes | 7. Actions: Inspect proof, approve task, request rework with feedback notes | 8. Results: Task transitions to `Completed` (green badge) in PostgreSQL; points awarded to volunteer | 9. Errors: Rework request requires mandatory feedback text | 10. Permissions: Candidate retains final approval authority | 11. Related: Tasks & Assignments, Campaign Activities | 12. Checklist: Proof inspected [ ]; Geotag verified [ ]; Approval saved [ ].',
          'TAB 6: Performance Analytics (`kpis`) — 1. Name: Candidate Performance Analytics | 2. Purpose: Macro charts tracking voter reach, booth coverage, and volunteer velocity | 3. Roles: Candidate, SuperAdmin | 4. Navigation: Candidate Dashboard → Performance tab | 5. Prerequisites: Synced campaign telemetry | 6. Step-by-Step: Step 1: Open Performance tab. Step 2: Switch views between Voter Outreach, Booth Coverage, and Expenditure. Step 3: Identify underperforming wards | 7. Actions: Filter analytics, switch chart views, export summary | 8. Results: Interactive charts rendered from PostgreSQL aggregates | 9. Errors: Scoped data missing fallback to baseline | 10. Permissions: Candidate campaign scope | 11. Related: Live Command Center, Turnout Forecast | 12. Checklist: Reach tracked [ ]; Low coverage booths flagged [ ].',
          'TAB 7: Constituency Intel (`constituency`) — 1. Name: Constituency GIS Map & Demographics | 2. Purpose: GIS boundary mapping, booth locations, demographics, and swing analysis | 3. Roles: Candidate, SuperAdmin | 4. Navigation: Candidate Dashboard → Constituency tab | 5. Prerequisites: Ingested constituency GIS shapefiles | 6. Step-by-Step: Step 1: Open Constituency tab. Step 2: Filter by Ward/Booth. Step 3: Click booth marker to view electors, gender ratio, and contact status | 7. Actions: Pan/zoom map, inspect booth pins, view demographic cards | 8. Results: High-fidelity GIS map rendered with color-coded booth coverage pins | 9. Errors: Unmapped booths display amber pin | 10. Permissions: Constituency scope | 11. Related: Booth Map & GIS, Electoral Heatmap | 12. Checklist: Ward boundaries verified [ ]; Red booths noted [ ].',
          'TAB 8: My Profile (`profile`) — 1. Name: Candidate Profile & Statutory Disclosures | 2. Purpose: Manage ECI Form 26 KYC, party symbol, photo, and sensitive profile edit requests | 3. Roles: Candidate, SuperAdmin | 4. Navigation: Candidate Dashboard → My Profile tab | 5. Prerequisites: Candidate session | 6. Step-by-Step: Step 1: Open My Profile. Step 2: Verify Form 26 filing data and photo. Step 3: Edit profile fields or submit edit request for Super Admin clearance | 7. Actions: Upload candidate photo, update contact mobile, submit edit request | 8. Results: Profile updated in PostgreSQL and photo stored on Cloudinary CDN | 9. Errors: Cloudinary upload failure triggers base64 fallback | 10. Permissions: Candidate self profile | 11. Related: Candidate Approvals CRM | 12. Checklist: Form 26 verified [ ]; Symbol accurate [ ]; Photo updated [ ].',
          'TAB 9: Alerts & Notifications (`alerts`) — 1. Name: Candidate Notification Drawer | 2. Purpose: Real-time war room notifications, overdue warnings, and AI triggers | 3. Roles: Candidate, SuperAdmin | 4. Navigation: Candidate Dashboard → Click Alerts bell icon | 5. Prerequisites: Active notification feed | 6. Step-by-Step: Step 1: Click bell icon. Step 2: Review unread alerts categorized by severity. Step 3: Click action route to jump directly to affected tab. Step 4: Mark alert as read | 7. Actions: Read alerts, filter by severity, navigate to source tab | 8. Results: Unread count badge decrements | 9. Errors: None | 10. Permissions: Candidate account | 11. Related: Live Command Center | 12. Checklist: Critical alerts cleared [ ]; Overdue tasks addressed [ ].'
        ]
      },
      {
        stepNumber: 6,
        title: 'Candidate Daily Operations — From Command Center to Verified Completion (15-Step Workflow)',
        action: 'Execute the complete 15-step daily operating sequence for a nominated Candidate.',
        detail: 'Workflow Name: Candidate Daily Operations Cycle | Authorized Role: Candidate Command Principal.',
        subSteps: [
          'Step 1 (08:00 AM — Command Center Sign-in): Log in to platform; automatically routed to Candidate Command Center Dashboard (`/candidate-command`). Inspect top-level KPI counters.',
          'Step 2 (08:15 AM — Telemetry & Alerts Audit): Click Alerts bell icon. Review overnight alerts, unreviewed field submissions, and ECI statutory countdown timer.',
          'Step 3 (08:30 AM — War Room Morning Briefing): Conduct 15-minute briefing with key campaign coordinators using Live Command Center metrics.',
          'Step 4 (09:00 AM — Create Direct Candidate Mandate): Open Tasks & Assignments tab, click "+ New Candidate Task". Enter Title: "Ward 14 Door-to-Door Slip Distribution", Priority: High, Deadline: "Today 5:00 PM".',
          'Step 5 (09:15 AM — Assign Campaign Manager & Scope): Select "Rajesh Kumar (Campaign Manager)" in Assignee dropdown. Define operational scope: "Ward 14 / Booths #50-55". Click "Save & Dispatch Task".',
          'Step 6 (09:30 AM — Manager Intake in Manager Hub OS): Campaign Manager Rajesh Kumar signs in to Manager Hub OS, sees task directive, and confirms scope alignment.',
          'Step 7 (10:00 AM — Manager VMS Mission Dispatch): Manager opens Volunteer Directory (VMS), selects active volunteer Anil Sharma, and dispatches mission: "Deliver 100 voter slips in Lane 4".',
          'Step 8 (10:15 AM — Volunteer Mission Acceptance): Field Volunteer Anil Sharma logs in to Volunteer Portal on mobile web, opens My Assigned Tasks, and taps "Accept Mission".',
          'Step 9 (10:30 AM — GPS Check-in & Telemetry Stream): Volunteer arrives at Ward 14 Lane 4, taps "Start Task / GPS Check-in". Browser records arrival coordinates (Lat 26.8467, Long 80.9462). Telemetry streams on candidate map.',
          'Step 10 (01:00 PM — Candidate Live Monitoring): Candidate opens Campaign Activities tab to monitor incoming field check-ins and geotagged photos in real time.',
          'Step 11 (04:00 PM — Volunteer Submission): Volunteer finishes canvassing, opens task submission form, enters note ("92 slips delivered, 8 houses locked"), attaches geotagged photo proof, and taps "Submit Field Report".',
          'Step 12 (04:30 PM — Manager Preliminary Review): Campaign Manager receives submission alert in VMS queue, verifies voter slip count, and forwards to Candidate queue.',
          'Step 13 (05:00 PM — Candidate Final Review): Candidate opens Reports & Review tab (`review`), inspects attached photo proof, voter tally, and geotagged timestamp.',
          'Step 14 (05:15 PM — Approval Sign-off): Candidate clicks "Approve & Mark Completed". Status transitions in PostgreSQL to `Completed` (`progressPercent: 100`), and green badge displays across all dashboards.',
          'Step 15 (06:00 PM — Evening Analytics & Audit Check): Candidate opens Performance Analytics tab to confirm voter outreach stats updated in Ward 14, and logs out after evening war room sync.'
        ],
        tips: ['Where to go next: Repeat daily operating sequence each morning to maintain complete war room command.']
      },
      {
        stepNumber: 7,
        title: 'Field Operations & Voters Modules Reference Guide',
        action: 'Review summary operations for the 5 Field Operations modules.',
        detail: 'Summary reference for candidate field operations management:',
        subSteps: [
          'Preview Public Site (`public-landing`): Inspect published manifesto pledges, civic priorities, and volunteer signup widgets in mobile/desktop viewports.',
          'Action & Task Assignments (`volunteer-tasks`): Create, assign, edit, and reassign field directives with deadline and scope governance.',
          'Voter Database & Tags (`voters`): Search electoral rolls by Name or EPIC number, apply sentiment tags ("Supporter", "Swing", "Opposition"), and export watermarked voter lists.',
          'Electoral Roadmap & Timeline (`campaign-roadmap`): Track statutory ECI election deadlines, gazette notifications, silence periods, and rally milestones.',
          'Volunteer Directory (`volunteers`): Review volunteer roster, contact details, assigned booth clusters, and logged activity hours.'
        ]
      },
      {
        stepNumber: 8,
        title: 'Geospatial & Field Intelligence Modules Reference Guide',
        action: 'Review summary operations for the 4 Geospatial Intelligence modules.',
        detail: 'Summary reference for candidate geospatial intelligence:',
        subSteps: [
          'Booth Map & GIS (`constituency-intel`): High-resolution GIS mapping of polling station locations, ward boundaries, voter density, and victory margins.',
          'Volunteer GPS (`gps-tracking`): Real-time map tracking of active field volunteers transmitting location telemetry during tasks.',
          'Turnout Forecast & Canvassing (`booth-canvassing`): Algorithmic turnout projections combined with door-to-door canvassing slip distribution tallies.',
          'Electoral District Heatmap (`electoral-heatmap`): Macro choropleth visualization of voter sentiment, battleground sectors, and local civic grievance density.'
        ]
      }
    ]
  },
  {
    id: 'campaign-manager-operations',
    slug: 'campaign-manager-operations-guide',
    category: 'Campaign Manager Operations',
    title: 'Campaign Manager Operational User Manual — Field Execution & Delegation Hub',
    short_description: 'Comprehensive operational manual for Campaign Managers. Drive daily field execution, manage candidate assignments, dispatch volunteers via VMS, monitor GPS telemetry, and uphold the mandatory financial boundary.',
    roles: ['campaign_manager', 'candidate', 'super_admin'],
    order_index: 20,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'campaign-manager', label: 'Campaign Manager Hub OS' },
      { id: 'volunteer-tasks', label: 'Action & Task Assignments' },
      { id: 'volunteers', label: 'Volunteer Directory (VMS)' },
      { id: 'voters', label: 'Voter Database & Tags' },
      { id: 'constituency-intel', label: 'Booth Map & GIS' },
      { id: 'gps-tracking', label: 'Volunteer GPS' },
      { id: 'booth-canvassing', label: 'Turnout Forecast & Canvassing' },
      { id: 'electoral-heatmap', label: 'Electoral District Heatmap' },
      { id: 'field-telemetry', label: 'Field Telemetry' }
    ],
    tips: [
      'Conduct a 15-minute briefing with Sector Coordinators every morning at 7:30 AM.',
      'Ensure field volunteers have offline voter slip lists cached on their mobile devices before starting door-to-door rounds.',
      'Escalate critical blockers (police NOC delays, supply shortages) to Candidate Command immediately.'
    ],
    important_notes: [
      'MANDATORY FINANCIAL BOUNDARY: Campaign Managers CANNOT access, view, or modify Candidate financial ledgers, bank profiles, or expenditure records. Server middleware `enforceFinancialAuthority` strictly blocks financial endpoints with HTTP 403 Forbidden.',
      'Campaign Managers can only dispatch volunteers and view voter records within their assigned operational scope (Ward/Sector cluster).',
      'Assigning a task to a volunteer does not grant that volunteer managerial authority.'
    ],
    warnings: [
      'Never allow unverified campaign collateral to be distributed without official MCMC clearance.',
      'Do not attempt to bypass financial authorization controls; all access attempts are logged permanently in security audit trails.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Section A — Campaign Manager Dashboard Navigation & Permission Boundaries',
        action: 'Master the post-login navigation sequence and understand strict role boundaries.',
        detail: '1. Module Name: Campaign Manager Hub OS | 2. Purpose: Central command deck for field coordinators overseeing volunteers, booth canvassing, and daily directives | 3. Authorized Roles: Campaign Manager, Candidate, Super Admin.',
        subSteps: [
          '4. Navigation Path: Sign in → Automatically routed to Campaign Manager Hub OS (`/campaign-manager-hub`), or click "Campaign Manager Hub" in left sidebar.',
          '5. Verified Module Sequence: Tab 1: Campaign Manager Hub OS (Daily overview, active scope, team cards) → Tab 2: Action & Task Assignments (`volunteer-tasks`) → Tab 3: Volunteer Directory (VMS) (`volunteers`) → Tab 4: Voter Database & Tags (`voters`) → Tab 5: Booth Map & GIS (`constituency-intel`) → Tab 6: Volunteer GPS (`gps-tracking`) → Tab 7: Turnout Forecast & Canvassing (`booth-canvassing`) → Tab 8: Electoral District Heatmap (`electoral-heatmap`) → Tab 9: Field Telemetry (`field-telemetry`).',
          '6. Unavailable Candidate & Admin Functions: Campaign Managers CANNOT access Candidate Approvals CRM (`crm`), System Settings (`settings`), User Management (`user-management`), or Platform Manual CMS.',
          '7. MANDATORY FINANCIAL ACCESS RESTRICTION: Campaign Managers are strictly barred from accessing `/api/campaign-finance/*` and `/api/candidate-payment-profiles`. Express authorization middleware `enforceFinancialAuthority` rejects financial route requests with HTTP 403 Forbidden. Managing field operations never confers financial signing or auditing privileges.',
          '8. Multi-Tenant Scope Insulation: All database queries are automatically bounded to the manager assigned candidate and ward cluster in PostgreSQL.',
          '9. Expected Results: Clean, distraction-free operational interface focused on ground mobilization.',
          '10. Completion Checklist: Assigned scope verified in header banner [ ]; Team leads confirmed [ ]; Financial boundaries understood [ ].'
        ]
      },
      {
        stepNumber: 2,
        title: 'Section B — Receiving and Managing Candidate Assignments',
        action: 'Intake Candidate directives, manage execution, and submit completed work for review.',
        detail: '1. Module Name: Candidate Directives Intake & Execution | 2. Purpose: Receive high-level campaign tasks from Candidate, break them into field sub-tasks, monitor execution, and return verified results | 3. Authorized Roles: Campaign Manager (Assignee & Reviewer).',
        subSteps: [
          '4. Navigation Path: Campaign Manager Hub OS → Assigned Tasks tab, or Left Sidebar → "Action & Task Assignments" (`volunteer-tasks`).',
          '5. Prerequisites: Candidate has created and dispatched a task assigned to your manager profile.',
          '6. Step-by-Step Workflow: Step 1: Open Assigned Tasks board. Step 2: Inspect new task cards showing "Assigned" status badge. Step 3: Click task card to read Candidate instructions, target location, category, and deadline. Step 4: Click "Acknowledge / Start Task" (status transitions to "In Progress"). Step 5: Click "Dispatch via VMS" to create sub-missions for field volunteers. Step 6: Monitor volunteer progress logs and geotagged check-ins. Step 7: When field work is finished, compile results, attach photo proof, and click "Submit to Candidate for Review" (status transitions to "Submitted"). Step 8: If Candidate requests rework, read feedback notes, re-dispatch field team, and re-submit.',
          '7. Available Actions: Acknowledge task, dispatch volunteer missions, update progress percentage, log blocker notes, submit completion report.',
          '8. Expected Results: Task status progresses through valid lifecycle: Assigned → In Progress → Submitted → Approved / Completed.',
          '9. Validation & Error Handling: Cannot submit without adding completion summary notes. Past due tasks highlight red "Overdue" badge.',
          '10. Permissions & Restrictions: Campaign Manager cannot mark candidate tasks as permanently approved; Candidate retains final approval authority.',
          '11. Privacy & Security: Task briefs containing sensitive tactical instructions are insulated to campaign staff.',
          '12. Related Modules: Volunteer Directory (VMS) (`volunteers`), Reports & Review (`review`).',
          '13. Troubleshooting: If a task location is outside your assigned ward scope, click "Flag Scope Mismatch" to notify Candidate Command.',
          '14. Completion Checklist: Candidate directive acknowledged [ ]; Volunteer missions dispatched [ ]; Completion proof compiled [ ]; Submitted for Candidate sign-off [ ].'
        ]
      },
      {
        stepNumber: 3,
        title: 'Section C — Voter Database & Tags (Manager Scope)',
        action: 'Search and classify voters within assigned ward or sector boundaries.',
        detail: '1. Module Name: Scoped Voter Database & Tags | 2. Purpose: Access authorized ward voter lists, locate households, and update campaign contact statuses | 3. Authorized Roles: Campaign Manager.',
        subSteps: [
          '4. Navigation Path: Left Sidebar → Field Operations & Voters → Click "Voter Database & Tags" (`voters`).',
          '5. Prerequisites: Active Campaign Manager session with assigned ward/booth scope in PostgreSQL.',
          '6. Step-by-Step Workflow: Step 1: Open Voter Database & Tags. Step 2: The system automatically locks the view to your authorized ward cluster. Step 3: Search voters by Name, EPIC number, or House Number. Step 4: Filter by booth number to generate targeted door-to-door lists. Step 5: Update voter status tags following volunteer reports: "Favorable", "Undecided", "Grievance Logged", "Voter Slip Delivered". Step 6: Save tags.',
          '7. Available Actions: Search scoped voters, filter by booth, apply status tags, generate print-ready booth slip lists.',
          '8. Expected Results: Real-time update of voter contact status; automatic tally updates on ward canvassing dashboard.',
          '9. Validation & Error Handling: Attempts to query voters outside assigned ward are blocked by backend SQL filters.',
          '10. Permissions & Restrictions: Viewing and tagging permitted within scope. Bulk raw contact phone number export is strictly prohibited.',
          '11. Privacy & Security: Voter roll data must be handled in compliance with privacy laws; never disclose voter data to external commercial parties.',
          '12. Related Modules: Booth Canvassing Intelligence (`booth-canvassing`), Electoral Data Hub (`electoral-data-hub`).',
          '13. Troubleshooting: If voter search returns no results, check spelling or verify that the correct polling booth filter is selected.',
          '14. Completion Checklist: Target booth voter count verified [ ]; Status tags updated accurately [ ]; Delivery records synchronized [ ].'
        ]
      },
      {
        stepNumber: 4,
        title: 'Section D — Volunteer Directory & Volunteer Assignments',
        action: 'Onboard, organize, dispatch, and evaluate ground volunteer teams.',
        detail: '1. Module Name: Volunteer Management System (VMS) | 2. Purpose: Recruit, assign, dispatch, and coordinate ground volunteers across assigned polling booths | 3. Authorized Roles: Campaign Manager.',
        subSteps: [
          '4. Navigation Path: Campaign Manager Hub OS → Team tab, or Left Sidebar → "Volunteer Directory" (`volunteers`).',
          '5. Prerequisites: Onboarded volunteers assigned to your ward cluster.',
          '6. Step-by-Step Workflow: Step 1: Open Volunteer Directory (VMS). Step 2: Review active volunteer roster, contact details, and duty status. Step 3: Select 2 to 4 volunteers for a specific polling booth. Step 4: Click "Dispatch Volunteer Mission". Step 5: Enter mission instructions (e.g. "Distribute 80 voter slips in Lane 4"), attach digital voter roll, set deadline. Step 6: Click "Confirm & Dispatch". Step 7: Volunteers receive push notification in Volunteer Portal. Step 8: Monitor midday progress; reallocate unassigned volunteers if turnout lags.',
          '7. Available Actions: Assign booth missions, monitor live duty status, record volunteer attendance, log performance ratings.',
          '8. Expected Results: Volunteers receive instant mission alerts; mission status moves to "Assigned - Waiting Intake".',
          '9. Validation & Error Handling: Cannot assign mission to volunteer flagged "Inactive" or "Suspended".',
          '10. Permissions & Restrictions: Managers can only dispatch volunteers within their assigned ward scope.',
          '11. Privacy & Security: Protect volunteer emergency contacts and personal phone numbers.',
          '12. Related Modules: Volunteer GPS (`gps-tracking`), Field Telemetry (`field-telemetry`).',
          '13. Troubleshooting: If volunteer reports app issue, verify their registered mobile number and confirm active status.',
          '14. Completion Checklist: Volunteer team assigned to every booth [ ]; Missions dispatched with clear deadlines [ ]; Midday check-ins verified [ ].'
        ]
      },
      {
        stepNumber: 5,
        title: 'Section E — Booth Map & GIS (Field Coordination)',
        action: 'Coordinate booth-level operations, check route accessibility, and manage unmapped booths.',
        detail: '1. Module Name: Booth Map & GIS Coordination | 2. Purpose: Spatial mapping for field deployment, route planning, and booth contact tracking | 3. Authorized Roles: Campaign Manager.',
        subSteps: [
          '4. Navigation Path: Left Sidebar → Geospatial & Field Intelligence → Click "Booth Map & GIS" (`constituency-intel`).',
          '5. Prerequisites: Assigned ward boundary polygons and booth pins in PostgreSQL.',
          '6. Step-by-Step Workflow: Step 1: Open Booth Map & GIS. Step 2: Select assigned AC and Ward. Step 3: Inspect color-coded booth pins: Green (>75% reach), Yellow (40-75%), Red (<40% reach). Step 4: Click red pins to inspect voter count and identify missing contact teams. Step 5: Inspect polling station address and physical landmark details. Step 6: If coordinates are missing or incorrect, note booth serial number and submit correction request to Data Admin.',
          '7. Available Actions: Pan/zoom ward map, click booth pin for elector popup, filter by contact status, plan walking routes.',
          '8. Expected Results: High-resolution spatial view of polling station coverage across assigned ward.',
          '9. Validation & Error Handling: Booths with invalid GPS coordinates appear in amber sidebar list for manual verification.',
          '10. Permissions & Restrictions: Bounded to assigned ward; cannot edit master ECI constituency boundary polygons.',
          '11. Privacy & Security: Polling station locations are public; internal voter contact layers are restricted to campaign personnel.',
          '12. Related Modules: Volunteer GPS (`gps-tracking`), Turnout Forecast (`booth-canvassing`).',
          '13. Troubleshooting: If map fails to center on your ward, use the ward dropdown filter to re-trigger bounding-box centering.',
          '14. Completion Checklist: All assigned booths located on map [ ]; Red booths identified for surge teams [ ]; Missing coordinates logged [ ].'
        ]
      },
      {
        stepNumber: 6,
        title: 'Section F — Volunteer GPS & Field Tracking',
        action: 'Monitor live field locations, track team velocity, and verify check-in timestamps.',
        detail: '1. Module Name: Volunteer GPS Tracking | 2. Purpose: Real-time map monitoring of active field volunteers for safety and task execution verification | 3. Authorized Roles: Campaign Manager.',
        subSteps: [
          '4. Navigation Path: Left Sidebar → Geospatial & Field Intelligence → Click "Volunteer GPS" (`gps-tracking`).',
          '5. Prerequisites: Volunteers checked in to active field tasks with device location sharing enabled.',
          '6. Step-by-Step Workflow: Step 1: Open Volunteer GPS. Step 2: The map displays volunteer markers within your assigned ward. Step 3: Click a volunteer marker to inspect telemetry popup: Name, active task, latitude/longitude, battery level, accuracy radius, and last report timestamp. Step 4: Verify volunteer is within assigned lane boundary. Step 5: Identify delayed updates: green dot (<5 min fresh), amber (5-15 min delay), grey (>15 min offline). Step 6: Follow up via call if team is delayed or stationary.',
          '7. Available Actions: Live marker inspection, filter by duty status, view volunteer path history during active task.',
          '8. Expected Results: Real-time location markers updating every 60s during active field missions.',
          '9. Validation & Error Handling: A missing location indicates volunteer has not checked in or has denied location permissions; contact volunteer to assist.',
          '10. Permissions & Restrictions: Tracking is strictly restricted to active working hours and active tasks; privacy is respected when task ends.',
          '11. Privacy & Security: Volunteer location data is private campaign telemetry; never share externally.',
          '12. Related Modules: Field Telemetry (`field-telemetry`), Volunteer Management (`volunteers`).',
          '13. Troubleshooting: If a volunteer pin does not update, check mobile network connectivity and battery saver settings.',
          '14. Completion Checklist: All active canvassers visible on map [ ]; Battery warnings reviewed [ ]; Stale pins investigated [ ].'
        ]
      },
      {
        stepNumber: 7,
        title: 'Section G — Turnout Forecast & Canvassing Analytics',
        action: 'Review booth-level turnout forecasts, track slip delivery rates, and deploy surge teams.',
        detail: '1. Module Name: Booth Turnout & Canvassing Intelligence | 2. Purpose: Analyze projected turnout velocity per booth and track door-to-door voter slip distribution | 3. Authorized Roles: Campaign Manager.',
        subSteps: [
          '4. Navigation Path: Left Sidebar → Geospatial & Field Intelligence → Click "Turnout Forecast & Canvassing" (`booth-canvassing`).',
          '5. Prerequisites: Electoral roll baseline data and active canvassing survey submissions.',
          '6. Step-by-Step Workflow: Step 1: Open Turnout Forecast & Canvassing. Step 2: Select assigned ward. Step 3: Inspect booth turnout forecast cards: projected turnout percentage, historical baseline, and voter contact rate. Step 4: Compare slip distribution progress against 100% target. Step 5: Identify booths where projected turnout lags >10% behind constituency average. Step 6: Dispatch 2 additional surge canvassers to lag booths with targeted voter lists.',
          '7. Available Actions: Filter by booth risk, inspect voter sentiment tallies, trigger volunteer surge dispatch.',
          '8. Expected Results: Clear ranking of booths by mobilization priority and delivery progress.',
          '9. Validation & Error Handling: Turnout projections are algorithmic planning estimates; never report them as official results.',
          '10. Permissions & Restrictions: Data views are filtered to authorized ward cluster in PostgreSQL.',
          '11. Privacy & Security: Voter sentiment scores are aggregated at booth level; individual voting choices remain confidential.',
          '12. Related Modules: Booth Map & GIS (`constituency-intel`), Candidate Reporting (`review`).',
          '13. Troubleshooting: If slip distribution tallies show 0%, ensure volunteers tap "Mark Completed" on their slip missions.',
          '14. Completion Checklist: Lag booths identified [ ]; Surge teams dispatched [ ]; Daily slip delivery targets reviewed [ ].'
        ]
      },
      {
        stepNumber: 8,
        title: 'Section H — Electoral District Heatmap (Manager Planning)',
        action: 'Interpret macro sentiment heatmaps to optimize daily field team allocations.',
        detail: '1. Module Name: Electoral District Heatmap | 2. Purpose: Choropleth visualization of voter sentiment and battleground sectors across ward boundaries | 3. Authorized Roles: Campaign Manager, Candidate.',
        subSteps: [
          '4. Navigation Path: Left Sidebar → Geospatial & Field Intelligence → Click "Electoral District Heatmap" (`electoral-heatmap`).',
          '5. Prerequisites: Ingested boundary polygons and survey intelligence tallies.',
          '6. Step-by-Step Workflow: Step 1: Open Electoral District Heatmap. Step 2: Select "Swing Voter Density" layer. Step 3: Identify orange/amber shaded battleground sectors bordering your ward. Step 4: Review voter grievance concentrations (e.g. waterlogging, electricity outages). Step 5: Schedule localized street corner meetings in high-grievance sectors. Step 6: Brief ground canvassers on talking points matching local issues.',
          '7. Available Actions: Toggle data layers, zoom to ward sectors, inspect grievance breakdown cards.',
          '8. Expected Results: Visual spatial heat layers highlighting high-priority campaigning zones.',
          '9. Validation & Error Handling: Sectors with low sample size display warning badge; avoid over-interpreting sparse data.',
          '10. Permissions & Restrictions: View-only access within authorized campaign territory.',
          '11. Privacy & Security: Anonymized choropleth view ensures constituent privacy.',
          '12. Related Modules: Turnout Forecast (`booth-canvassing`), Candidate Reporting (`review`).',
          '13. Troubleshooting: If layer fails to render, switch layer toggle from "Support Index" to "Grievances" to force re-draw.',
          '14. Completion Checklist: High-swing sectors noted [ ]; Local issues incorporated into daily volunteer brief [ ].'
        ]
      },
      {
        stepNumber: 9,
        title: 'Section I — Candidate Reporting and Blocker Escalation',
        action: 'Submit daily operational briefings, field summaries, and urgent blocker alerts to Candidate.',
        detail: '1. Module Name: Candidate Reporting & Escalation | 2. Purpose: Structured communication channel between Campaign Manager and Candidate Command | 3. Authorized Roles: Campaign Manager (Reporter), Candidate (Recipient).',
        subSteps: [
          '4. Navigation Path: Campaign Manager Hub OS → Reports & Review tab, or active task card → Click "Escalate Blocker".',
          '5. Prerequisites: Active Campaign Manager session linked to authorized candidate.',
          '6. Step-by-Step Workflow: Step 1: Conduct evening review of all completed volunteer missions. Step 2: Compile Daily Operational Summary: total slips delivered, booths visited, grievances logged, volunteer attendance. Step 3: Open task card or daily report modal and click "Submit Daily Field Briefing". Step 4: If an urgent blocker occurs (e.g. vehicle permit rejected by police, opposition disruption, missing voter slips), click "Escalate Blocker to Candidate". Step 5: Select Blocker Category, type specific description, and click "Submit Urgent Escalation". Step 6: Candidate Command receives high-priority war room notification.',
          '7. Available Actions: Submit daily briefing, escalate operational blockers, attach field incident photos, request resource reinforcements.',
          '8. Expected Results: Briefing logs in Candidate Command feed; blocker displays high-priority red alert banner.',
          '9. Validation & Error Handling: Blocker escalation requires category and description; cannot submit blank alert.',
          '10. Permissions & Restrictions: Escalation logs permanent audit record in PostgreSQL `permissions_audit_logs`.',
          '11. Privacy & Security: Internal communications are encrypted and insulated to campaign leadership.',
          '12. Related Modules: Live Command Center (`dashboard`), Reports & Review (`review`).',
          '13. Troubleshooting: If candidate does not respond to escalation, follow up via secure war room voice channel.',
          '14. Completion Checklist: Daily field briefing submitted by 8:00 PM [ ]; All blockers documented [ ]; Audit history verified [ ].'
        ]
      }
    ]
  },
  {
    id: 'volunteer-ground-missions',
    slug: 'volunteer-ground-missions-guide',
    category: 'Volunteer Field Missions',
    title: 'Volunteer Operational User Manual — Ground Canvasser & Polling Booth Guide',
    short_description: 'Fast, practical, step-by-step operational manual for field volunteers, booth in-charges, and ground canvassers. Master task intake, GPS check-ins, voter slip distribution, and responsible field conduct.',
    roles: ['volunteer', 'campaign_manager', 'candidate', 'super_admin'],
    order_index: 30,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'dashboard', label: 'Volunteer Portal' },
      { id: 'volunteer-tasks', label: 'My Assigned Tasks' },
      { id: 'volunteer-booth', label: 'My Polling Booth' },
      { id: 'volunteer-activity', label: 'Field Activity & Check-in' },
      { id: 'volunteer-reports', label: 'Ground Reports & Issues' },
      { id: 'voters', label: 'Voter Canvassing & Status' },
      { id: 'gps-tracking', label: 'GPS Check-in' }
    ],
    tips: [
      'Wear comfortable walking shoes, carry drinking water, and keep your mobile phone fully charged.',
      'Always greet voters respectfully in the local language and highlight the candidate core commitments.',
      'Take geotagged photos of completed work (banner placement, slip handovers) for instant task verification.'
    ],
    important_notes: [
      'Voter slips must NEVER carry candidate symbols or party logos within 200 meters of the polling station on election day.',
      'Respect voter privacy: Never photograph personal ID cards, Aadhaar cards, or voter secrecy choices.',
      'GPS location telemetry is active ONLY while a task is In Progress; tracking stops automatically when you submit your report.'
    ],
    warnings: [
      'Do not engage in arguments or physical confrontation with rival political workers. Move away and report immediately to your Campaign Manager.',
      'Accepting or distributing cash, liquor, or gifts to voters is a severe criminal offense under statutory election law.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Section A — Volunteer Dashboard & Navigation',
        action: 'Understand the Volunteer Portal layout and daily 8-tab operational sequence.',
        detail: '1. Module Name: Volunteer Portal | 2. Purpose: Mobile-first operational hub for ground canvassers to manage daily tasks, polling booth info, and field reports | 3. Authorized Roles: Volunteer, Campaign Manager, Candidate.',
        subSteps: [
          '4. Navigation Path: Sign in with volunteer credentials → Automatically routed to Volunteer Portal (`/volunteer-portal`), or click "My Ground Tasks" in sidebar.',
          '5. Verified 8-Tab Operating Sequence: Tab 1: Overview (Personal metrics, active booth assignment, upcoming events) → Tab 2: My Assigned Tasks (`volunteer-tasks`) (Daily missions assigned by Campaign Manager) → Tab 3: Surveys & Polling (`surveys`) (Digital household questionnaires) → Tab 4: Campaign Events (`events`) (Rally schedule & volunteer meetings) → Tab 5: My Polling Booth (`volunteer-booth`) (Assigned booth details, address, voter slip count) → Tab 6: Field Activity & Check-in (`activity`) (GPS check-in and hours logger) → Tab 7: Ground Reports & Issues (`reports`) (Submitting completion proof & reporting blockers) → Tab 8: My Profile (`profile`) (Personal credentials, volunteer badge, emergency contact).',
          '6. Mobile-Optimized Design: Large buttons, high contrast, and low-bandwidth caching for reliable ground operation.',
          '7. Available Actions: Switch tabs, view assigned tasks, check polling station address, view emergency contact numbers.',
          '8. Expected Results: Immediate clarity on today duties and assigned polling station.',
          '9. Validation & Error Handling: If dashboard shows "No Booth Assigned", contact your Campaign Manager to link your profile to a booth.',
          '10. Permissions & Restrictions: Volunteers have focused ground-level access; administrative settings and financial modules are hidden.',
          '11. Completion Checklist: Signed in successfully [ ]; Assigned booth verified [ ]; Campaign Manager contact saved [ ].'
        ]
      },
      {
        stepNumber: 2,
        title: 'Section B — Receiving Assigned Tasks',
        action: 'Open, review, and accept daily field missions assigned by your Campaign Manager.',
        detail: '1. Module Name: Receiving Assigned Tasks | 2. Purpose: Daily mission intake for door-to-door canvassing, slip distribution, or venue setup | 3. Authorized Roles: Volunteer (Assignee).',
        subSteps: [
          '4. Navigation Path: Volunteer Portal → My Assigned Tasks tab (`volunteer-tasks`).',
          '5. Prerequisites: Campaign Manager has created and dispatched a task to your volunteer account.',
          '6. Step-by-Step Workflow: Step 1: Open My Assigned Tasks tab. Step 2: Tap on assigned task card (e.g. "Distribute 80 Voter Slips in Lane 4"). Step 3: Inspect task details: Target Location (Booth #52, Lane 4), Priority badge, Deadline (Today 4:00 PM), and special instructions. Step 4: Tap the blue "Accept Mission" button. Step 5: Task status updates to "Assigned - Accepted". Step 6: Prepare field materials (voter slips, party brochures, ID badge).',
          '7. Available Actions: Inspect instructions, accept task, view attached location map, contact task manager.',
          '8. Expected Results: Task card confirms acceptance with green indicator; deadline countdown begins.',
          '9. Validation & Error Handling: If unable to perform task due to illness or emergency, tap "Decline / Request Reassignment" with reason.',
          '10. Permissions & Restrictions: Volunteers can only accept tasks assigned to their account; cannot reassign to other volunteers.',
          '11. Privacy & Security: Task instructions must not be shared on public social media groups.',
          '12. Related Modules: My Polling Booth (`volunteer-booth`), Field Activity (`activity`).',
          '13. Troubleshooting: If task list is empty, tap "Refresh Tasks" or message your Sector Coordinator.',
          '14. Completion Checklist: Task instructions read [ ]; Location confirmed [ ]; Task accepted [ ]; Materials ready [ ].'
        ]
      },
      {
        stepNumber: 3,
        title: 'Section C — Field Execution and Task Reporting',
        action: 'Execute assigned field work, record check-in, and submit completion reports.',
        detail: '1. Module Name: Field Execution & Task Reporting | 2. Purpose: Step-by-step execution of field missions with geotagged check-in and proof submission | 3. Authorized Roles: Volunteer.',
        subSteps: [
          '4. Navigation Path: Volunteer Portal → My Assigned Tasks → Tap Task Card → Tap "Start Task / In Progress".',
          '5. Prerequisites: Arrived at the assigned polling booth or field location; mobile device location enabled.',
          '6. Step-by-Step Workflow: Step 1: Arrive at assigned location (e.g. Ward 14, Lane 4). Step 2: Open accepted task card and tap "Start Task / GPS Check-in". Browser records your arrival coordinates and timestamp; task status moves to "In Progress". Step 3: Conduct door-to-door visits: greet residents, hand over voter slips, answer questions on civic commitments. Step 4: Open Ground Reports tab or task card completion modal. Step 5: Enter field report: number of slips delivered, absent households, and major local issues noted. Step 6: Attach 1 or 2 geotagged photos of banner placement or street work. Step 7: Tap "Submit for Manager Review". Step 8: Task status updates to "Submitted" with blue badge.',
          '7. Available Actions: GPS check-in, log household feedback, take photo proof, submit completion report.',
          '8. Expected Results: Field report saved in PostgreSQL; Campaign Manager receives instant submission notification.',
          '9. Validation & Error Handling: Submitting requires entering a brief report note; photo proof is recommended for fast approval.',
          '10. Permissions & Restrictions: Submitting is a volunteer action; final approval is performed by Campaign Manager/Candidate.',
          '11. Privacy & Security: Do not photograph voters faces or private identification without consent.',
          '12. Related Modules: Volunteer GPS (`gps-tracking`), Ground Reports (`reports`).',
          '13. Troubleshooting: If photo upload fails on slow 2G/3G network, submit text summary first; photos will sync when connection improves.',
          '14. Completion Checklist: Check-in recorded at location [ ]; Canvassing completed [ ]; Slips tally entered [ ]; Report submitted [ ].'
        ]
      },
      {
        stepNumber: 4,
        title: 'Section D — Voter Database & Tags (Volunteer Boundaries)',
        action: 'Lookup voters in assigned booth, verify serial numbers, and update slip delivery status.',
        detail: '1. Module Name: Volunteer Voter Canvassing | 2. Purpose: Look up voter serial numbers in assigned booth and update slip handover records | 3. Authorized Roles: Volunteer (Assigned booth scope).',
        subSteps: [
          '4. Navigation Path: Volunteer Portal → My Polling Booth → Voter Canvassing List, or Left Sidebar → "Voter Canvassing & Status" (`voters`).',
          '5. Prerequisites: Volunteer assigned to an active polling station by Campaign Manager.',
          '6. Step-by-Step Workflow: Step 1: Open Voter Canvassing List for your assigned booth. Step 2: Search resident by Name or House Number to find their voter serial number. Step 3: Confirm resident EPIC card details match the slip. Step 4: Tap "Mark Slip Delivered" checkbox next to voter name. Step 5: If voter has shifted or is deceased, select "Mark Absent / Shifted" flag. Step 6: App saves updated delivery record.',
          '7. Available Actions: Search booth voters, view household serial number, mark slip delivered, flag shifted voter.',
          '8. Expected Results: Immediate update of slip delivery progress bar on your booth screen.',
          '9. Validation & Error Handling: Search is locked to assigned booth; cannot search voters across external booths or constituencies.',
          '10. Permissions & Restrictions: STRICT PRIVACY RULE: Volunteers MUST NOT export, photograph, copy, download, or share voter rolls with external third parties. Voter lists must be used exclusively for authorized campaign voter slip delivery.',
          '11. Privacy & Security: Protect physical voter slips from loss or rain; store in official campaign folder.',
          '12. Related Modules: My Polling Booth (`volunteer-booth`), Field Activity (`activity`).',
          '13. Troubleshooting: If a resident name is missing from the list, direct them to check the official ECI Voter Helpline App.',
          '14. Completion Checklist: Voter found by house number [ ]; Slip handed over [ ]; Delivery marked in app [ ]; Data privacy maintained [ ].'
        ]
      },
      {
        stepNumber: 5,
        title: 'Section E — Booth Map & GIS (My Polling Booth)',
        action: 'Find assigned polling station, navigate to location, and inspect lane boundaries.',
        detail: '1. Module Name: My Polling Booth & GIS | 2. Purpose: Practical location guidance to locate assigned polling booth, landmark, and surrounding lanes | 3. Authorized Roles: Volunteer.',
        subSteps: [
          '4. Navigation Path: Volunteer Portal → My Polling Booth tab (`volunteer-booth`).',
          '5. Prerequisites: Polling station assigned in volunteer profile.',
          '6. Step-by-Step Workflow: Step 1: Open My Polling Booth tab. Step 2: Inspect polling station card: Booth Number, Building Name, Designated Room Number, Street Address, and Landmark. Step 3: Tap "Navigate to Booth" to open turn-by-turn map directions. Step 4: Review assigned lane list (e.g. Lanes 1 to 5). Step 5: If physical landmark is incorrect or building is closed for renovation, tap "Report Location Defect" to alert your Manager.',
          '7. Available Actions: View booth details, launch map navigation, view assigned lanes, report landmark discrepancy.',
          '8. Expected Results: Accurate geographic directions directly to the assigned polling station.',
          '9. Validation & Error Handling: If map shows "No GPS Fix", ensure phone location services are active.',
          '10. Permissions & Restrictions: View-only geographic guidance for assigned booth area.',
          '11. Privacy & Security: Polling station addresses are public; internal lane assignments are private to campaign team.',
          '12. Related Modules: Volunteer GPS (`gps-tracking`), Field Activity (`activity`).',
          '13. Troubleshooting: If navigation route is blocked by construction, call your Sector Lead for alternative approach road.',
          '14. Completion Checklist: Polling station building located [ ]; Walking route confirmed [ ]; Assigned lanes identified [ ].'
        ]
      },
      {
        stepNumber: 6,
        title: 'Section F — Volunteer GPS & Location Permissions',
        action: 'Manage device location permissions, understand check-in telemetry, and troubleshoot errors.',
        detail: '1. Module Name: Volunteer GPS Telemetry | 2. Purpose: Understand device location permissions, point-in-time check-ins, and privacy safeguards | 3. Authorized Roles: Volunteer.',
        subSteps: [
          '4. Navigation Path: Automatic prompt when tapping "Start Task / GPS Check-in" or "Field Activity & Check-in" tab (`activity`).',
          '5. Prerequisites: Smartphone with GPS receiver and modern mobile web browser (Chrome, Safari, Firefox).',
          '6. Step-by-Step Workflow: Step 1: When tapping "Start Task", browser prompts: "Voterise wants to know your location". Step 2: Tap "Allow While Using App" (or "Allow this time"). Step 3: App captures GPS coordinates (latitude, longitude, accuracy radius in meters) and displays green badge: "GPS Check-in Verified". Step 4: During task execution, app transmits periodic telemetry (every 60s) so your manager knows your location for safety. Step 5: When you tap "Submit Report", location broadcasting STOPS immediately.',
          '7. Available Actions: Grant location access, view check-in accuracy radius, refresh GPS fix.',
          '8. Expected Results: Verified check-in timestamp saved in task log; manager map displays your active duty marker.',
          '9. Validation & Error Handling: If location is blocked: Browser displays "Location Access Blocked". To fix: Open Chrome settings → Site Settings → Location → Find Voterise → Tap "Allow" → Refresh page.',
          '10. Permissions & Restrictions: PRIVACY GUARANTEE: The app NEVER tracks volunteers when off-duty or after task submission. Tracking is strictly task-bounded.',
          '11. Privacy & Security: High-precision location data is encrypted in transit and accessible only to authorized campaign coordinators.',
          '12. Related Modules: Field Activity (`activity`), Volunteer Tasks (`volunteer-tasks`).',
          '13. Troubleshooting: If indoors with weak GPS signal, step outside near a window for 10 seconds to acquire satellite fix.',
          '14. Completion Checklist: Location permission granted [ ]; Accuracy under 15m verified [ ]; Check-in logged [ ].'
        ]
      },
      {
        stepNumber: 7,
        title: 'Section G — Canvassing and Field Updates',
        action: 'Conduct door-to-door voter interactions, record civic grievances, and log surveys.',
        detail: '1. Module Name: Canvassing & Field Updates | 2. Purpose: Record voter interactions, household sentiment, and civic infrastructure grievances | 3. Authorized Roles: Volunteer.',
        subSteps: [
          '4. Navigation Path: Volunteer Portal → Surveys & Polling tab (`surveys`), or Ground Reports tab (`reports`).',
          '5. Prerequisites: Assigned canvassing mission or civic survey form.',
          '6. Step-by-Step Workflow: Step 1: Open Surveys & Polling tab. Step 2: Tap "Start New Household Survey". Step 3: Ask standardized questions: Top local issues (Water, Roads, Sanitation, Jobs), candidate rating (1-5), and voting intention. Step 4: If resident reports broken civic infrastructure (open drain, potholed road, non-working street light), tap "Log Civic Grievance". Step 5: Take photo of broken infrastructure, enter lane name, set urgency. Step 6: Tap "Save & Sync Survey".',
          '7. Available Actions: Record survey answers, log civic grievances with photo, submit offline survey cache.',
          '8. Expected Results: Survey responses stored locally and synced to central database; grievance logged in candidate war room.',
          '9. Validation & Error Handling: All surveys require valid lane name and household number; never submit fake responses.',
          '10. Permissions & Restrictions: Canvassing records are strictly confidential; never disclose resident voting preferences.',
          '11. Privacy & Security: Do not ask for secret ballot choices; focus on civic priorities and voter slip delivery.',
          '12. Related Modules: My Polling Booth (`volunteer-booth`), Ground Reports (`reports`).',
          '13. Troubleshooting: In areas with no cell signal, app caches responses offline and displays "Cached - Pending Sync" until reconnected.',
          '14. Completion Checklist: Household surveyed respectfully [ ]; Grievances documented with photo [ ]; Records synced [ ].'
        ]
      },
      {
        stepNumber: 8,
        title: 'Section H — Task Completion and Review Lifecycle',
        action: 'Follow the strict status progression from assignment to manager approval.',
        detail: '1. Module Name: Task Status Progression & Review | 2. Purpose: Understand the 5-stage task lifecycle and distinguish submitting from manager approval | 3. Authorized Roles: Volunteer (Assignee), Campaign Manager (Reviewer).',
        subSteps: [
          '4. Navigation Path: Volunteer Portal → My Assigned Tasks (`volunteer-tasks`) → Task Card Status Badge.',
          '5. Prerequisites: Active task assigned to volunteer account.',
          '6. The 5-Stage Task Lifecycle Progression: Stage 1: Assigned (Task created by Manager, waiting volunteer check-in) → Stage 2: In Progress (Volunteer arrived at location and tapped Start Task; GPS check-in logged) → Stage 3: Submitted (Volunteer finished fieldwork, attached proof, and tapped Submit for Review) → Stage 4: Under Review (Campaign Manager is inspecting photo proof and voter slip counts) → Stage 5: Approved / Completed (Manager verified work; points credited to volunteer leaderboard).',
          '7. Handling Rework Requests: If proof is blurry or slips tally is incomplete, manager selects "Request Rework" with explanatory feedback. Status moves to "In Progress - Rework Requested". Read feedback, fix the defect, and re-submit.',
          '8. Expected Results: Clear visual status badges on your task board indicating current review progress.',
          '9. Validation & Error Handling: Volunteers CANNOT directly approve their own tasks; only Campaign Managers and Candidates can approve work.',
          '10. Permissions & Restrictions: Status transitions are enforced by PostgreSQL; stages cannot be skipped.',
          '11. Privacy & Security: Review notes are archived in campaign audit history.',
          '12. Related Modules: Volunteer Tasks (`volunteer-tasks`), Ground Reports (`reports`).',
          '13. Troubleshooting: If a task remains in "Submitted" for over 24 hours, send a gentle reminder message to your Campaign Manager.',
          '14. Completion Checklist: Task submitted with proof [ ]; Rework notes addressed if any [ ]; Green "Completed" badge confirmed [ ].'
        ]
      },
      {
        stepNumber: 9,
        title: 'Section I — Privacy, Security & Responsible Field Operations',
        action: 'Adhere to ethical campaign standards, protect credentials, and handle field emergencies.',
        detail: '1. Module Name: Field Security, Privacy & Code of Conduct | 2. Purpose: Essential behavioral, legal, and security rules for every campaign volunteer on the ground | 3. Authorized Roles: Volunteer, Field Canvasser, Booth In-Charge.',
        subSteps: [
          '4. Navigation Path: Volunteer Portal → My Profile tab (`profile`) → Review Code of Conduct & Emergency Contacts.',
          '5. Prerequisites: Active volunteer credential issued by campaign war room.',
          '6. Core Security & Privacy Protocols: Protocol 1 (Credential Security): Never share your login password, OTP tokens, or session link with anyone. Log out when using shared devices. Protocol 2 (Voter Privacy): Voter lists, phone numbers, and addresses must be protected at all times. Never photograph ID cards, export data, or share voter info on WhatsApp groups. Protocol 3 (Statutory Integrity): Never accept, transport, or distribute cash, liquor, gift coupons, or inducements. This is a severe criminal offense under the Representation of the People Act. Protocol 4 (Official Identification): Always wear your official laminated campaign volunteer badge while on duty. Protocol 5 (De-escalation): If rival workers or hostile residents provoke arguments, do not retaliate. Walk away calmly and alert your Sector Lead. Protocol 6 (Reporting Lost Devices): If you lose your phone or suspect your account is compromised, call the war room helpline immediately to revoke your active session.',
          '7. Available Actions: View emergency contact numbers, review code of conduct, call Sector Coordinator with 1 tap.',
          '8. Expected Results: Safe, lawful, disciplined, and professional campaign representation in every neighborhood.',
          '9. Validation & Error Handling: Security breaches (unauthorized data disclosure, misconduct) result in immediate credential revocation and disciplinary review.',
          '10. Permissions & Restrictions: Volunteers represent the candidate; all statutory Model Code of Conduct (MCC) rules apply.',
          '11. Related Modules: Ground Reports & Issues (`reports`), Volunteer Profile (`profile`).',
          '12. Troubleshooting: In case of physical threat or emergency, dial national emergency helpline (112) immediately, then call your Campaign Manager.',
          '13. Completion Checklist: Volunteer badge worn [ ]; Password private [ ]; Voter privacy respected [ ]; Emergency numbers saved [ ].'
        ]
      }
    ]
  },
  {
    id: 'geospatial-intelligence-guide',
    slug: 'geospatial-intelligence-guide',
    category: 'Geospatial & Field Intelligence',
    title: 'Geospatial & Field Intelligence Operations Guide',
    short_description: 'Comprehensive guide covering all 6 GIS and field intelligence modules: Booth Map & GIS, Volunteer GPS, Field Telemetry, Turnout Forecast & Canvassing, Electoral District Heatmap, and Electoral Data Hub (8-tier hierarchy).',
    roles: ['candidate', 'campaign_manager', 'survey_intel', 'super_admin', 'admin', 'party'],
    order_index: 35,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'booth-canvassing', label: 'Booth Map & GIS' },
      { id: 'gps-tracking', label: 'Volunteer GPS' },
      { id: 'field-telemetry', label: 'Field Telemetry' },
      { id: 'turnout-forecast', label: 'Turnout Forecast' },
      { id: 'district-heatmap', label: 'Electoral Heatmap' },
      { id: 'electoral-hub', label: 'Electoral Data Hub' }
    ],
    tips: [
      'Use the Electoral Data Hub hierarchy to navigate seamlessly from national boundaries down to individual polling booth voter rolls.',
      'Combine Volunteer GPS telemetry with Booth GIS maps to ensure zero unvisited voter clusters.'
    ],
    important_notes: [
      'All geographic boundaries and booth locations reflect official delimitation data and ECI polling station records.',
      'GPS location tracking active only when field workers check in to assigned tasks.'
    ],
    warnings: [
      'Do not export raw GIS shapefiles or voter contact data without prior compliance clearance from Super Admin HQ.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Module 1 — Booth Map & GIS Canvassing Visualizer',
        action: 'Inspect interactive polling station maps, boundaries, and voter density layers.',
        detail: 'Purpose: Spatial visualization of polling booths, ward boundaries, and door-to-door coverage status. Entry Point: `booth-canvassing` / Booth Map tab.',
        subSteps: [
          'Filters & Controls: Filter by AC/PC Constituency, Ward Number, Booth Status (Green: >75% contacted, Yellow: 40-75%, Red: <40%), and Sensitive Booth classification.',
          'Workflow: Select constituency → Zoom to target ward → Click booth marker → Inspect total electors, gender ratio, and assigned volunteer team.',
          'Expected Result: Map renders color-coded booth pins with expandable demographic popup cards.',
          'Limitations: Map rendering requires active web connectivity for raster tile layers.'
        ],
        tips: [
          'ILLUSTRATIVE EXAMPLE — NOT A LIVE DATABASE RECORD',
          'Sample Query: Filter Ward 14 in AC #108',
          'Visual Result: Booth #51 displays Red pin (32% voter contact); 1-click launch dispatches 2 additional canvassers.'
        ]
      },
      {
        stepNumber: 2,
        title: 'Module 2 — Volunteer GPS Live Location Dispatch',
        action: 'Monitor live spatial position of field canvassers during active missions.',
        detail: 'Purpose: Real-time location tracking of field volunteers for safety, route optimization, and check-in verification. Entry Point: `gps-tracking` / Volunteer GPS tab.',
        subSteps: [
          'Filters & Controls: Filter by Active Team, Sector Manager, On-Duty Status, and Battery Level.',
          'Workflow: Open Volunteer GPS → View live field cluster markers → Click volunteer avatar → Inspect check-in timestamp and active task route.',
          'Expected Result: Live map updates volunteer markers every 60 seconds during active task execution.',
          'Limitations: GPS accuracy depends on mobile hardware location permissions and satellite coverage.'
        ],
        tips: [
          'ILLUSTRATIVE EXAMPLE — NOT A LIVE DATABASE RECORD',
          'Sample Telemetry: Volunteer John Doe (Team Beta)',
          'Live Coordinates: Lat 18.5204, Long 73.8567 | Battery: 84% | Status: Checked-in at Booth #52',
          'Action: Manager verifies John is inside assigned lane area.'
        ]
      },
      {
        stepNumber: 3,
        title: 'Module 3 — Field Telemetry & Real-Time Check-in Feed',
        action: 'Review incoming operational check-ins, photo submissions, and grievance alerts.',
        detail: 'Purpose: Live stream of ground activity events, check-ins, voter slip handovers, and field reports. Entry Point: `field-telemetry` / Field Telemetry tab.',
        subSteps: [
          'Filters & Controls: Filter by Event Type (Check-in, Completion Proof, Grievance, Blocker), Time Range, and Urgency.',
          'Workflow: Open Telemetry Feed → Watch incoming live cards → Click card to view high-res photo proof and voter notes → Click "Verify".',
          'Expected Result: Instant audit trail of all ground operations with immutable timestamps.',
          'Limitations: Photos stored in encrypted cloud storage; thumbnail view optimized for low bandwidth.'
        ],
        tips: [
          'ILLUSTRATIVE EXAMPLE — NOT A LIVE DATABASE RECORD',
          'Sample Event Feed Card: 10:14 AM - Voter Slip Handover #452 by Canvasser Priya Sharma',
          'Verification: Photo proof verified by Campaign Manager; +10 points added to volunteer leaderboard.'
        ]
      },
      {
        stepNumber: 4,
        title: 'Module 4 — Turnout Forecast & Canvassing Analytics Engine',
        action: 'Analyze projected polling day turnout velocity and voter sentiment trends.',
        detail: 'Purpose: Predictive turnout modeling combining historical voter turnout percentages, weather forecasts, and door-to-door sentiment indices. Entry Point: `turnout-forecast` / Turnout Forecast tab.',
        subSteps: [
          'Filters & Controls: Select Polling Phase, Demographic Segment (Youth, Women, Senior Citizens), and Historical Baseline Year.',
          'Workflow: Open Turnout Forecast → Inspect projected turnout curves (e.g. 68.4% projected) → Identify low-turnout booths → Trigger mobilization alert.',
          'Expected Result: Bar charts and statistical projections highlighting booths with high undecided voter concentration.',
          'Limitations: Turnout models are algorithmic estimates for strategic planning, not official election results.'
        ],
        tips: [
          'ILLUSTRATIVE EXAMPLE — NOT A LIVE DATABASE RECORD',
          'Sample Forecast: Booth #44 projected at 54% turnout (14% below AC average)',
          'War Room Action: Deploy 2 transport coordination vans to assist senior citizens on polling morning.'
        ]
      },
      {
        stepNumber: 5,
        title: 'Module 5 — Electoral District Heatmap & Swing Visualizer',
        action: 'Inspect macro-level constituency sentiment heatmaps and swing projections.',
        detail: 'Purpose: High-level choropleth visualization of political sentiment, opposition strongholds, and battleground sectors across district boundaries. Entry Point: `district-heatmap` / Heatmap tab.',
        subSteps: [
          'Filters & Controls: Toggle Data Layer (Favorable Ratio, Undecided Ratio, Infrastructure Grievances, Campaign Ad Density).',
          'Workflow: Open District Heatmap → Select "Swing Voter Density" layer → Identify orange/yellow shaded battleground sectors → Divert candidate rally schedule.',
          'Expected Result: Color-gradient constituency map highlighting strategic priority zones.',
          'Limitations: Requires minimum sample size of 50 surveyed households per booth for statistical significance.'
        ],
        tips: [
          'ILLUSTRATIVE EXAMPLE — NOT A LIVE DATABASE RECORD',
          'Sample Heatmap Layer: Undecided Voters (>30%)',
          'Highlighted Region: Ward 9 & Ward 10 border sector',
          'Strategic Result: Candidate schedules 2 corner meetings in Ward 9 community hall.'
        ]
      },
      {
        stepNumber: 6,
        title: 'Module 6 — Electoral Data Hub & 8-Tier Database Hierarchy',
        action: 'Navigate master electoral database from national boundaries to booth voter rolls.',
        detail: 'Purpose: Complete administrative master database governing political geography, voter lists, and booth structures. Entry Point: `electoral-hub` / Electoral Data Hub tab.',
        subSteps: [
          'Master 8-Tier Administrative Hierarchy:',
          '  Tier 1: Country / Union — India',
          '  Tier 2: State / Union Territory — e.g. Maharashtra, Uttar Pradesh, Karnataka',
          '  Tier 3: Administrative District — e.g. Pune District, Lucknow District',
          '  Tier 4: Parliamentary Constituency (PC) — Lok Sabha seat (e.g. PC-33 Pune)',
          '  Tier 5: Assembly Constituency (AC) — Vidhan Sabha segment (e.g. AC-214 Pune Cantonment)',
          '  Tier 6: Municipal Ward / Zilla Parishad Zone — Local administrative ward',
          '  Tier 7: Polling Station / Booth — Designated voting location (e.g. Booth #42 St. Joseph School)',
          '  Tier 8: Verified Voter Roll — Individual ECI voter serial numbers, family records, and slip status.',
          'Workflow: Open Electoral Data Hub → Select State → Pick District → Choose PC & AC → Drill down to Ward & Booth → View Voter Roll list → Use export or search actions.',
          'Expected Result: Structured hierarchical tree view allowing seamless navigation and record verification.',
          'Limitations: Voter roll modifications restricted to authorized Data Compliance Officers under Super Admin rules.'
        ],
        tips: [
          'ILLUSTRATIVE EXAMPLE — NOT A LIVE DATABASE RECORD',
          'Sample Navigation Path: India → Maharashtra → Pune → PC-33 Pune → AC-214 Cantonment → Ward 14 → Booth #42 → Voter Serial #784 (Ramesh V. Patil)',
          'Action Result: Verify voter slip delivery status and family serial numbers.'
        ]
      }
    ]
  },
  {
    id: 'super-admin-governance',
    slug: 'super-admin-governance-guide',
    category: 'System Administration & Governance',
    title: 'Super Admin Master Governance, Security & Content Control',
    short_description: 'Platform master manual for Super Administrators. Manage multi-tenant users, approve candidate nominations, configure manual content, and monitor audit logs.',
    roles: ['super_admin'],
    order_index: 40,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'admin-dashboard', label: 'Super Admin Dashboard' },
      { id: 'user-management', label: 'User & Role Management' },
      { id: 'candidate-approvals', label: 'Candidate Approvals Queue' },
      { id: 'electoral-hub', label: 'Electoral Data Hub' },
      { id: 'user-manual', label: 'User Manual CMS' }
    ],
    tips: [
      'Perform weekly database backups before running large electoral roll data migrations.',
      'Review security audit logs daily for repeated failed logins or unauthorized route requests.',
      'Keep the User Manual up to date with new workflow features as the campaign expands.'
    ],
    important_notes: [
      'Role permissions take effect immediately across all active user JWT sessions.',
      'Deleting a constituency cascades to polling booths and voter lists; always use soft-archive when possible.'
    ],
    warnings: [
      'Never grant Super Admin privileges to external or temporary staff.',
      'Direct SQL table modifications should only be executed during scheduled maintenance windows.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Manage Users & Roles',
        action: 'Open User Management console to view, create, edit, or suspend user accounts.',
        detail: 'Control platform-wide user accounts across all roles (Super Admin, Campaign Admin, Candidate, Campaign Manager, Volunteer, Survey / Intel).',
        subSteps: [
          'Filter users by role, verification status, or candidate affiliation.',
          'Reset credentials, unlock locked accounts, or revoke compromised sessions with 1 click.',
          'Assign appropriate role badges and operational access scopes.'
        ]
      },
      {
        stepNumber: 2,
        title: 'Approve Candidates & Nomination Applications',
        action: 'Go to Candidate Approvals Queue to inspect pending candidate registrations.',
        detail: 'Verify submitted political documents, party tickets, affidavit copies, and identity credentials.',
        subSteps: [
          'Review candidate profile completeness and statutory KYC documents.',
          'Click "Approve & Activate" to grant the Candidate full command access, or "Reject with Reason" to request corrections.'
        ]
      },
      {
        stepNumber: 3,
        title: 'Configure Granular Permissions & Access Matrix',
        action: 'Navigate to System Settings & Security Matrix.',
        detail: 'Define which roles have access to specific data views, export capabilities, and AI tools.',
        subSteps: [
          'Enforce strict segregation of duties between campaign finances and field volunteer data.',
          'Restrict raw voter phone number exports to authorized Data Compliance Officers only.'
        ]
      },
      {
        stepNumber: 4,
        title: 'Manage Campaign & Team Access Boundaries',
        action: 'Review multi-tenant campaign boundaries and candidate isolation.',
        detail: 'Ensure candidates and campaign managers only view their assigned parliamentary or assembly constituencies.',
        subSteps: [
          'Verify tenant isolation rules in the database.',
          'Inspect campaign membership bindings to eliminate cross-constituency data leakage.'
        ]
      },
      {
        stepNumber: 5,
        title: 'Manage Constituencies & Administrative Master Data',
        action: 'Access Electoral Data Hub and Constituency Hierarchy tools.',
        detail: 'Import and maintain state, district, AC, PC, ward, and polling station boundaries.',
        subSteps: [
          'Upload official ECI voter lists and booth geolocation shapefiles/GeoJSON.',
          'Update booth voter counts and designated polling station addresses.'
        ]
      },
      {
        stepNumber: 6,
        title: 'Configure User Manual Content (CMS)',
        action: 'Open User Manual & Guides in CMS Admin mode to add, edit, reorder, or publish sections.',
        detail: 'Keep the platform documentation synchronized with real-world campaign requirements.',
        subSteps: [
          'Click "+ Add Section" to create new operational workflows for emerging campaign roles.',
          'Edit step-by-step instructions, add tips, warnings, sub-steps, and screenshots.',
          'Use drag-and-drop or order arrows to reorder sections by operational priority.',
          'Toggle published/unpublished status to review drafts before releasing them to field teams.'
        ]
      },
      {
        stepNumber: 7,
        title: 'Monitor System-Wide Activity & Audit Information',
        action: 'Check Automated Alert System, Realtime Telemetry, and Security Audit Logs.',
        detail: 'Monitor live system health, API response latency, and database query throughput.',
        subSteps: [
          'Review immutable security logs for sensitive data exports or role escalations.',
          'Check database sync health between web containers and PostgreSQL / Neon cloud.'
        ]
      }
    ]
  },
  {
    id: 'campaign-admin-operations',
    slug: 'campaign-admin-operations-guide',
    category: 'Campaign Administration',
    title: 'Campaign Admin — Operational User Manual',
    short_description: 'Complete operational user manual for internally provisioned Campaign Administrators. Master campaign administration, candidate coordination, Campaign Manager supervision, boundary compliance, and escalation protocols.',
    roles: ['admin', 'super_admin', 'candidate'],
    order_index: 25,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'campaign-admin', label: 'Campaign Admin Dashboard' },
      { id: 'crm', label: 'CRM & Candidate Approvals' },
      { id: 'grievances', label: 'Grievance Management' },
      { id: 'messages', label: 'Contact Messages & Outreach' },
      { id: 'financial-dashboard', label: 'Campaign Financial Ledger' }
    ],
    tips: [
      'Campaign Admin is an internally provisioned administrative role managed exclusively by Super Admin HQ.',
      'Review daily grievance resolution progress and citizen contact messages every morning at 8:30 AM.',
      'Maintain close coordination with Candidate Command and Campaign Managers without exceeding assigned campaign boundaries.',
      'Ensure all expense vouchers and financial records comply strictly with statutory campaign expenditure limits.'
    ],
    important_notes: [
      'Campaign Admin is an application-defined administrative role and NOT a statutory/legal Election Agent.',
      'Campaign Admins are provisioned exclusively by Super Admin HQ. Candidates and Campaign Managers CANNOT create, promote, or assign Campaign Admin accounts.',
      'Campaign Admins cannot create or promote other Campaign Admins or Super Admins.',
      'Campaign Admin authority is strictly scoped to the assigned campaign/constituency and does NOT confer platform-wide Super Admin privileges.'
    ],
    warnings: [
      'Do NOT attempt to access or modify campaigns, voter databases, or candidate records outside your assigned constituency scope.',
      'Do NOT share administrative security credentials or OTP tokens with field personnel or unverified third parties.',
      'Do NOT attempt to modify platform-wide system settings, global database schemas, or platform user management reserved for Super Admin.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: '1. Role Overview & Purpose',
        action: 'Understand the core mandate and structural boundaries of the Campaign Admin role.',
        detail: 'Campaign Admin is an application-defined internal administrative role established to handle non-platform campaign administration, organizational coordination, CRM oversight, and administrative reporting for an assigned campaign.',
        subSteps: [
          'Campaign Admin supports campaign administration and organizational oversight within its authorized scope.',
          'Campaign Admin is NOT a statutory or legal Election Agent under electoral law; it is a platform operational role.',
          'Campaign Admin provides administrative support to the Candidate (campaign principal) and collaborates with Campaign Managers (field execution leads).'
        ],
        tips: ['Keep administrative functions distinct from field execution tasks handled by Campaign Managers.']
      },
      {
        stepNumber: 2,
        title: '2. Provisioning & Authority Model',
        action: 'Review the hierarchical provisioning rules governing Campaign Admin access.',
        detail: 'Campaign Admin accounts are created, assigned, managed, and controlled exclusively by Super Admin HQ in accordance with platform governance requirements.',
        subSteps: [
          'Super Admin HQ alone possesses the authority to create, assign, suspend, or manage Campaign Admin accounts.',
          'Candidates CANNOT create, promote, or provision Campaign Admin accounts.',
          'Campaign Managers CANNOT create, promote, or provision Campaign Admin accounts.',
          'Campaign Admins CANNOT create, promote, or assign other Campaign Admin accounts or Super Admin accounts.'
        ],
        warnings: ['Campaign Admin credentials cannot be self-provisioned or transferred between campaigns.']
      },
      {
        stepNumber: 3,
        title: '3. Authentication, Login & Access Credentials',
        action: 'Authenticate securely using Super-Admin-issued credentials.',
        detail: 'Access the system through the official authentication modal using your verified email/username, password, and multi-factor authentication (if enabled).',
        subSteps: [
          'Navigate to the Login portal and select System Staff / Admin sign-in.',
          'Enter your Super-Admin-provisioned email and secure password.',
          'Upon successful authentication, the system validates your active JWT token and routes you to the Campaign Admin Dashboard.'
        ]
      },
      {
        stepNumber: 4,
        title: '4. Campaign Scope & Territory Assignment',
        action: 'Verify your assigned campaign, candidate, and geographical boundaries.',
        detail: 'Every Campaign Admin account is bound to a specific candidate, campaign ID, and electoral constituency (Parliamentary or Assembly segment).',
        subSteps: [
          'Inspect the active scope banner on the Campaign Admin Dashboard header.',
          'Confirm that the assigned candidate name, constituency, and election type match your official authorization.',
          'Verify that multi-tenant isolation restricts all data views exclusively to your authorized campaign territory.'
        ]
      },
      {
        stepNumber: 5,
        title: '5. Campaign Administration Responsibilities',
        action: 'Execute daily administrative, organizational, and coordination workflows.',
        detail: 'Fulfill primary administrative duties including campaign schedule management, CRM contact oversight, grievance monitoring, and administrative record-keeping.',
        subSteps: [
          'Maintain campaign organizational structure, departmental contacts, and administrative directories.',
          'Oversee administrative documentation, statutory filings preparation, and official correspondence.',
          'Track campaign milestones, administrative deadlines, and internal progress reports.'
        ]
      },
      {
        stepNumber: 6,
        title: '6. Candidate & Campaign Principal Coordination',
        action: 'Maintain continuous strategic alignment with the Candidate.',
        detail: 'Act as the administrative liaison to the Candidate, providing summary reports, schedule briefings, and administrative alerts.',
        subSteps: [
          'Provide daily morning briefings on administrative pending items, media inquiries, and civic grievances.',
          'Submit administrative documentation for Candidate review and signature where required.',
          'Ensure candidate schedule preferences and campaign priorities are reflected in central planning.'
        ]
      },
      {
        stepNumber: 7,
        title: '7. Campaign Manager & Field Coordination',
        action: 'Coordinate with Campaign Managers for seamless operational execution.',
        detail: 'Work alongside Campaign Managers (the candidate’s primary field execution delegates) to support logistics, team onboarding, and task oversight within authorized limits.',
        subSteps: [
          'Provide Campaign Managers with administrative support, volunteer list verification, and campaign collateral.',
          'Receive field progress updates and grievance escalations from Campaign Managers for administrative resolution.',
          'Maintain clear role separation: Campaign Managers handle field/booth execution while Campaign Admins handle internal administration.'
        ]
      },
      {
        stepNumber: 8,
        title: '8. Team & Volunteer Administration (Where Authorized)',
        action: 'Administer team directories and volunteer sign-ups within scope.',
        detail: 'Review incoming supporter registrations, process volunteer applications, and maintain authorized team rosters.',
        subSteps: [
          'Verify applicant contact details and credentials in the CRM onboarding queue.',
          'Approve or assign verified volunteers to Campaign Managers or sector coordinators.',
          'Maintain up-to-date volunteer directories with emergency contacts and assigned zones.'
        ]
      },
      {
        stepNumber: 9,
        title: '9. Task & Operational Oversight (Where Authorized)',
        action: 'Monitor administrative tasks and operational deliverables.',
        detail: 'Oversee administrative task assignments, track completion statuses, and ensure timely resolution of campaign operational bottlenecks.',
        subSteps: [
          'Create and assign administrative tasks to campaign staff.',
          'Review task progress, verify completion proofs, and update status indicators.',
          'Identify overdue administrative items and issue automated reminder alerts.'
        ]
      },
      {
        stepNumber: 10,
        title: '10. Geography & Booth Administration (Where Authorized)',
        action: 'Review geographical hierarchy and polling station administration.',
        detail: 'Inspect assigned electoral geography (State → District → PC → AC → Ward → Booth) and verify administrative coverage.',
        subSteps: [
          'Access the Electoral Data Hub and Booth Map to verify polling station locations.',
          'Ensure every assigned booth has designated administrative contact records.',
          'Monitor geographical coverage metrics across wards and sectors.'
        ]
      },
      {
        stepNumber: 11,
        title: '11. Voter Data, Surveys & Civic Grievance Management',
        action: 'Oversee citizen communications, survey data, and civic grievances.',
        detail: 'Process citizen inquiries from the public portal, track voter survey responses, and manage civic grievance resolution workflows.',
        subSteps: [
          'Filter citizen grievances by ward, category, and urgency level.',
          'Assign grievances to local team leads or municipal liaisons for resolution.',
          'Review incoming public contact messages and draft official responses.'
        ]
      },
      {
        stepNumber: 12,
        title: '12. Campaign Reporting & Performance Monitoring',
        action: 'Generate administrative reports and monitor campaign health metrics.',
        detail: 'Utilize central dashboards and analytics to produce comprehensive campaign progress reports for the Candidate and Super Admin.',
        subSteps: [
          'Export administrative summary reports in PDF or CSV formats.',
          'Track key operational indicators: voter contact rates, volunteer activity, grievance resolution speed.',
          'Review daily telemetry logs to ensure smooth campaign operations.'
        ]
      },
      {
        stepNumber: 13,
        title: '13. Notifications, Alerts & War Room Communications',
        action: 'Manage campaign alert feeds and real-time broadcasts.',
        detail: 'Receive and broadcast operational notifications, emergency alerts, and schedule changes across the campaign network.',
        subSteps: [
          'Monitor war-room alert feeds for high-priority operational notices.',
          'Dispatch broadcast announcements to campaign staff regarding urgent meetings or event updates.',
          'Review battery and GPS telemetry warnings from active field personnel.'
        ]
      },
      {
        stepNumber: 14,
        title: '14. Data Access & Multi-Tenant Isolation Boundaries',
        action: 'Operate strictly within authorized data access boundaries.',
        detail: 'The platform enforces rigid multi-tenant data insulation. Campaign Admins are strictly restricted to data belonging to their assigned campaign.',
        subSteps: [
          'All database queries are automatically scoped to your assigned candidate/constituency ID.',
          'Attempts to access rival candidate records or external campaigns trigger security audit flags and HTTP 403 Forbidden errors.',
          'Respect constituent privacy and handle personal contact data in compliance with security guidelines.'
        ]
      },
      {
        stepNumber: 15,
        title: '15. Financial Authority Boundaries',
        action: 'Understand implemented financial authority rules and expenditure limits.',
        detail: 'Campaign Admin possesses authorized financial oversight and expense auditing within their assigned campaign scope as permitted by the system API. Campaign Managers and field workers remain strictly barred by server authorization middleware (`enforceFinancialAuthority`) from accessing campaign expenditure ledgers.',
        subSteps: [
          'Access the Campaign Financial Dashboard to review allocated budgets and expenditure ledgers where authorized.',
          'Verify that logged expenses match statutory ECI limits and official bank vouchers.',
          'Campaign Managers and ground volunteers are automatically blocked by server authorization middleware (`enforceFinancialAuthority`) from accessing financial endpoints.'
        ],
        important_notes: ['Financial authority is restricted to authorized roles (Super Admin, Candidate, Campaign Admin). Field staff cannot access financial ledgers.']
      },
      {
        stepNumber: 16,
        title: '16. Platform Administration Boundaries',
        action: 'Recognize boundaries between Campaign Administration and Super Admin HQ.',
        detail: 'Campaign Admin is a campaign-level administrative role and does NOT possess platform-wide Super Admin authority.',
        subSteps: [
          'Campaign Admin CANNOT modify platform-wide system settings, global database schemas, or system branding.',
          'Campaign Admin CANNOT manage or alter user accounts outside their assigned campaign scope.',
          'Campaign Admin CANNOT perform global database backup/restore or edit master platform permission matrices.'
        ]
      },
      {
        stepNumber: 17,
        title: '17. Security, Audit Trails & Compliance',
        action: 'Maintain security compliance and review audit logs.',
        detail: 'All administrative actions performed by Campaign Admin are logged permanently in the PostgreSQL `permissions_audit_logs` table.',
        subSteps: [
          'Review your personal activity history in the Security & Audit tab.',
          'Ensure all administrative changes (role assignments, status updates) have documented justifications.',
          'Report any suspicious login attempts or unauthorized access notices to Super Admin HQ immediately.'
        ]
      },
      {
        stepNumber: 18,
        title: '18. Explicit Prohibitions (What Campaign Admin CANNOT Do)',
        action: 'Review explicit system restrictions and prohibited actions.',
        detail: 'To preserve platform security and legal compliance, the following actions are strictly prohibited and technically blocked by the backend:',
        subSteps: [
          'CANNOT create, promote, or assign other Campaign Admin or Super Admin accounts.',
          'CANNOT access, view, or modify data belonging to another candidate or campaign.',
          'CANNOT claim or execute statutory Election Agent legal status.',
          'CANNOT alter platform-wide system configuration or master database tables.',
          'CANNOT delegate financial signing authority to unauthorized field workers.'
        ]
      },
      {
        stepNumber: 19,
        title: '19. Common Administrative Workflows',
        action: 'Follow standardized procedures for routine administrative tasks.',
        detail: 'Execute standard workflows: Daily Morning Campaign Briefing, Grievance Intake & Assignment, Volunteer Approval, and Evening Progress Reporting.',
        subSteps: [
          'Workflow A (Grievance Resolution): Receive Grievance → Filter Ward → Assign Coordinator → Track Status → Mark Resolved.',
          'Workflow B (Contact Inquiry Handling): Review Portal Message → Triage Urgency → Draft Official Reply → Archive Message.',
          'Workflow C (Daily Reporting): Gather Team Metrics → Compile Summary → Submit Briefing to Candidate.'
        ]
      },
      {
        stepNumber: 20,
        title: '20. Troubleshooting & Access-Denied Guidance',
        action: 'Resolve common access notices and system error messages.',
        detail: 'Understand error codes and resolution steps when encountering access boundaries or network glitches.',
        subSteps: [
          'HTTP 403 (FORBIDDEN_CANDIDATE_ACCESS): You attempted to view data outside your assigned candidate scope. Return to your assigned dashboard.',
          'HTTP 401 (UNAUTHORIZED): Session expired. Re-authenticate through the sign-in modal to refresh your JWT token.',
          'Data Sync Issues: Click "Live Auto-Sync" or refresh your browser to fetch latest PostgreSQL records.'
        ]
      },
      {
        stepNumber: 21,
        title: '21. Escalation Path to Super Admin HQ',
        action: 'Escalate critical technical, security, or scope issues to Super Admin HQ.',
        detail: 'When encountering issues beyond Campaign Admin authority, utilize the official escalation protocol.',
        subSteps: [
          'Identify escalation triggers: Scope re-assignment needed, system bug, candidate candidacy change, security incident.',
          'Submit an official support request through the System Settings / Support channel or contact Super Admin HQ directly.',
          'Provide exact details: User ID, Error Code, Action attempted, and Timestamp.'
        ]
      },
      {
        stepNumber: 22,
        title: '22. Security Best Practices',
        action: 'Adhere to platform security discipline for administrative accounts.',
        detail: 'Protect campaign data integrity by following strict credential hygiene and operational security standards.',
        subSteps: [
          'Use strong, unique passwords containing uppercase, lowercase, numbers, and symbols.',
          'Log out of administrative sessions when leaving unattended devices.',
          'Never share JWT bearer tokens or session cookies across unencrypted messaging channels.'
        ]
      }
    ]
  },
  {
    id: 'party-headquarters-operations',
    slug: 'party-headquarters-operations-guide',
    category: 'Party Central Headquarters',
    title: 'Party Nomination, Manifesto & Multi-Seat Oversight',
    short_description: 'Strategic guide for Party Leaders, State General Secretaries, and Central Election Committees. Oversee statewide ticket nominations, manifesto compliance, and seat readiness.',
    roles: ['party', 'super_admin'],
    order_index: 50,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'admin-dashboard', label: 'Central War Room' },
      { id: 'constituency-intel', label: 'Statewide Seat Intelligence' },
      { id: 'electoral-hub', label: 'Party Lifecycle Hub' },
      { id: 'financial-dashboard', label: 'Statutory Expenditure Audit' }
    ],
    tips: [
      'Classify state assembly seats into A (Strongholds), B (Toss-ups/Competitive), and C (Challenger) for targeted fund distribution.',
      'Ensure all official party spokespersons use the central verified talking points updated daily at 10:00 AM.',
      'Deploy central star campaigner rally dates to competitive Tier-B constituencies 10 days before polling.'
    ],
    important_notes: [
      'Party expenditure on general party propaganda (star campaigners, state aircraft) is not debited to candidate personal limits, provided ECI guidelines are adhered to.',
      'All candidates must file official party nomination authorizations (Form A and Form B) signed by the authorized state party president.'
    ],
    warnings: [
      'Failure to lodge audited state election expenditure statements with the ECI within 75 days of assembly elections leads to party deregistration notices.',
      'Do not publish opinion polls within 48 hours before polling begins.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Oversee Multi-Constituency Candidate Nominations',
        action: 'Review the Statewide Nomination Ticket Matrix across all districts.',
        detail: 'Verify that Form A and Form B authorization letters have been correctly issued to all official nominees.',
        subSteps: [
          'Track candidate nomination scrutiny dates and withdrawal deadlines.',
          'Resolve dummy/rebel candidate challenges through central party mediation.'
        ]
      },
      {
        stepNumber: 2,
        title: 'Broadcast Official Party Manifesto & Core Narrative',
        action: 'Distribute verified party pledges and policy positions to all constituency campaign managers.',
        detail: 'Ensure uniform narrative alignment across social media, local press releases, and door-to-door literature.',
        subSteps: [
          'Publish localized manifesto annexures targeting specific regional agricultural or industrial needs.',
          'Monitor candidate messaging to prevent contradictory public statements.'
        ]
      },
      {
        stepNumber: 3,
        title: 'Supervise Statutory Campaign Expense Ceilings',
        action: 'Review central expenditure dashboards tracking candidate spending versus legal ECI limits.',
        detail: 'Enforce rigorous documentation of public meetings, sound trucks, social media ads, and digital billboards.',
        subSteps: [
          'Audit shadow expense registers maintained by ECI election observers.',
          'Issue internal compliance warnings to candidates approaching 85% of their expenditure ceiling.'
        ]
      },
      {
        stepNumber: 4,
        title: 'Track Inter-Constituency Seat Readiness Scores',
        action: 'Inspect the Statewide Battleground Heatmap to benchmark war room mobilization across constituencies.',
        detail: 'Compare voter contact percentages, booth committee formation rates, and volunteer density.',
        subSteps: [
          'Divert central logistics and digital marketing budgets to critical swing seats.',
          'Schedule high-impact roadshows for star campaigners in seats with high undecided voter segments.'
        ]
      },
      {
        stepNumber: 5,
        title: 'Coordinate Central Rally Itineraries & Star Campaigners',
        action: 'Manage the high-level VIP tour calendar and state security clearances.',
        detail: 'Synchronize helicopter landing permissions, police NOCs, and public ground bookings with local district magistrates.',
        subSteps: [
          'Broadcast live rally feeds to satellite booths across neighboring constituencies.',
          'Capture real-time crowd turnout and sentiment analytics from each rally ground.'
        ]
      }
    ]
  },
  {
    id: 'survey-intelligence-operations',
    slug: 'survey-intelligence-operations-guide',
    category: 'Survey & Electoral Intelligence',
    title: 'Surveyor, Polling & Field Intelligence Guide',
    short_description: 'Field intelligence operations manual for field pollsters, demographic analysts, and opinion survey teams. Conduct booth polling, track swing metrics, and log civic grievances.',
    roles: ['survey_intel', 'super_admin', 'candidate', 'campaign_manager'],
    order_index: 60,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'constituency-intel', label: 'Electoral Intelligence' },
      { id: 'voters', label: 'Voter Directory & Sentiment' },
      { id: 'booth-canvassing', label: 'Booth GIS Map' },
      { id: 'ai-tools', label: 'AI Sentiment Analyzer' }
    ],
    tips: [
      'Maintain random, unbiased sample selection by visiting every 5th household in a sampled lane.',
      'Record survey responses immediately on mobile device to capture accurate GPS coordinates.',
      'Never prompt or lead the voter when asking their candidate preference or key local issues.'
    ],
    important_notes: [
      'Survey data is strictly confidential and protected by end-to-end cryptographic hashing.',
      'All field surveyors must carry official survey accreditation and letter of authorization.'
    ],
    warnings: [
      'Never conduct surveys within the polling station perimeter on voting day.',
      'Falsifying survey data or entering fabricated sample responses results in immediate termination and blacklisting.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Access Assigned Sampling Plan & Booth Clusters',
        action: 'Log in to Survey & Intelligence module and download your assigned geographic cluster.',
        detail: 'Follow stratified demographic sampling instructions covering designated age brackets, gender ratios, and communities.',
        subSteps: [
          'Verify polling booth boundary and starting landmark.',
          'Review quota requirements (e.g., minimum 45 female respondents, 35 first-time voters).'
        ]
      },
      {
        stepNumber: 2,
        title: 'Conduct Standardized Voter Sentiment Interviews',
        action: 'Open the digital survey questionnaire and interview verified local residents.',
        detail: 'Record primary household voting priorities: inflation, drinking water, local jobs, roads, healthcare, and candidate leadership rating.',
        subSteps: [
          'Ask standardized un-prompted questions on top local grievances.',
          'Record voter satisfaction with current incumbent on a 1-5 rating scale.'
        ]
      },
      {
        stepNumber: 3,
        title: 'Tag Civic Grievances with GPS & Photographic Evidence',
        action: 'Use the Civic Grievance Tracker feature during survey rounds.',
        detail: 'Document broken civic infrastructure (open drains, unpaved roads, water tank outages) affecting voting behavior.',
        subSteps: [
          'Capture geotagged photo of the civic defect.',
          'Assign urgency rating (Critical, Moderate, Low) for the candidate’s local promises team.'
        ]
      },
      {
        stepNumber: 4,
        title: 'Submit Encrypted Daily Sentiment Tallies',
        action: 'Upload completed interview batches to the central analytics database.',
        detail: 'Synchronize records securely. Supports offline caching for rural areas with patchy connectivity.',
        subSteps: [
          'Review data validation warnings before final submission.',
          'Verify that all completed interviews show "Uploaded & Synced" status.'
        ]
      },
      {
        stepNumber: 5,
        title: 'Monitor Demographic Shifts & Swing Voter Projections',
        action: 'Review compiled cross-tabulated reports in the War Room intelligence dashboard.',
        detail: 'Feed synthesized community trend insights directly into the Candidate’s speechwriting and micro-targeting engine.',
        subSteps: [
          'Analyze swing shifts among undecided voter clusters over the last 14 days.',
          'Flag sudden counter-campaign rumors to the rapid-response war room team.'
        ]
      }
    ]
  }
];

/**
 * Register User Manual API Endpoints
 */
export function registerUserManualRoutes(app, db) {
  const safeQuery = async (text, params = []) => {
    try {
      if (db && typeof db.query === 'function') {
        return await db.query(text, params);
      }
    } catch (err) {
      console.warn('[UserManual DB] Query warning:', err.message);
      throw err;
    }
    return { rows: [] };
  };

  // 1. Initialize Table & Seed Canonical Data if Empty
  (async () => {
    try {
      console.log('📘 [UserManual DB] Verifying user_manual_sections table schema...');
      await safeQuery(`
        CREATE TABLE IF NOT EXISTS user_manual_sections (
          id VARCHAR(100) PRIMARY KEY,
          slug VARCHAR(150) UNIQUE NOT NULL,
          category VARCHAR(100) NOT NULL,
          title VARCHAR(255) NOT NULL,
          short_description TEXT,
          roles JSONB DEFAULT '[]'::jsonb,
          steps JSONB DEFAULT '[]'::jsonb,
          tips JSONB DEFAULT '[]'::jsonb,
          important_notes JSONB DEFAULT '[]'::jsonb,
          warnings JSONB DEFAULT '[]'::jsonb,
          image_url TEXT,
          related_modules JSONB DEFAULT '[]'::jsonb,
          order_index INTEGER DEFAULT 0,
          is_published BOOLEAN DEFAULT true,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          created_by VARCHAR(100) DEFAULT 'system',
          updated_by VARCHAR(100) DEFAULT 'system'
        );

        CREATE INDEX IF NOT EXISTS idx_user_manual_order ON user_manual_sections (order_index ASC, created_at ASC);
        CREATE INDEX IF NOT EXISTS idx_user_manual_published ON user_manual_sections (is_published);
      `);

      // Ensure canonical sections exist and are updated in user_manual_sections
      console.log('📘 [UserManual DB] Syncing canonical operational workflow sections...');
      for (const item of CANONICAL_MANUAL_SECTIONS) {
        await safeQuery(`
          INSERT INTO user_manual_sections (
            id, slug, category, title, short_description,
            roles, steps, tips, important_notes, warnings,
            image_url, related_modules, order_index, is_published,
            created_by, updated_by
          ) VALUES (
            $1, $2, $3, $4, $5,
            $6, $7, $8, $9, $10,
            $11, $12, $13, $14,
            'system_seed', 'system_seed'
          ) ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title,
            slug = EXCLUDED.slug,
            category = EXCLUDED.category,
            short_description = EXCLUDED.short_description,
            roles = EXCLUDED.roles,
            steps = EXCLUDED.steps,
            tips = EXCLUDED.tips,
            important_notes = EXCLUDED.important_notes,
            warnings = EXCLUDED.warnings,
            image_url = EXCLUDED.image_url,
            related_modules = EXCLUDED.related_modules,
            order_index = EXCLUDED.order_index,
            is_published = EXCLUDED.is_published,
            updated_at = CURRENT_TIMESTAMP
        `, [
          item.id,
          item.slug,
          item.category,
          item.title,
          item.short_description,
          JSON.stringify(item.roles),
          JSON.stringify(item.steps),
          JSON.stringify(item.tips),
          JSON.stringify(item.important_notes),
          JSON.stringify(item.warnings),
          item.image_url,
          JSON.stringify(item.related_modules),
          item.order_index,
          item.is_published
        ]);
      }
      console.log(`✅ [UserManual DB] Successfully initialized and synced ${CANONICAL_MANUAL_SECTIONS.length} operational manual sections.`);
    } catch (err) {
      console.error('❌ [UserManual DB] Initialization error:', err.message);
    }
  })();

  // --------------------------------------------------------------------------
  // GET /api/manual/sections - Fetch filtered manual sections (Requires Login)
  // --------------------------------------------------------------------------
  app.get('/api/manual/sections', requireAuth, async (req, res) => {
    try {
      const { role, search, category, include_drafts } = req.query;
      const isSuperAdmin = req.user && req.user.role === 'super_admin';

      let query = `
        SELECT 
          id, slug, category, title, short_description,
          roles, steps, tips, important_notes, warnings,
          image_url, related_modules, order_index, is_published,
          created_at, updated_at, created_by, updated_by
        FROM user_manual_sections
        WHERE 1=1
      `;
      const params = [];

      // Publication filter: Non-superadmins only ever see published sections
      if (!isSuperAdmin || include_drafts !== 'true') {
        query += ` AND is_published = true`;
      }

      // Role filter: match role in JSONB array or universal 'all'
      if (role && role !== 'all') {
        params.push(role.toLowerCase());
        query += ` AND (roles ? $${params.length} OR roles ? 'all' OR roles @> jsonb_build_array($${params.length}::text))`;
      }

      // Category filter
      if (category && category !== 'all') {
        params.push(category);
        query += ` AND category = $${params.length}`;
      }

      // Text search
      if (search && search.trim()) {
        params.push(`%${search.trim().toLowerCase()}%`);
        const pIdx = params.length;
        query += ` AND (
          LOWER(title) LIKE $${pIdx} OR
          LOWER(short_description) LIKE $${pIdx} OR
          LOWER(category) LIKE $${pIdx} OR
          LOWER(steps::text) LIKE $${pIdx} OR
          LOWER(tips::text) LIKE $${pIdx} OR
          LOWER(important_notes::text) LIKE $${pIdx}
        )`;
      }

      query += ` ORDER BY order_index ASC, created_at ASC`;

      let result;
      try {
        result = await safeQuery(query, params);
      } catch (dbErr) {
        console.warn('[UserManual API] Database query failed, using in-memory fallback:', dbErr.message);
        // In-memory fallback to canonical sections
        let filtered = [...CANONICAL_MANUAL_SECTIONS];
        if (role && role !== 'all') {
          filtered = filtered.filter(s => s.roles.includes(role) || s.roles.includes('all'));
        }
        if (category && category !== 'all') {
          filtered = filtered.filter(s => s.category === category);
        }
        if (search && search.trim()) {
          const q = search.toLowerCase();
          filtered = filtered.filter(s =>
            s.title.toLowerCase().includes(q) ||
            s.short_description.toLowerCase().includes(q) ||
            s.category.toLowerCase().includes(q) ||
            JSON.stringify(s.steps).toLowerCase().includes(q)
          );
        }
        return res.json({
          success: true,
          count: filtered.length,
          sections: filtered,
          source: 'in-memory-fallback'
        });
      }

      res.json({
        success: true,
        count: result.rows.length,
        sections: result.rows,
        source: 'database'
      });
    } catch (err) {
      console.error('[UserManual API] Error listing sections:', err);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve user manual sections: ' + err.message
      });
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/manual/sections/:id - Fetch single manual section (Requires Login)
  // --------------------------------------------------------------------------
  app.get('/api/manual/sections/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const result = await safeQuery(`
        SELECT * FROM user_manual_sections WHERE id = $1 OR slug = $1 LIMIT 1
      `, [id]);

      if (!result.rows || result.rows.length === 0) {
        // Check canonical
        const fallback = CANONICAL_MANUAL_SECTIONS.find(s => s.id === id || s.slug === id);
        if (fallback) {
          return res.json({ success: true, section: fallback, source: 'in-memory-fallback' });
        }
        return res.status(404).json({ success: false, error: 'User manual section not found' });
      }

      res.json({ success: true, section: result.rows[0], source: 'database' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/manual/sections/export/pdf - Export All Accessible Manuals as PDF
  // --------------------------------------------------------------------------
  app.get(['/api/manual/sections/export/pdf', '/api/user-manuals/export/pdf'], requireAuth, async (req, res) => {
    try {
      const { role } = req.query;
      const userRole = req.user?.role || 'public';
      const isSuperAdmin = userRole === 'super_admin';

      const targetRole = (role && isSuperAdmin) ? role : userRole;

      let sections = [];
      let query = `SELECT * FROM user_manual_sections WHERE 1=1`;
      const params = [];

      if (!isSuperAdmin) {
        query += ` AND is_published = true`;
      }

      if (targetRole && targetRole !== 'all' && !isSuperAdmin) {
        params.push(targetRole.toLowerCase());
        query += ` AND (roles ? $${params.length} OR roles ? 'all' OR roles @> jsonb_build_array($${params.length}::text))`;
      } else if (role && role !== 'all') {
        params.push(role.toLowerCase());
        query += ` AND (roles ? $${params.length} OR roles ? 'all' OR roles @> jsonb_build_array($${params.length}::text))`;
      }

      query += ` ORDER BY order_index ASC, created_at ASC`;

      try {
        const result = await safeQuery(query, params);
        sections = result.rows || [];
      } catch (dbErr) {
        console.warn('[UserManual PDF Export] DB query failed, using in-memory fallback:', dbErr.message);
        sections = [...CANONICAL_MANUAL_SECTIONS];
        if (!isSuperAdmin) {
          sections = sections.filter(s => s.is_published && (s.roles.includes('all') || s.roles.includes(userRole)));
        }
      }

      if (sections.length === 0) {
        return res.status(404).json({ success: false, error: 'No accessible user manual sections found for PDF export.' });
      }

      buildAllManualsPdf(sections, targetRole, res);
    } catch (err) {
      console.error('[UserManual PDF Export API] Error:', err);
      if (!res.headersSent) {
        res.status(500).json({ success: false, error: 'Failed to generate combined PDF: ' + err.message });
      }
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/manual/sections/:id/pdf - Export Single Manual as PDF
  // --------------------------------------------------------------------------
  app.get(['/api/manual/sections/:id/pdf', '/api/user-manuals/:id/pdf'], requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const userRole = req.user?.role || 'public';
      const isSuperAdmin = userRole === 'super_admin';

      let section = null;
      const result = await safeQuery(`
        SELECT * FROM user_manual_sections WHERE id = $1 OR slug = $1 LIMIT 1
      `, [id]);

      if (result.rows && result.rows.length > 0) {
        section = result.rows[0];
      } else {
        section = CANONICAL_MANUAL_SECTIONS.find(s => s.id === id || s.slug === id);
      }

      if (!section) {
        return res.status(404).json({ success: false, error: 'User manual section not found' });
      }

      if (!isSuperAdmin && section.is_published === false) {
        return res.status(403).json({ success: false, error: 'Forbidden: Section is an unpublished draft.' });
      }

      const sectionRoles = Array.isArray(section.roles) ? section.roles : [];
      const hasAccess = isSuperAdmin ||
        sectionRoles.includes('all') ||
        sectionRoles.includes(userRole.toLowerCase());

      if (!hasAccess) {
        return res.status(403).json({ success: false, error: 'Forbidden: Your role does not have access to export this manual section.' });
      }

      buildSingleManualPdf(section, res);
    } catch (err) {
      console.error('[UserManual PDF API] Error generating PDF:', err);
      if (!res.headersSent) {
        res.status(500).json({ success: false, error: 'Failed to generate PDF: ' + err.message });
      }
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/manual/sections - Create New Manual Section (Super Admin / Admin)
  // --------------------------------------------------------------------------
  app.post('/api/manual/sections', requireAuth, async (req, res) => {
    try {
      const userRole = req.user?.role;
      if (userRole !== 'super_admin' && userRole !== 'admin') {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Only Super Administrators can create user manual sections.'
        });
      }

      const {
        title,
        category,
        short_description,
        roles = ['candidate', 'campaign_manager', 'volunteer'],
        steps = [],
        tips = [],
        important_notes = [],
        warnings = [],
        image_url = '',
        related_modules = [],
        order_index = 0,
        is_published = true
      } = req.body;

      if (!title || !category) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed: title and category are required.'
        });
      }

      const baseSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      const uniqueSuffix = Date.now().toString(36).slice(-4);
      const id = req.body.id || `manual-${baseSlug}-${uniqueSuffix}`;
      const slug = req.body.slug || `${baseSlug}-${uniqueSuffix}`;
      const userIdentifier = req.user?.email || req.user?.userId || 'admin';

      const insertResult = await safeQuery(`
        INSERT INTO user_manual_sections (
          id, slug, category, title, short_description,
          roles, steps, tips, important_notes, warnings,
          image_url, related_modules, order_index, is_published,
          created_by, updated_by
        ) VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9, $10,
          $11, $12, $13, $14,
          $15, $15
        ) RETURNING *
      `, [
        id,
        slug,
        category,
        title,
        short_description || '',
        JSON.stringify(Array.isArray(roles) ? roles : [roles]),
        JSON.stringify(Array.isArray(steps) ? steps : []),
        JSON.stringify(Array.isArray(tips) ? tips : []),
        JSON.stringify(Array.isArray(important_notes) ? important_notes : []),
        JSON.stringify(Array.isArray(warnings) ? warnings : []),
        image_url || null,
        JSON.stringify(Array.isArray(related_modules) ? related_modules : []),
        Number(order_index) || 0,
        Boolean(is_published),
        userIdentifier
      ]);

      res.status(201).json({
        success: true,
        message: 'Manual section created successfully.',
        section: insertResult.rows[0]
      });
    } catch (err) {
      console.error('[UserManual API] Error creating section:', err);
      res.status(500).json({ success: false, error: 'Failed to create section: ' + err.message });
    }
  });

  // --------------------------------------------------------------------------
  // PUT /api/manual/sections/:id - Update Section (Super Admin / Admin)
  // --------------------------------------------------------------------------
  app.put('/api/manual/sections/:id', requireAuth, async (req, res) => {
    try {
      const userRole = req.user?.role;
      if (userRole !== 'super_admin' && userRole !== 'admin') {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Only Super Administrators can modify user manual sections.'
        });
      }

      const { id } = req.params;
      const {
        title,
        category,
        short_description,
        roles,
        steps,
        tips,
        important_notes,
        warnings,
        image_url,
        related_modules,
        order_index,
        is_published,
        slug
      } = req.body;

      const userIdentifier = req.user?.email || req.user?.userId || 'admin';

      const updateResult = await safeQuery(`
        UPDATE user_manual_sections
        SET
          title = COALESCE($1, title),
          category = COALESCE($2, category),
          short_description = COALESCE($3, short_description),
          roles = CASE WHEN $4::jsonb IS NOT NULL THEN $4::jsonb ELSE roles END,
          steps = CASE WHEN $5::jsonb IS NOT NULL THEN $5::jsonb ELSE steps END,
          tips = CASE WHEN $6::jsonb IS NOT NULL THEN $6::jsonb ELSE tips END,
          important_notes = CASE WHEN $7::jsonb IS NOT NULL THEN $7::jsonb ELSE important_notes END,
          warnings = CASE WHEN $8::jsonb IS NOT NULL THEN $8::jsonb ELSE warnings END,
          image_url = CASE WHEN $9::text IS NOT NULL THEN $9::text ELSE image_url END,
          related_modules = CASE WHEN $10::jsonb IS NOT NULL THEN $10::jsonb ELSE related_modules END,
          order_index = CASE WHEN $11::int IS NOT NULL THEN $11::int ELSE order_index END,
          is_published = CASE WHEN $12::boolean IS NOT NULL THEN $12::boolean ELSE is_published END,
          slug = COALESCE($13, slug),
          updated_at = CURRENT_TIMESTAMP,
          updated_by = $14
        WHERE id = $15
        RETURNING *
      `, [
        title !== undefined ? title : null,
        category !== undefined ? category : null,
        short_description !== undefined ? short_description : null,
        roles !== undefined ? JSON.stringify(roles) : null,
        steps !== undefined ? JSON.stringify(steps) : null,
        tips !== undefined ? JSON.stringify(tips) : null,
        important_notes !== undefined ? JSON.stringify(important_notes) : null,
        warnings !== undefined ? JSON.stringify(warnings) : null,
        image_url !== undefined ? image_url : null,
        related_modules !== undefined ? JSON.stringify(related_modules) : null,
        order_index !== undefined ? Number(order_index) : null,
        is_published !== undefined ? Boolean(is_published) : null,
        slug !== undefined ? slug : null,
        userIdentifier,
        id
      ]);

      if (!updateResult.rows || updateResult.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'User manual section not found' });
      }

      res.json({
        success: true,
        message: 'Manual section updated successfully.',
        section: updateResult.rows[0]
      });
    } catch (err) {
      console.error('[UserManual API] Error updating section:', err);
      res.status(500).json({ success: false, error: 'Failed to update section: ' + err.message });
    }
  });

  // --------------------------------------------------------------------------
  // DELETE /api/manual/sections/:id - Delete Section (Super Admin / Admin)
  // --------------------------------------------------------------------------
  app.delete('/api/manual/sections/:id', requireAuth, async (req, res) => {
    try {
      const userRole = req.user?.role;
      if (userRole !== 'super_admin' && userRole !== 'admin') {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Only Super Administrators can delete user manual sections.'
        });
      }

      const { id } = req.params;
      const deleteResult = await safeQuery(`
        DELETE FROM user_manual_sections WHERE id = $1 RETURNING id, title
      `, [id]);

      if (!deleteResult.rows || deleteResult.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Section not found or already removed.' });
      }

      res.json({
        success: true,
        message: `Manual section "${deleteResult.rows[0].title}" removed successfully.`
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/manual/reorder - Batch Reorder Sections (Super Admin)
  // --------------------------------------------------------------------------
  app.post('/api/manual/reorder', requireAuth, async (req, res) => {
    try {
      const userRole = req.user?.role;
      if (userRole !== 'super_admin' && userRole !== 'admin') {
        return res.status(403).json({ success: false, error: 'Forbidden: Super Admin required' });
      }

      const { items } = req.body; // Array of { id, order_index }
      if (!Array.isArray(items)) {
        return res.status(400).json({ success: false, error: 'items array is required' });
      }

      for (const item of items) {
        if (item.id && typeof item.order_index === 'number') {
          await safeQuery(`
            UPDATE user_manual_sections SET order_index = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2
          `, [item.order_index, item.id]);
        }
      }

      res.json({ success: true, message: 'Sections reordered successfully.' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/manual/toggle-publish/:id - Toggle Section Visibility (Super Admin)
  // --------------------------------------------------------------------------
  app.post('/api/manual/toggle-publish/:id', requireAuth, async (req, res) => {
    try {
      const userRole = req.user?.role;
      if (userRole !== 'super_admin' && userRole !== 'admin') {
        return res.status(403).json({ success: false, error: 'Forbidden: Super Admin required' });
      }

      const { id } = req.params;
      const result = await safeQuery(`
        UPDATE user_manual_sections
        SET is_published = NOT is_published, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING id, title, is_published
      `, [id]);

      if (!result.rows || result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Section not found' });
      }

      res.json({
        success: true,
        message: `Section "${result.rows[0].title}" is now ${result.rows[0].is_published ? 'Published' : 'Unpublished (Draft)'}.`,
        section: result.rows[0]
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/manual/reset-defaults - Re-seed Canonical Sections (Super Admin)
  // --------------------------------------------------------------------------
  app.post('/api/manual/reset-defaults', requireAuth, async (req, res) => {
    try {
      const userRole = req.user?.role;
      if (userRole !== 'super_admin' && userRole !== 'admin') {
        return res.status(403).json({ success: false, error: 'Forbidden: Super Admin required' });
      }

      for (const item of CANONICAL_MANUAL_SECTIONS) {
        await safeQuery(`
          INSERT INTO user_manual_sections (
            id, slug, category, title, short_description,
            roles, steps, tips, important_notes, warnings,
            image_url, related_modules, order_index, is_published,
            created_by, updated_by
          ) VALUES (
            $1, $2, $3, $4, $5,
            $6, $7, $8, $9, $10,
            $11, $12, $13, $14,
            'system_reset', 'system_reset'
          ) ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title,
            category = EXCLUDED.category,
            short_description = EXCLUDED.short_description,
            roles = EXCLUDED.roles,
            steps = EXCLUDED.steps,
            tips = EXCLUDED.tips,
            important_notes = EXCLUDED.important_notes,
            warnings = EXCLUDED.warnings,
            image_url = EXCLUDED.image_url,
            related_modules = EXCLUDED.related_modules,
            order_index = EXCLUDED.order_index,
            is_published = EXCLUDED.is_published,
            updated_at = CURRENT_TIMESTAMP
        `, [
          item.id,
          item.slug,
          item.category,
          item.title,
          item.short_description,
          JSON.stringify(item.roles),
          JSON.stringify(item.steps),
          JSON.stringify(item.tips),
          JSON.stringify(item.important_notes),
          JSON.stringify(item.warnings),
          item.image_url,
          JSON.stringify(item.related_modules),
          item.order_index,
          item.is_published
        ]);
      }

      res.json({
        success: true,
        message: 'Canonical user manual operational sections restored and updated.'
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
}
