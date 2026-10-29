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
    id: 'candidate-operations',
    slug: 'candidate-operations-guide',
    category: 'Candidate Command & Delegation',
    title: 'Candidate Operational User Manual — Command, Field & Geospatial Operations',
    short_description: 'Authoritative operational manual for Nominated Candidates. Master the 5 Field Operations & Voters modules, 4 Geospatial & Field Intelligence modules, task delegation lifecycle, and the role-based module access matrix.',
    roles: ['candidate', 'super_admin', 'party'],
    order_index: 10,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'dashboard', label: 'Live Command Center' },
      { id: 'public-landing', label: 'Preview Public Site' },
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
      'The Candidate retains primary ownership of the campaign war room, task approvals, and legal filings.',
      'Check Live Command Center at 8:00 AM daily for overnight telemetry, alerts, and pending task approvals.',
      'Always use verified electoral roll records; never fabricate voter identities or demographic data.'
    ],
    important_notes: [
      'Delegating tasks to a Campaign Manager does NOT grant that manager system-level administrative or financial permissions.',
      'All voter roll data is scoped strictly to the Candidate authorized constituency in PostgreSQL.',
      'Opening the public preview is read-only and does not automatically publish changes.'
    ],
    warnings: [
      'Do not delegate banking or financial signing authority to field personnel. Retain signing authority.',
      'Statutory ECI nomination deadlines and silence period restrictions are legally binding and cannot be extended.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Master Role-Based Module Access Matrix',
        action: 'Review the verified operational access boundaries across all campaign modules.',
        detail: 'The platform enforces strict role-based access control (RBAC) across Candidate, Campaign Manager, and Volunteer roles:',
        subSteps: [
          'Preview Public Site (`public-landing`): Candidate = Full View & Context | Campaign Manager = View & Field Reference | Volunteer = View & Share Public Link.',
          'Action & Task Assignments (`volunteer-tasks`): Candidate = Create, Assign, Monitor, Review, Approve, Delete (Full Task Owner) | Campaign Manager = Receive, Delegate (via VMS), Update Status, Review Volunteer Submissions | Volunteer = View Assigned, Accept, Start, Submit Completion Proof.',
          'Voter Database & Tags (`voters`): Candidate = Full Search, View, Filter, Tag, Export Summary (Constituency Scope) | Campaign Manager = Search, View, Filter, Tag Status (Assigned Ward/Sector Scope) | Volunteer = View Assigned Booth List, Search by Name/EPIC, Update Delivery Tag (No Export).',
          'Electoral Roadmap & Timeline (`campaign-roadmap`): Candidate = Full View, Milestone Tracking, Statutory Deadline Alerts | Campaign Manager = View Milestones, Schedule Field Readiness | Volunteer = View Public/Campaign Milestones & Rally Calendar.',
          'Volunteer Directory (`volunteers`): Candidate = Full View Roster, Manager Links, Hours Tally, Team Deployment | Campaign Manager = View Scoped Volunteers, Onboard, Assign Tasks, Track Attendance | Volunteer = View Self Profile, Log Activity Hours, View Team Lead Contact.',
          'Booth Map & GIS (`constituency-intel`): Candidate = Full Hierarchy Navigation (AC/PC/Ward/Booth), Demographic Layers, Swing Booth Intel | Campaign Manager = Ward & Booth Level Map, Contact Coverage Pins, Route Coordination | Volunteer = View Assigned Polling Station, Address Landmark, Lane Map.',
          'Volunteer GPS (`gps-tracking`): Candidate = View Real-Time Field Telemetry & Check-in Feed (Constituency Scope) | Campaign Manager = View Live Volunteer Coordinates & Check-in Pins (Ward Scope) | Volunteer = Transmit GPS Check-in & Task Telemetry (Self Only; No Map of Others).',
          'Turnout Forecast & Canvassing (`booth-canvassing`): Candidate = Full Algorithmic Forecast Analytics, Historical Comparisons, Turnout Velocity | Campaign Manager = View Booth Forecasts, Log Canvassing Summaries, Trigger Surge Teams | Volunteer = Record Canvassing Feedback Notes & Household Grievances (No Macro Forecast Engine).',
          'Electoral District Heatmap (`electoral-heatmap`): Candidate = Macro Choropleth Sentiment, Battleground Zones, Victory Margin Overlays | Campaign Manager = View Sector Sentiment & Swing Density for Field Planning | Volunteer = No Access (Restricted to Field Level Dashboards).'
        ],
        tips: ['Use this matrix as the authoritative operational baseline for all campaign team delegation.']
      },
      {
        stepNumber: 2,
        title: 'Section A1 — Preview Public Site (public-landing)',
        action: 'Inspect the public-facing campaign portal from the candidate perspective.',
        detail: '1. Module Name: Preview Public Site | 2. Purpose: Verify published candidate branding, manifesto pledges, and citizen contact forms before voters access them | 3. Authorized Roles: Candidate, Campaign Manager, Volunteer, Public.',
        subSteps: [
          '4. Navigation Path: Left Navigation Sidebar → Field Operations & Voters → Click "Preview Public Site" (`public-landing`).',
          '5. Prerequisites: Candidate account approved and assigned to an active constituency.',
          '6. Step-by-Step Workflow: Step 1: Click "Preview Public Site". Step 2: Verify candidate banner, slogan, photo, and official party symbol. Step 3: Review public manifesto highlights and civic priority commitments. Step 4: Test citizen grievance submission form and volunteer sign-up widgets. Step 5: Check social media links and war room helpline numbers.',
          '7. Available Actions: Browse public pages, toggle responsive mobile/desktop view, copy public shareable URL.',
          '8. Expected Results: Renders high-fidelity public landing page matching current database configurations.',
          '9. Validation & Error Handling: If photo or symbol is missing, alert displays placeholder; update in My Profile (`candidate-profile`).',
          '10. Permissions & Restrictions: Read-only preview. Opening preview does NOT publish edits or modify live data.',
          '11. Privacy & Security: Public portal does not expose internal volunteer numbers, private voter records, or financial ledgers.',
          '12. Related Modules: Candidate Profile (`candidate-profile`), Public Pages CMS (`public-pages-cms`).',
          '13. Troubleshooting: If domain displays 404 or outdated bio, clear browser cache and verify Candidate Approval status in CRM.',
          '14. Completion Checklist: Profile photo verified [ ]; Party symbol matches ECI allotment [ ]; Manifesto commitments accurate [ ]; Share link tested [ ].'
        ]
      },
      {
        stepNumber: 3,
        title: 'Section A2 — Action & Task Assignments (volunteer-tasks)',
        action: 'Execute end-to-end task creation, manager delegation, and review governance.',
        detail: '1. Module Name: Action & Task Assignments | 2. Purpose: Central directive hub for creating field tasks, assigning Campaign Managers, and approving completed work | 3. Authorized Roles: Candidate (Owner), Campaign Manager (Assignee/Delegator).',
        subSteps: [
          '4. Navigation Path: Left Sidebar → Field Operations & Voters → "Action & Task Assignments" (`volunteer-tasks`), or Candidate Dashboard → Tasks & Assignments tab.',
          '5. Prerequisites: At least one active Campaign Manager appointed in Campaign Team (`candidate-managers`).',
          '6. Step-by-Step Workflow: Step 1: Open Tasks & Assignments board. Step 2: Click the blue "+ New Candidate Task" button. Step 3: Enter Task Title (e.g. "Door-to-Door Slip Distribution"), Detailed Description, Category, Target Ward/Booth location, and Deadline. Step 4: Select Assignee from eligible Campaign Managers dropdown. Step 5: Set Priority (P1 Urgent, High, Medium, Low). Step 6: Click "Save & Dispatch Task". Step 7: Manager receives task in Campaign Manager Hub OS. Step 8: When work is submitted, inspect photo proof and notes. Step 9: Click "Approve & Mark Completed" or "Request Rework".',
          '7. Available Actions: Create task, edit task fields, reassign overdue tasks, inspect submitted proofs, approve/reject submissions.',
          '8. Expected Results: Task record saved in PostgreSQL `tasks` table with initial status `assigned`; visible in Manager task queue.',
          '9. Validation & Error Handling: Title and Assignee are required. Past due dates trigger validation error.',
          '10. Permissions & Restrictions: Candidate owns the task-review workflow. Assigning a task does NOT grant the manager administrative rights.',
          '11. Privacy & Security: Task directives and attachments are insulated to authorized campaign personnel.',
          '12. Related Modules: Live Command Center (`dashboard`), Campaign Team (`candidate-team`), Reports & Review (`review`).',
          '13. Troubleshooting: If manager does not see task, verify that their account status is "Active" and operational scope matches target ward.',
          '14. Completion Checklist: Task created with clear instructions [ ]; Eligible manager assigned [ ]; Deadline configured [ ]; Review protocol followed [ ].'
        ]
      },
      {
        stepNumber: 4,
        title: 'Section A3 — Voter Database & Tags (voters)',
        action: 'Search, filter, inspect, and classify constituency voter records lawfully.',
        detail: '1. Module Name: Voter Database & Tags | 2. Purpose: Authorized constituency electoral roll search, demographic filtering, and campaign status tagging | 3. Authorized Roles: Candidate (Constituency scope), Campaign Manager (Ward scope).',
        subSteps: [
          '4. Navigation Path: Left Sidebar → Field Operations & Voters → Click "Voter Database & Tags" (`voters`).',
          '5. Prerequisites: Official electoral rolls imported into PostgreSQL for the assigned constituency.',
          '6. Step-by-Step Workflow: Step 1: Open Voter Database & Tags module. Step 2: Use search bar to search by Voter Name, EPIC (Voter ID) number, or Relative Name. Step 3: Apply cascading filters (Ward, Polling Booth, Gender, Age Bracket). Step 4: Click any voter row to open Voter Details drawer showing household clustering. Step 5: Apply permitted campaign tags: "Supporter", "Swing / Undecided", "Opposition Leaning", "Voter Slip Handed Over", "Senior Citizen / PwD". Step 6: Click "Save Tags".',
          '7. Available Actions: Search voter roll, filter by geography/demographics, apply status tags, export voter slip summary.',
          '8. Expected Results: Filtered voter list updates instantly with pagination; status tag changes persist in PostgreSQL.',
          '9. Validation & Error Handling: Search requires minimum 2 characters. Invalid EPIC formats trigger format warning.',
          '10. Permissions & Restrictions: Candidate access is strictly insulated to authorized constituency. Mass raw phone number export is restricted to Compliance Officers.',
          '11. Privacy & Security: Voter information is confidential. Users MUST NOT fabricate voter identities, EPIC numbers, or demographic data.',
          '12. Related Modules: Booth Map & GIS (`constituency-intel`), Roll Ingestion Center (`electoral-import`).',
          '13. Troubleshooting: If zero voters appear, verify that official rolls have been ingested for the selected Assembly/Parliamentary seat.',
          '14. Completion Checklist: Search functional [ ]; Filters narrow results [ ]; Status tags update accurately [ ]; Privacy rules adhered to [ ].'
        ]
      },
      {
        stepNumber: 5,
        title: 'Section A4 — Electoral Roadmap & Timeline (campaign-roadmap)',
        action: 'Track statutory election milestones, legal deadlines, and campaign events.',
        detail: '1. Module Name: Electoral Roadmap & Timeline | 2. Purpose: Master calendar tracking statutory ECI election deadlines, rally dates, and campaign milestones | 3. Authorized Roles: Candidate, Campaign Manager, Volunteer (View-only).',
        subSteps: [
          '4. Navigation Path: Left Sidebar → Field Operations & Voters → Click "Electoral Roadmap & Timeline" (`campaign-roadmap`).',
          '5. Prerequisites: Election schedule parameters configured for the candidate state and election type.',
          '6. Step-by-Step Workflow: Step 1: Open Electoral Roadmap & Timeline. Step 2: Inspect statutory timeline phases: Gazette Notification, Nomination Scrutiny, Withdrawal, Campaign Phase, Silence Period (48h before poll), Polling Day, Counting Day. Step 3: Review countdown timer to Polling Day. Step 4: Coordinate milestone readiness with Campaign Managers. Step 5: Identify milestones flagged with red "Critical / Imminent" alert tags.',
          '7. Available Actions: View timeline phases, filter by category (Statutory / Legal, Field Campaign, Media), export schedule.',
          '8. Expected Results: Interactive chronological timeline highlighting current phase and upcoming statutory deadlines.',
          '9. Validation & Error Handling: Milestones automatically highlight overdue status if deadlines lapse without sign-off.',
          '10. Permissions & Restrictions: Candidate has full milestone tracking visibility; statutory election dates are governed by ECI notifications and cannot be manually overridden.',
          '11. Privacy & Security: Internal campaign rally dates are restricted to authenticated campaign staff.',
          '12. Related Modules: Live Command Center (`dashboard`), Campaign Activities (`campaign`).',
          '13. Troubleshooting: If election date does not match official gazette, contact Super Admin HQ to update the election cycle master data.',
          '14. Completion Checklist: Nomination scrutiny date verified [ ]; Silence period noted [ ]; Manager assignments synchronized [ ].'
        ]
      },
      {
        stepNumber: 6,
        title: 'Section A5 — Volunteer Directory (volunteers)',
        action: 'Review ground team capacity, manager assignments, and volunteer deployment.',
        detail: '1. Module Name: Volunteer Directory | 2. Purpose: Central roster of verified campaign volunteers, contact details, assigned wards, and logged hours | 3. Authorized Roles: Candidate, Campaign Manager, Volunteer (Self view).',
        subSteps: [
          '4. Navigation Path: Left Sidebar → Field Operations & Voters → Click "Volunteer Directory" (`volunteers`).',
          '5. Prerequisites: Volunteer onboarding registrations processed through CRM or public portal.',
          '6. Step-by-Step Workflow: Step 1: Open Volunteer Directory. Step 2: Filter volunteers by Ward, Status (Active, On-Duty, Inactive), or Assigned Manager. Step 3: Click volunteer profile card to review contact mobile, skills, emergency contact, and total field hours. Step 4: Verify that each volunteer is linked to an authorized Campaign Manager. Step 5: Review active mission load across wards.',
          '7. Available Actions: Search directory, filter by ward/skill, view volunteer profile card, export team contact sheet.',
          '8. Expected Results: Comprehensive volunteer cards displaying real-time duty status, assigned booth cluster, and activity points.',
          '9. Validation & Error Handling: Unverified volunteers display yellow "Pending Verification" badge until approved in CRM.',
          '10. Permissions & Restrictions: Managing volunteer operations does NOT grant volunteers administrative system permissions. Candidate retains oversight.',
          '11. Privacy & Security: Volunteer personal phone numbers and home addresses must be protected; never share across unverified third parties.',
          '12. Related Modules: Campaign Team (`candidate-team`), Volunteer GPS (`gps-tracking`), Action & Task Assignments (`volunteer-tasks`).',
          '13. Troubleshooting: If an approved volunteer does not appear, ensure their constituency binding matches your candidate account.',
          '14. Completion Checklist: Active volunteer count verified [ ]; Ward coverage balanced [ ]; Emergency contacts logged [ ].'
        ]
      },
      {
        stepNumber: 7,
        title: 'Section B1 — Booth Map & GIS (constituency-intel)',
        action: 'Navigate spatial booth intelligence, ward boundaries, and voter coverage maps.',
        detail: '1. Module Name: Booth Map & GIS | 2. Purpose: High-resolution GIS mapping of polling stations, ward polygons, voter density, and historical victory margins | 3. Authorized Roles: Candidate, Campaign Manager, Survey / Intel.',
        subSteps: [
          '4. Navigation Path: Left Sidebar → Geospatial & Field Intelligence → Click "Booth Map & GIS" (`constituency-intel`).',
          '5. Prerequisites: Constituency GIS shapefiles and polling station geolocation coordinates in PostgreSQL.',
          '6. Step-by-Step Workflow: Step 1: Open Booth Map & GIS. Step 2: Use cascading geography selector: State → Administrative District → Parliamentary Constituency (PC) → Assembly Constituency (AC) → Ward. Step 3: Zoom into target ward. Step 4: Inspect color-coded booth markers: Green (>75% voter contact), Yellow (40-75%), Red (<40% contact or sensitive booth). Step 5: Click any booth pin to view total electors, male/female ratio, polling station address, and assigned volunteer lead. Step 6: Identify unmapped booths and coordinate ground coordinate updates.',
          '7. Available Actions: Spatial zoom/pan, toggle boundary layers, filter by contact coverage percentage, click booth popup for elector stats.',
          '8. Expected Results: Interactive map visualizes full 8-tier hierarchy down to individual polling booths with verified data.',
          '9. Validation & Error Handling: If coordinates are missing, booth displays amber "Unmapped GPS" pin in the unassigned sidebar queue.',
          '10. Permissions & Restrictions: Geography must follow database-backed records. Candidate cannot view rival constituencies.',
          '11. Privacy & Security: High-precision GIS shapefiles and booth lists are encrypted; export requires Super Admin compliance clearance.',
          '12. Related Modules: Electoral Data Hub (`electoral-data-hub`), Turnout Forecast & Canvassing (`booth-canvassing`).',
          '13. Troubleshooting: If map tiles fail to load, check internet connection; fallback tabular booth view remains accessible.',
          '14. Completion Checklist: Ward boundaries verified [ ]; Red coverage booths flagged [ ]; Assigned booth volunteers checked [ ].'
        ]
      },
      {
        stepNumber: 8,
        title: 'Section B2 — Volunteer GPS (gps-tracking)',
        action: 'Monitor live field team positions, check-in telemetry, and route safety.',
        detail: '1. Module Name: Volunteer GPS | 2. Purpose: Real-time map monitoring of field workers during active task execution | 3. Authorized Roles: Candidate (Constituency scope), Campaign Manager (Ward scope).',
        subSteps: [
          '4. Navigation Path: Left Sidebar → Geospatial & Field Intelligence → Click "Volunteer GPS" (`gps-tracking`).',
          '5. Prerequisites: Field volunteers signed in with browser/device location permissions granted and an active task in "In Progress" status.',
          '6. Step-by-Step Workflow: Step 1: Open Volunteer GPS. Step 2: View live field map showing active volunteer markers. Step 3: Click any volunteer pin to inspect telemetry card: Name, active task title, latitude/longitude, battery level, accuracy radius, and last report timestamp. Step 4: Filter by Ward or Team Lead. Step 5: Verify that field workers are operating within their assigned booth boundaries. Step 6: Follow up on stale timestamps (>30 min delay).',
          '7. Available Actions: Live marker clustering, filter by active duty, click volunteer card to view telemetry metrics.',
          '8. Expected Results: Map displays live locations updating every 60s while tasks are in progress.',
          '9. Validation & Error Handling: Distinguish missing GPS from offline worker: "Offline" = volunteer off-duty; "Location Disabled" = task active but GPS permission denied.',
          '10. Permissions & Restrictions: Tracking is NOT continuous 24/7 surveillance. Telemetry broadcasts ONLY during active `in_progress` tasks and terminates upon submission.',
          '11. Privacy & Security: Volunteer location data is confidential and encrypted; access restricted to authorized war room leads.',
          '12. Related Modules: Field Telemetry (`field-telemetry`), Action & Task Assignments (`volunteer-tasks`).',
          '13. Troubleshooting: If a volunteer pin is missing, instruct volunteer to open browser settings, grant location access, and tap "Start Task".',
          '14. Completion Checklist: Active field teams visible [ ]; Telemetry freshness checked [ ]; Device battery levels monitored [ ].'
        ]
      },
      {
        stepNumber: 9,
        title: 'Section B3 — Turnout Forecast & Canvassing (booth-canvassing)',
        action: 'Analyze projected polling day voter turnout velocity and canvassing depth.',
        detail: '1. Module Name: Turnout Forecast & Canvassing | 2. Purpose: Predictive modeling of voter turnout percentages combined with real-time door-to-door canvassing metrics | 3. Authorized Roles: Candidate, Campaign Manager.',
        subSteps: [
          '4. Navigation Path: Left Sidebar → Geospatial & Field Intelligence → Click "Turnout Forecast & Canvassing" (`booth-canvassing`).',
          '5. Prerequisites: Historical constituency turnout baselines and active door-to-door survey data in PostgreSQL.',
          '6. Step-by-Step Workflow: Step 1: Open Turnout Forecast & Canvassing module. Step 2: Select polling phase, baseline election year, and target ward. Step 3: Inspect projected turnout percentage curve (e.g. 66.8% estimated) across demographic segments. Step 4: Identify low-turnout booths projected to underperform AC averages. Step 5: Review door-to-door canvassing tallies (Slips delivered, households contacted). Step 6: Trigger mobilization directives for lagging booths.',
          '7. Available Actions: Toggle demographic projection curves (Youth, Women, Senior Citizens), filter by booth risk, export forecast summary.',
          '8. Expected Results: Visual chart projections highlighting high-undecided voter booths requiring campaign intervention.',
          '9. Validation & Error Handling: Distinguish forecasts from verified turnout: Forecasts are algorithmic estimates for strategic planning, NOT certified ECI election results.',
          '10. Permissions & Restrictions: Candidate views full constituency predictive analytics; unauthorized public dissemination of proprietary forecasts is prohibited.',
          '11. Privacy & Security: Predictive indices are proprietary campaign intelligence protected by database encryption.',
          '12. Related Modules: Electoral District Heatmap (`electoral-heatmap`), Booth Map & GIS (`constituency-intel`).',
          '13. Troubleshooting: If forecast displays "Insufficient Sample Data", ensure field teams have recorded at least 50 household canvassing logs per booth.',
          '14. Completion Checklist: Low-turnout booths identified [ ]; Canvassing coverage verified [ ]; Additional canvassers deployed [ ].'
        ]
      },
      {
        stepNumber: 10,
        title: 'Section B4 — Electoral District Heatmap (electoral-heatmap)',
        action: 'Inspect macro-level constituency sentiment heatmaps and battleground sectors.',
        detail: '1. Module Name: Electoral District Heatmap | 2. Purpose: Choropleth visualization of voter sentiment, opposition strongholds, and swing voter density across district boundaries | 3. Authorized Roles: Candidate, Campaign Manager, Survey / Intel.',
        subSteps: [
          '4. Navigation Path: Left Sidebar → Geospatial & Field Intelligence → Click "Electoral District Heatmap" (`electoral-heatmap`).',
          '5. Prerequisites: Electoral boundary GeoJSON polygons and sentiment survey tallies.',
          '6. Step-by-Step Workflow: Step 1: Open Electoral District Heatmap. Step 2: Select Data Layer: "Support Index", "Swing Voter Concentration", "Civic Grievance Density", or "Rally Coverage". Step 3: Interpret color gradient: Dark Green (Strong Favorable >60%), Amber (Toss-Up / Battleground 45-55%), Red (Opposition Lead / Low Outreach <45%). Step 4: Click any ward polygon to inspect drill-down metrics: total electors, verified voter contacts, top local issues. Step 5: Use insights to plan candidate rally routes.',
          '7. Available Actions: Layer toggle, choropleth opacity adjustment, ward polygon click drill-down, PDF heatmap export.',
          '8. Expected Results: Clear spatial visualization of strategic priority zones across the entire constituency.',
          '9. Validation & Error Handling: Unsurveyed sectors display neutral crosshatch pattern; never misinterpret empty data as zero support.',
          '10. Permissions & Restrictions: Restricted to Candidate, Campaign Manager, and authorized Campaign Admins; inaccessible to general volunteers.',
          '11. Privacy & Security: Aggregated at ward/sector level to preserve individual voter confidentiality.',
          '12. Related Modules: Turnout Forecast (`booth-canvassing`), Booth Map & GIS (`constituency-intel`).',
          '13. Troubleshooting: If boundaries fail to highlight, ensure browser WebGL / hardware acceleration is enabled.',
          '14. Completion Checklist: Battleground sectors identified [ ]; Rally schedule aligned with swing wards [ ]; Campaign van routes mapped [ ].'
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
