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
    id: 'candidate-operations',
    slug: 'candidate-operations-guide',
    category: 'Candidate Command & Delegation',
    title: 'Candidate Setup, Onboarding & Constituency Command',
    short_description: 'Complete end-to-end operational guide for Nominated Candidates. Master onboarding, constituency boundaries, campaign manager appointment, task delegation, and war room monitoring.',
    roles: ['candidate', 'super_admin', 'party'],
    order_index: 10,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'candidate-dashboard', label: 'Candidate Dashboard' },
      { id: 'candidate-tasks', label: 'Candidate Tasks' },
      { id: 'candidate-managers', label: 'Campaign Managers' },
      { id: 'candidate-team', label: 'My Campaign Team' },
      { id: 'constituency-intel', label: 'Constituency Intel' }
    ],
    tips: [
      'Appoint your Campaign Manager before delegating ground tasks so they can oversee daily execution.',
      'Pin high-priority tasks (e.g., nomination affidavit filing and rally permissions) as P1 Urgent.',
      'Review daily voter reach metrics every evening at 8:00 PM to adjust next-day door-to-door priorities.'
    ],
    important_notes: [
      'All campaign expenses logged under tasks must map to statutory ECI limits and bank vouchers.',
      'Only team members officially approved in Candidate Approvals can be granted booth supervisor rights.'
    ],
    warnings: [
      'Do not delegate financial bank authorization passwords to field personnel. Retain signing authority.',
      'Filing deadlines for ECI affidavits are statutory and cannot be extended under any circumstance.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Complete Candidate Profile & Onboarding',
        action: 'Navigate to Candidate Profile Tab and submit required political and statutory details.',
        detail: 'Enter verified legal name, party affiliation, symbol, high-resolution photo, asset/liability affidavits, and criminal antecedents disclosure as mandated by ECI Form 26.',
        subSteps: [
          'Verify legal name spelling matches electoral roll and Aadhaar/Voter ID exactly.',
          'Upload official party symbol PNG with transparent background.',
          'Attach scanned statutory affidavit (Form 26) certified by a First Class Judicial Magistrate or Notary.',
          'Save and submit for Super Admin / Party Headquarters approval.'
        ],
        tips: ['Use a clean white-background portrait for booth slips and social cards.']
      },
      {
        stepNumber: 2,
        title: 'View Assigned Constituency & Geographical Demographics',
        action: 'Open Constituency Intel Module to inspect boundaries, polling booths, and voter numbers.',
        detail: 'Familiarize yourself with Parliamentary (PC) and Assembly (AC) geographical bounds, total registered electors, historical victory margins, and sensitive booth classifications.',
        subSteps: [
          'Filter by your assigned Parliamentary or Assembly Constituency.',
          'Review booth-level demographic distribution (youth voter percentage, gender ratio).',
          'Identify top 20 "Battleground/Swing" booths that determined the outcome in the previous election.'
        ],
        tips: ['Export the booth GIS summary to PDF for your war room strategy wall.']
      },
      {
        stepNumber: 3,
        title: 'Appoint & Assign Campaign Manager',
        action: 'Go to "Campaign Managers" tab inside Candidate Command and click "+ Assign Manager".',
        detail: 'Grant strategic operational leadership to your designated chief of staff or war room director.',
        subSteps: [
          'Select a registered user from the team directory or invite via verified mobile/email.',
          'Set operational scope (Entire Constituency or specific Zonal Assembly segment).',
          'Grant permission to approve ground volunteer tasks and dispatch campaign vehicles.'
        ],
        warnings: ['Only appoint verified individuals trusted with strategic campaign assets.']
      },
      {
        stepNumber: 4,
        title: 'Add and Manage Campaign Team Members',
        action: 'Navigate to "My Team" tab and onboard key functional department heads.',
        detail: 'Structure your campaign hierarchy into Legal, Media/PR, Field Canvassing, Booth In-Charges, and Logistics coordinators.',
        subSteps: [
          'Click "+ Add Team Member" and choose their functional designation.',
          'Assign ward or booth clusters to avoid overlapping jurisdictions.',
          'Distribute digital voter ID verification credentials to field coordinators.'
        ]
      },
      {
        stepNumber: 5,
        title: 'Create Candidate Tasks',
        action: 'Open Candidate Tasks management board and click "+ New Candidate Task".',
        detail: 'Define actionable missions: ground mobilization, public rally prep, voter slip delivery, or influencer outreach.',
        subSteps: [
          'Enter descriptive Task Title and concise briefing of expected ground deliverables.',
          'Attach location or booth numbers where the activity must occur.'
        ]
      },
      {
        stepNumber: 6,
        title: 'Assign Tasks to Authorized Team Members',
        action: 'Select eligible assignees from your verified team roster dropdown.',
        detail: 'Map assignments directly to the Campaign Manager or designated sector in-charge.',
        subSteps: [
          'Search team member by name, designation, or booth sector.',
          'Enable instant notification dispatch via SMS / Push notification.'
        ]
      },
      {
        stepNumber: 7,
        title: 'Set Priority, Category, Deadline & Status',
        action: 'Configure task metadata for clear visibility across all war room screens.',
        detail: 'Select Priority (P1 Urgent, High, Medium, Low), Operational Category (Field Canvassing, Legal, Media, Booth Slip, Rallies), and Hard Deadline.',
        subSteps: [
          'Set a realistic completion deadline with date and time picker.',
          'Mark statutory compliance tasks (e.g., loudspeaker permissions) as P1 Urgent.'
        ]
      },
      {
        stepNumber: 8,
        title: 'Monitor Task Progress in Real Time',
        action: 'Review Kanban and List views to track progress percentage and field updates.',
        detail: 'Inspect live status: Backlog → Assigned → In Progress → Review Pending → Verified Complete.',
        subSteps: [
          'Filter tasks by assignee, category, or urgency.',
          'Review attached photo proofs and geo-tagged timestamps submitted by field teams.'
        ]
      },
      {
        stepNumber: 9,
        title: 'Review Volunteer & Team Performance',
        action: 'Open Volunteer Roster & Performance Analytics dashboard.',
        detail: 'Evaluate door-to-door canvassing velocity, voter slips distributed, and citizen feedback collected per volunteer.',
        subSteps: [
          'Identify top-performing booth workers for daily recognition.',
          'Identify sluggish sectors where additional volunteer reinforcements are required.'
        ]
      },
      {
        stepNumber: 10,
        title: 'Monitor Constituency, Booth & Campaign Progress',
        action: 'Switch to Live Constituency Telemetry & Booth Heatmap view.',
        detail: 'Track booth-wise voter contact percentage, projected voter turnout, and opposition activity reports.',
        subSteps: [
          'Check color-coded booth indicators (Green: >75% contacted, Yellow: 40-75%, Red: <40%).',
          'Deploy mobile sound vans to areas lagging behind schedule.'
        ]
      },
      {
        stepNumber: 11,
        title: 'Review Campaign Intelligence & Advisory Reports',
        action: 'Consult the AI Tools Hub & Electoral Intelligence briefs.',
        detail: 'Read algorithmic voter sentiment summaries, swing issue trends, and opposition counter-strategy recommendations.',
        subSteps: [
          'Review daily civic grievance trends (water supply, road repairs, youth employment).',
          'Incorporate key local messaging points into upcoming speeches.'
        ]
      },
      {
        stepNumber: 12,
        title: 'Track Completed, Pending & Overdue Work',
        action: 'Check the Campaign Deadlines & Overdue Tasks alerts panel.',
        detail: 'Ensure zero tasks breach their statutory or operational delivery dates.',
        subSteps: [
          'Receive daily automated morning briefing of pending items.',
          'Use 1-click reassign to transfer delayed tasks to active coordinators.'
        ]
      }
    ]
  },
  {
    id: 'campaign-manager-operations',
    slug: 'campaign-manager-operations-guide',
    category: 'Campaign Manager Operations',
    title: 'Campaign Manager Field Execution & Resource Hub',
    short_description: 'Standard operating manual for Campaign Managers. Drive daily field execution, volunteer dispatch, booth coordination, and urgent issue escalation.',
    roles: ['campaign_manager', 'candidate', 'super_admin'],
    order_index: 20,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'campaign-manager-hub', label: 'Campaign Manager Hub OS' },
      { id: 'tasks', label: 'Task Management Board' },
      { id: 'volunteers', label: 'Volunteer Directory' },
      { id: 'booth-canvassing', label: 'Booth Canvassing Map' }
    ],
    tips: [
      'Conduct a 15-minute standup call with Sector Coordinators every morning at 7:30 AM.',
      'Ensure all volunteers have offline voter slip lists pre-cached on their mobile devices.',
      'Escalate any police or election authority disputes immediately to the Legal In-Charge.'
    ],
    important_notes: [
      'Campaign vehicles require official ECI permits displayed visibly on windshields.',
      'Volunteers must carry official laminated campaign ID badges during all field activity.'
    ],
    warnings: [
      'Never allow unverified promotional materials to be distributed without Media Certification & Monitoring Committee (MCMC) clearance.',
      'Silence period (48 hours before close of poll) strictly prohibits public rallies and loud campaigns.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Open Assigned Campaign Dashboard',
        action: 'Log in and enter the Campaign Manager Hub OS.',
        detail: 'Review the day’s headline objectives, weather forecast, VIP visits, and priority voter outreach targets.',
        subSteps: [
          'Verify that the active campaign matches your assigned AC/PC constituency.',
          'Review the Candidate’s daily priority instructions and broadcast announcements.'
        ]
      },
      {
        stepNumber: 2,
        title: 'View Assigned Constituency & Operational Areas',
        action: 'Open the Sector & Booth Allocation Map.',
        detail: 'Inspect your assigned geographic sectors, high-density wards, and critical polling stations.',
        subSteps: [
          'Group polling booths into manageable clusters of 5-10 booths per sector supervisor.',
          'Identify remote or historically low-turnout booths requiring special transport arrangements.'
        ]
      },
      {
        stepNumber: 3,
        title: 'Add Authorized Team Members Where Permitted',
        action: 'Access Team Management within permitted scope.',
        detail: 'Onboard sector leads, booth in-charges, and student volunteers.',
        subSteps: [
          'Verify mobile numbers and national ID of new volunteers before onboarding.',
          'Assign them to their native booth where they have organic social influence.'
        ]
      },
      {
        stepNumber: 4,
        title: 'Assign Tasks to Eligible Team Members',
        action: 'Distribute daily canvassing assignments and logistical tasks.',
        detail: 'Ensure every active volunteer has clear, measurable targets for the day (e.g., 60 households visited).',
        subSteps: [
          'Attach digital voter lists and scripted conversation points to the task.',
          'Assign backup team members for critical tasks.'
        ]
      },
      {
        stepNumber: 5,
        title: 'Monitor Task Status & Field Execution',
        action: 'Track live progress on the central Kanban board.',
        detail: 'Observe tasks moving in real time as field teams submit door-knocking updates.',
        subSteps: [
          'Verify submitted geo-locations and field check-in times.',
          'Approve or request revisions on completed task verification reports.'
        ]
      },
      {
        stepNumber: 6,
        title: 'Update Progress & Dynamically Reallocate Resources',
        action: 'Adjust field deployment based on midday turnout velocity.',
        detail: 'Move surplus canvassers from completed sectors to areas falling behind schedule.',
        subSteps: [
          'Update task completion percentages.',
          'Add operational notes summarizing midday field status.'
        ]
      },
      {
        stepNumber: 7,
        title: 'Coordinate Ground Volunteers',
        action: 'Use the Volunteer Live Dispatch & GPS telemetry feed.',
        detail: 'Ensure volunteer welfare, drinking water supply, campaign literature replenishments, and safety.',
        subSteps: [
          'Broadcast instant announcements regarding rally route changes.',
          'Track active volunteers checking in from assigned polling stations.'
        ]
      },
      {
        stepNumber: 8,
        title: 'Review Team Performance & Field Output',
        action: 'Inspect end-of-day reports in the Analytics tab.',
        detail: 'Quantify total households contacted, voter slips delivered, and grievances logged.',
        subSteps: [
          'Conduct evening debrief with sector heads.',
          'Log field observations for the Candidate’s evening strategic review.'
        ]
      },
      {
        stepNumber: 9,
        title: 'Escalate Pending & Urgent Tasks',
        action: 'Use the 1-Click Escalation Trigger for critical bottlenecks.',
        detail: 'Directly alert the Candidate and Super Admin if statutory clearances or funding allocations stall.',
        subSteps: [
          'Tag task with "Escalated" status and state the exact blocking dependency.',
          'Notify the War Room Director immediately via urgent alert channel.'
        ]
      }
    ]
  },
  {
    id: 'volunteer-ground-missions',
    slug: 'volunteer-ground-missions-guide',
    category: 'Volunteer Field Missions',
    title: 'Ground Canvasser & Polling Booth Guide',
    short_description: 'Fast, practical manual for field volunteers, booth in-charges, and ground canvassers. Step-by-step guidance on tasks, voter slips, and field notes.',
    roles: ['volunteer', 'campaign_manager', 'candidate', 'super_admin'],
    order_index: 30,
    is_published: true,
    image_url: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=80',
    related_modules: [
      { id: 'volunteer-portal', label: 'Volunteer Portal' },
      { id: 'volunteer-tasks', label: 'My Assigned Tasks' },
      { id: 'volunteer-booth', label: 'My Polling Booth' },
      { id: 'volunteer-reports', label: 'Ground Reports' }
    ],
    tips: [
      'Wear comfortable walking shoes and keep your mobile phone fully charged.',
      'Always greet voters respectfully in the local language and state the candidate’s key civic commitments.',
      'Take geotagged photos of banner installations or public gatherings for easy task verification.'
    ],
    important_notes: [
      'Voter slips must not carry candidate symbols or party logos within 200 meters of the polling station on election day.',
      'Respect voter privacy; never photograph personal identification documents or voting choices.'
    ],
    warnings: [
      'Do not engage in arguments or physical confrontation with rival political workers. Walk away and inform your Sector Lead.',
      'Accepting or distributing cash, liquor, or gifts is a severe criminal offense under the Representation of the People Act.'
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'View Assigned Campaign & Team',
        action: 'Log in to the Volunteer Portal to view your assigned booth and sector supervisor.',
        detail: 'Confirm your active campaign constituency, designated polling station number, and team head contact.',
        subSteps: [
          'Verify your assigned polling station name and address.',
          'Save your Sector In-Charge’s phone number for emergency contact.'
        ]
      },
      {
        stepNumber: 2,
        title: 'View Assigned Tasks',
        action: 'Open "My Tasks" to see today’s list of field assignments.',
        detail: 'Review tasks assigned to you: e.g., "Distribute 80 voter slips in Ward 12, Lane 4", "Put up candidate posters at Community Center".',
        subSteps: [
          'Sort tasks by priority or due time.',
          'Check task deadline and required supplies before leaving home.'
        ]
      },
      {
        stepNumber: 3,
        title: 'Open Task Details & Instructions',
        action: 'Tap on any task card to expand full field instructions.',
        detail: 'Read specific street addresses, target family head names, and talking points.',
        subSteps: [
          'Read the campaign talking points tailored to this neighborhood.',
          'Check if specific grievances were previously reported at this address.'
        ]
      },
      {
        stepNumber: 4,
        title: 'Update Task Status to "In Progress"',
        action: 'Click "Start Task / In Progress" when you arrive on site.',
        detail: 'Informs your Campaign Manager that work has begun on the ground.',
        subSteps: [
          'Enable GPS location permissions so your field check-in is logged.',
          'Begin door-to-door visits systematically lane by lane.'
        ]
      },
      {
        stepNumber: 5,
        title: 'Add Progress Notes & Citizen Feedback',
        action: 'Record household responses and civic issues directly in the task form.',
        detail: 'Log whether the family is favorable, neutral, or undecided, and note any municipal requests (drinking water, streetlights, sanitation).',
        subSteps: [
          'Mark voter slip as handed over or family absent.',
          'Type quick notes: e.g., "Resident requested pension follow-up; very receptive to candidate".'
        ]
      },
      {
        stepNumber: 6,
        title: 'Complete Assigned Activity & Submit Proof',
        action: 'Tap "Mark Completed" and attach optional photo evidence.',
        detail: 'Upload a photo showing distributed slips, wall writing, or community meeting.',
        subSteps: [
          'Take a clear photo through the app camera or upload from gallery.',
          'Click Submit for instant review by your Campaign Manager.'
        ]
      },
      {
        stepNumber: 7,
        title: 'Review Pending & Completed Tasks',
        action: 'Check your personal completion tally and daily points leaderboard.',
        detail: 'Track your daily accomplishments, volunteer badges earned, and outstanding tasks for tomorrow.',
        subSteps: [
          'Check that all tasks for the day show a green "Completed" badge.',
          'Sync offline data before closing the app.'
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
