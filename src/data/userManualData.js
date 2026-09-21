/**
 * Structured Documentation Database for Interactive User Manual
 * Dynamically tailored by module, user role, and designation.
 */

export const DESIGNATION_MAP = {
  super_admin: {
    title: 'Platform Super Administrator',
    badge: 'Super Admin',
    badgeColor: 'purple',
    scope: 'Multi-Constituency / National Platform Scope',
    mandate: 'Total system governance, master delegation, security auditing, and cross-campaign oversight.'
  },
  admin: {
    title: 'Central Campaign Administrator / War Room Director',
    badge: 'Campaign Admin',
    badgeColor: 'blue',
    scope: 'Parliamentary / Assembly Constituency War Room',
    mandate: 'Strategic timeline planning, statutory budget enforcement, event scheduling, and central dispatch.'
  },
  campaign_manager: {
    title: 'Campaign Manager / Ground Operations Director',
    badge: 'Campaign Manager',
    badgeColor: 'indigo',
    scope: 'Assigned Territorial Wards & Booths',
    mandate: 'Territory supervision, volunteer task dispatching, ground verification, and voter outreach completion.'
  },
  candidate: {
    title: 'Nominated Candidate / Political Principal',
    badge: 'Candidate',
    badgeColor: 'emerald',
    scope: 'Constituency Electoral Command',
    mandate: 'Strategic delegation, campaign oversight, voter turnout tracking, and public engagement.'
  },
  volunteer: {
    title: 'Ground Canvasser / Booth Worker / Field Volunteer',
    badge: 'Volunteer',
    badgeColor: 'amber',
    scope: 'Assigned Polling Booth / Ward Cluster',
    mandate: 'Door-to-door canvassing, voter slip distribution, survey collection, and real-time ground telemetry.'
  },
  public: {
    title: 'Public Visitor / Citizen / Media Observer',
    badge: 'Public',
    badgeColor: 'slate',
    scope: 'Public Information Portal',
    mandate: 'Viewing campaign manifestos, candidate biography, public press releases, and volunteering.'
  }
};

export const MODULE_DOCUMENTATION = {
  'campaign-admin': {
    id: 'campaign-admin',
    title: 'Campaign Admin Dashboard',
    tagline: 'Central War Room Command & Statutory Compliance Console',
    category: 'Core Operations',
    route: 'campaign-admin',
    description: 'Centralized administrative engine for campaign timelines, budget allocation, statutory ECI monitoring, polling booth categorization, and central event scheduling.',
    roles: {
      super_admin: {
        designation: 'Master System Governance & Audit Officer',
        howToUse: 'Access the top candidate context switcher to inspect any constituency in the system. Use the Setup Wizard to audit readiness, review statutory expense ledgers against national limits, and verify security audit logs.',
        workflows: [
          {
            step: 1,
            phase: 'Cross-Campaign Switch & Context Verification',
            action: 'Click the Candidate context switcher in the top right to toggle between Assembly (AC) and Parliamentary (PC) campaigns.',
            detail: 'All financial ledgers, task queues, and booth readiness metrics will dynamically reload for the target campaign.'
          },
          {
            step: 2,
            phase: 'Statutory Budget Audit & Compliance Review',
            action: 'Navigate to the Budget tab and verify that total booked expenses do not breach the statutory ECI ceiling (₹40L for AC / ₹95L for PC).',
            detail: 'Review vendor PAN cards, attached tax invoices, and bank transaction vouchers for legal auditing.'
          },
          {
            step: 3,
            phase: 'Central Incident Escalation & System Auditing',
            action: 'Open the Alerts Drawer and Activity Log to review escalated grievances, overdue field missions, and administrative role modifications.',
            detail: 'Immutable log records IP address, admin user email, timestamp, and action description.'
          }
        ],
        grantedPermissions: [
          'Full read/write/delete permissions across all campaigns',
          'Override statutory expenditure thresholds and audit flags',
          'Reassign central administrators and switch candidate linkages',
          'Export unmasked voter rolls and statutory ECI Form 20/21 data'
        ],
        restrictedOperations: [
          'Direct ground survey input (reserved for field volunteer accounts)',
          'Simultaneous live GPS spoofing'
        ],
        proTips: [
          'Use the candidate selector to spot-check high-margin swing booths across different assembly segments.',
          'Schedule automated periodic data backups via System Settings prior to massive voter roll imports.'
        ]
      },
      admin: {
        designation: 'Central Campaign Director / War Room Manager',
        howToUse: 'Run day-to-day operations: execute the 5-step Campaign Setup Wizard, schedule rallies and padayatras, dispatch priority tasks with SLA deadlines, and maintain ECI-compliant expense accounts.',
        workflows: [
          {
            step: 1,
            phase: 'Campaign Setup & Milestone Formulation',
            action: 'Open the Campaign Setup tab to calibrate target vote share, milestone dates (Nomination, Blitz, GOTV), and voter outreach quotas.',
            detail: 'The setup progress bar updates dynamically as each stage (profile, objectives, budget, timeline) is finalized.'
          },
          {
            step: 2,
            phase: 'Program & Rally Event Logistics',
            action: 'Navigate to the Programs tab and click "+ Add Program" to schedule townhalls, public meetings, and door-to-door blitz drives.',
            detail: 'Assign lead coordinators, set target attendee counts, and define target polling booth clusters.'
          },
          {
            step: 3,
            phase: 'Task Dispatch & Ground Mission SLA Tracking',
            action: 'Under the Tasks tab, click "+ Create Task". Set priority (Urgent/High/Medium), deadline, and assign to field teams.',
            detail: 'Monitor task velocity and overdue countdown timers in real time.'
          },
          {
            step: 4,
            phase: 'Vendor Invoices & Statutory ECI Budget Ledger',
            action: 'In the Budget tab, record every expense with Vendor Name, PAN, Invoice Number, and Payment Mode (RTGS/Cheque).',
            detail: 'Keep cumulative expenditure below legal thresholds to prevent campaign disqualification notices.'
          }
        ],
        grantedPermissions: [
          'Full operational control over campaign timeline, programs, and tasks',
          'Budget recording and vendor invoice upload',
          'Broadcast message creation (WhatsApp/SMS templates)',
          'Civic grievance categorization and team assignment'
        ],
        restrictedOperations: [
          'Modifying system-wide core database schemas (Super Admin only)',
          'Editing verified candidate nomination details without approval'
        ],
        proTips: [
          'Categorize polling booths as A/B/C/D early: focus 70% of task dispatches on C (Swing) and B (Favorable) booths.',
          'Always attach scanned vendor tax invoices when recording expenses for instant audit readiness.'
        ]
      },
      candidate: {
        designation: 'Nominated Candidate / Political Principal',
        howToUse: 'Monitor executive readiness, evaluate voter outreach percentage against the targeted 85% goal, track public grievances raised by electors, and review statutory budget burn rates.',
        workflows: [
          {
            step: 1,
            phase: 'Morning War Room Readiness Briefing',
            action: 'Review the 4 primary KPI cards: Campaign Progress %, Active Volunteers, Booth Coverage Ratio, and Urgent Action Items.',
            detail: 'Examine Today’s Activities to prepare for scheduled speeches, meetings, and padayatras.'
          },
          {
            step: 2,
            phase: 'Constituency Grievance & Sentiment Inspection',
            action: 'Open the Issues tab to view categorized civic complaints (Water, Power, Roads, Healthcare) with severity ratings.',
            detail: 'Incorporate hot-button local issues directly into daily rally speeches and media soundbites.'
          },
          {
            step: 3,
            phase: 'Financial Oversight & Statutory Safety',
            action: 'Check the Budget progress meter to verify the percentage of total allowable funds spent.',
            detail: 'Ensure your campaign team maintains statutory compliance without exceeding election commission caps.'
          }
        ],
        grantedPermissions: [
          'Full read access to all metrics, voter sentiment, and financial dashboards',
          'Approval authority for major rally budgets and high-level campaign slogans',
          'Direct escalation of voter issues to the War Room Director'
        ],
        restrictedOperations: [
          'Direct deletion of audited financial records (Admin/Super Admin only)',
          'Manual editing of volunteer field GPS logs'
        ],
        proTips: [
          'Use the Issues tab before visiting a specific ward to know the exact civic grievances of the residents.',
          'Review the Booth Coverage score daily to ensure no polling station is left without an active committee.'
        ]
      },
      volunteer: {
        designation: 'Field Worker / Ward Canvasser (View & Feedback)',
        howToUse: 'View scheduled campaign events, check the priority civic issues in your neighborhood, and understand overall campaign milestones and targets.',
        workflows: [
          {
            step: 1,
            phase: 'Event & Rally Schedule Awareness',
            action: 'Check the Programs tab to see dates, timings, and venues for upcoming candidate rallies and public meetings in your ward.',
            detail: 'Helps volunteers coordinate local mobilization and voter attendance.'
          },
          {
            step: 2,
            phase: 'Civic Grievance Reporting',
            action: 'Inspect the Issues tab to verify if grievances reported from your booth have been acknowledged by the central war room.',
            detail: 'Provides transparency on municipal follow-ups for water, electricity, and road issues.'
          }
        ],
        grantedPermissions: [
          'View public campaign programs, milestones, and talking points',
          'Read-only access to localized civic issues'
        ],
        restrictedOperations: [
          'Access to central financial ledgers and vendor invoice data',
          'Creation or deletion of central campaign programs'
        ],
        proTips: [
          'For your daily door-to-door assignments, use the dedicated Volunteer Dashboard or Campaign Manager Hub.'
        ]
      }
    }
  },

  'campaign-manager': {
    id: 'campaign-manager',
    title: 'Campaign Manager Hub OS',
    tagline: 'Tactical Territory Delegation & Field Execution Operating System',
    category: 'Core Operations',
    route: 'campaign-manager',
    description: 'Ground command system for Campaign Managers and Segment In-Charges to manage subordinate rosters, visual command trees, door-to-door tasks, and proof verifications.',
    roles: {
      super_admin: {
        designation: 'Platform Authority & Delegation Architect',
        howToUse: 'Appoint new Campaign Managers, assign them to candidates with specific territorial jurisdictions, audit command hierarchy trees, and inspect RBAC boundaries.',
        workflows: [
          {
            step: 1,
            phase: 'Campaign Manager Appointment & Delegation',
            action: 'Click the "+ Delegate New Manager" button in the header to open the Candidate Assignment Modal.',
            detail: 'Select candidate, designate manager name, select election scope (General Election, Assembly Segment, Ward Cluster), and assign booths.'
          },
          {
            step: 2,
            phase: 'Hierarchy Tree & Subordinate Auditing',
            action: 'Open Tab 2 (Team Hierarchy Tree) to inspect the multi-tier reporting chain from manager to booth canvassers.',
            detail: 'Ensure balanced distribution of volunteers across wards without unassigned gaps.'
          },
          {
            step: 3,
            phase: 'Granular RBAC Clearance Audit',
            action: 'Click "Inspect Permissions" to verify that field managers hold appropriate clearances (view_team, assign_tasks, review_tasks).',
            detail: 'Confirm that high-risk financial and core profile privileges remain strictly locked.'
          }
        ],
        grantedPermissions: [
          'Create, update, and revoke Campaign Manager appointments',
          'Reassign operational territories and booth clusters',
          'Override task verification decisions and edit volunteer velocity scores',
          'Configure granular RBAC permissions per manager profile'
        ],
        restrictedOperations: [
          'None (Super Admin possesses full authority)'
        ],
        proTips: [
          'When onboarding a new campaign manager, assign a single Assembly Segment first to evaluate their verification velocity before granting multi-ward authority.'
        ]
      },
      campaign_manager: {
        designation: 'Ground Operations Director / Territory Manager',
        howToUse: 'Login \u2192 Campaign Manager Hub \u2192 Review Assignments \u2192 Review Tasks \u2192 Manage Volunteers \u2192 Assign Ground Work \u2192 Monitor Progress \u2192 Update Tasks \u2192 Report/Review Campaign Status.',
        workflows: [
          { step: 1, phase: 'Login & Review Assignments', action: 'Log into the platform. Navigate to Campaign Manager Hub. Review the header to see your Active Assignment (e.g., General Election) and scoped metrics.', detail: 'Verify your assigned Booths, Volunteers, and Target Voters.' },
          { step: 2, phase: 'Manage Volunteers & Hierarchy', action: 'Click "1. My Team" to review your roster. Use "2. Hierarchy Tree" to visualize the chain of command.', detail: 'Ensure every polling booth under your jurisdiction has an active Booth President and Panna Pramukhs.' },
          { step: 3, phase: 'Assign Ground Work', action: 'Click "3. Tasks & Proofs" and select "+ Assign New Field Mission".', detail: 'Dispatch door-to-door tasks, slip distributions, or rally mobilization targets to specific volunteers.' },
          { step: 4, phase: 'Review Tasks & Monitor Progress', action: 'In the "Tasks & Proofs" tab, review "Submitted for Review" tasks.', detail: 'Inspect submitted photo proofs from volunteers. Click "Approve Proof" or "Reject & Reassign" to ensure data integrity.' },
          { step: 5, phase: 'Report & Review Campaign Status', action: 'Open "4. Velocity Analytics".', detail: 'Analyze task completion rates, top-performing volunteers, and territory burn-down charts to report status to the Candidate.' }
        ],
        grantedPermissions: ['View assigned territorial team', 'Assign tasks to volunteers', 'Review & approve volunteer proofs', 'View scoped territory analytics'],
        restrictedOperations: ['Modifying candidate-level permissions', 'Assigning tasks outside assigned territory'],
        proTips: ['Review pending task proofs twice daily (12:00 PM and 8:00 PM) so volunteers receive their velocity points without delay.']
      },
candidate: {
        designation: 'Campaign Principal & Delegator',
        howToUse: 'Inspect the organizational hierarchy running your ground campaign, verify territory coverage, track door-knocking completion rates, and communicate directly with key segment coordinators.',
        workflows: [
          {
            step: 1,
            phase: 'Operational Territory Selection',
            action: 'Toggle the Active Assignment dropdown to switch between your overall Constituency and specific Wards.',
            detail: 'Review the KPI ribbon: Assigned Polling Booths, Target Electorate, and Active Ground Team.'
          },
          {
            step: 2,
            phase: 'Chain-of-Command Review',
            action: 'Open Tab 2 (Team Hierarchy Tree) to inspect the names and telephone numbers of your Ward Captains and Booth Presidents.',
            detail: 'Verify that every single polling station in your constituency has a dedicated local leader.'
          },
          {
            step: 3,
            phase: 'Door-to-Door Canvassing Velocity Audit',
            action: 'Inspect Tab 4 (Performance Analytics) to see which booth teams have achieved the highest voter contact rates.',
            detail: 'Acknowledge top-performing volunteers with personal phone calls or shoutouts during rallies.'
          }
        ],
        grantedPermissions: [
          'Executive visibility into team hierarchy, task completion, and performance grades',
          'Quick-action telephone and WhatsApp communication with ground coordinators',
          'Delegation recommendations to Central War Room'
        ],
        restrictedOperations: [
          'Direct modification of volunteer GPS verification logs',
          'Disbursing central candidate funds from within this module'
        ],
        proTips: [
          'Use the 1-click WhatsApp shortcut on the Team Roster to send motivational audio notes to your Ward In-Charges before morning canvassing runs.'
        ]
      },
      volunteer: {
        designation: 'Ground Canvasser / Booth Team Member',
        howToUse: 'Find your position in the team hierarchy, see your assigned booth president, execute daily canvassing missions, and submit photo/voter proofs for manager approval.',
        workflows: [
          {
            step: 1,
            phase: 'Mission Assignment & Target Review',
            action: 'Open Tab 3 (Task Management) to view missions assigned to you with deadlines and door quotas.',
            detail: 'Review target booth numbers, voter slip counts, and required survey questions.'
          },
          {
            step: 2,
            phase: 'Field Canvassing & Evidence Collection',
            action: 'Conduct door visits in your assigned booth. Take clear photos of voter slip handovers or campaign posters.',
            detail: 'Collect voter feedback and note key municipal grievances.'
          },
          {
            step: 3,
            phase: 'Proof Submission for Manager Approval',
            action: 'Click "Submit Proof" on your task card. Enter doors visited, upload photo proof, and submit.',
            detail: 'Your Campaign Manager will review and approve the task, boosting your completion velocity and leaderboard rank.'
          }
        ],
        grantedPermissions: [
          'View assigned tasks, deadlines, and target door quotas',
          'Submit completion proofs with photos and voter metrics',
          'View personal performance rating and attendance history'
        ],
        restrictedOperations: [
          'Approving or rejecting other members\' task submissions',
          'Reassigning polling booths or modifying team hierarchy'
        ],
        proTips: [
          'Take photos in landscape mode showing the house door or voter slip clearly for rapid manager approval.',
          'Always submit proofs before 8:00 PM daily to ensure your attendance and velocity points register on the morning leaderboard.'
        ]
      }
    }
  },

  'dashboard': {
    id: 'dashboard',
    title: 'Live Command Center & Volunteer Dashboard',
    tagline: 'Real-Time Operational Pulse & Action Terminal',
    category: 'Core Operations',
    route: 'dashboard',
    description: 'Dynamic home view that adapts automatically to the logged-in user role: Candidate Executive Command, Admin War Room Overview, or Volunteer Ground Action Terminal.',
    roles: {
      super_admin: {
        designation: 'Master System Observer',
        howToUse: 'Audit live system health, global voter contact metrics, cross-candidate readiness scores, and urgent platform warnings.',
        workflows: [
          { step: 1, phase: 'System Health Check', action: 'Inspect database sync indicators, active user sessions, and API connectivity.', detail: 'Ensures zero downtime across all campaigns.' },
          { step: 2, phase: 'Candidate Readiness Audit', action: 'Review the aggregate readiness leaderboard across all registered candidates.', detail: 'Identify campaigns requiring central technical assistance.' }
        ],
        grantedPermissions: ['Global metric visibility', 'System diagnostics inspection'],
        restrictedOperations: ['None'],
        proTips: ['Keep the Live Command Center open on a secondary monitor during counting day.']
      },
      admin: {
        designation: 'War Room Operations Director',
        howToUse: 'Monitor today’s pending tasks, volunteer check-in rates, active booth alerts, and voter sentiment indicators.',
        workflows: [
          { step: 1, phase: 'Daily Launch Checklist', action: 'Review pending task approvals and assign open field missions.', detail: 'Mobilize ground workers by 8:00 AM.' },
          { step: 2, phase: 'Alert Resolution', action: 'Address urgent flags (unmanned booths, delayed survey runs).', detail: 'Dispatch reserve coordinators to critical points.' }
        ],
        grantedPermissions: ['War room telemetry access', 'Action dispatch and alert resolution'],
        restrictedOperations: ['Core schema modifications'],
        proTips: ['Prioritize alerts labeled "Critical Booth Unmanned" first thing every morning.']
      },
      candidate: {
        designation: 'Electoral Nominee / Political Principal',
        howToUse: 'Login \u2192 Navigate your Candidate Dashboard \u2192 Review Campaign Status \u2192 Review Managers \u2192 Review Tasks \u2192 Review Intelligence \u2192 Use AI Campaign Tools \u2192 Assign/Review Work \u2192 Monitor Progress.',
        workflows: [
          { step: 1, phase: 'Login & Access Command Center', action: 'Log into the platform. You land on the "Command Center" (overview) tab of the Candidate Dashboard.', detail: 'Review your high-level stats, quick actions, today\'s campaign activities, and AI strategy recommendations.' },
          { step: 2, phase: 'Review Campaign Status', action: 'Click the "Campaign KPIs" tab.', detail: 'Monitor your victory margin projections, voter contact milestones, financial burn rate, and constituency demographics.' },
          { step: 3, phase: 'Review Managers & Assign Work', action: 'Navigate to the "Managers" tab. Click "Create Task" on a specific Campaign Manager.', detail: 'Assign target-driven tasks (e.g., Door-to-Door Canvassing, Booth Committee setup) and set clear deadlines.' },
          { step: 4, phase: 'Review Tasks & Monitor Progress', action: 'Open the "Task Center" tab.', detail: 'Monitor the status of tasks assigned to your managers. Review photo proofs and either "Approve" or "Reject" them with feedback.' },
          { step: 5, phase: 'Review Intelligence & AI Strategy', action: 'Check the "Surveys & Intel" and "AI Strategy" tabs.', detail: 'Review real-time voter sentiment, public issues, and apply AI-recommended strategic actions to target weak polling booths.' }
        ],
        grantedPermissions: ['Full Executive Dashboard Access', 'Task Assignment & Review', 'AI Strategy Execution'],
        restrictedOperations: ['Direct modification of raw voter databases'],
        proTips: ['Use the "Command Center" AI Strategy widget to instantly apply recommendations and auto-dispatch instructions to your ground managers.']
      },
      volunteer: {
        designation: 'Field Worker Action Terminal',
        howToUse: 'Check in for daily duty, view assigned door-to-door tasks, download voter lists, and record field surveys.',
        workflows: [
          { step: 1, phase: 'Daily Duty Check-in', action: 'Click "Check In on Duty" to log attendance and activate GPS telemetry.', detail: 'Marks you active on the commander’s map.' },
          { step: 2, phase: 'Task Execution', action: 'Review assigned door quotas, canvass assigned households, and log voter responses.', detail: 'Update voter status (Supporter, Swing, Opposition).' }
        ],
        grantedPermissions: ['Attendance check-in', 'Assigned voter list access', 'Survey recording'],
        restrictedOperations: ['Editing other volunteers\' tasks'],
        proTips: ['Keep battery saver mode active while canvassing to ensure GPS tracking runs all day.']
      }
    }
  },

  'voters': {
    id: 'voters',
    title: 'Voter Database & Canvassing Intelligence',
    tagline: 'Electoral Roll Analytics, Family Grouping & Micro-Targeting',
    category: 'Field Operations & Voters',
    route: 'voters',
    description: 'Comprehensive voter roll management featuring family clustering, demographic filtering, political sentiment tagging, and encrypted voter slip exports.',
    roles: {
      super_admin: {
        designation: 'Electoral Data Custodian',
        howToUse: 'Oversee voter roll ingestions, verify database integrity, perform cryptographic database backups, and audit data access logs.',
        workflows: [
          { step: 1, phase: 'Roll Ingestion Audit', action: 'Verify ECI electoral roll imports and check for duplicate voter ID (EPIC) entries.', detail: 'Maintains zero-redundancy data cleanliness.' },
          { step: 2, phase: 'Cryptographic Snapshot Management', action: 'Trigger scheduled encrypted database snapshots and audit download logs.', detail: 'Ensures strict compliance with data privacy standards.' }
        ],
        grantedPermissions: ['Voter database export', 'Roll schema migration', 'Backup trigger'],
        restrictedOperations: ['Falsifying voter records'],
        proTips: ['Run deduplication checks after every major supplement roll update.']
      },
      admin: {
        designation: 'Data Operations Lead',
        howToUse: 'Filter voters by booth, caste/community demographic, family head, and political allegiance to generate targeted canvassing run sheets.',
        workflows: [
          { step: 1, phase: 'Canvassing Sheet Generation', action: 'Filter by Polling Booth (e.g., Booth 142) $\\rightarrow$ Select Swing Voters $\\rightarrow$ Export Run Sheet.', detail: 'Hand over printout or digital list to Booth President.' },
          { step: 2, phase: 'Family Head Clustering', action: 'Group households by house number and address to target family decision-makers.', detail: 'Saves 40% of canvasser time.' }
        ],
        grantedPermissions: ['Canvassing sheet export', 'Sentiment tag bulk updating', 'Family clustering'],
        restrictedOperations: ['Deleting official voter rolls'],
        proTips: ['Identify the senior elder in multi-generational households; winning their vote often delivers 5–8 votes.']
      },
      candidate: {
        designation: 'Strategic Targeting Director',
        howToUse: 'Analyze demographic distributions, monitor favorable vs opposition percentages across booths, and identify crucial swing voter pockets.',
        workflows: [
          { step: 1, phase: 'Booth Demographics Inspection', action: 'Review voter age brackets, youth voters, and gender ratios per ward.', detail: 'Craft targeted youth employment or women empowerment pledges.' },
          { step: 2, phase: 'Swing Electorate Assessment', action: 'Filter voters tagged "Undecided / Swing" to measure victory probability.', detail: 'Concentrate second-wave visits on these households.' }
        ],
        grantedPermissions: ['Aggregated voter analytics view', 'Demographic cross-tabulation'],
        restrictedOperations: ['Direct row deletion'],
        proTips: ['Focus high-profile roadshows on routes with the highest concentration of undecided electors.']
      },
      volunteer: {
        designation: 'Field Canvasser / Voter Slip Distributor',
        howToUse: 'Access voter lists for your assigned booth, update voter sentiment in real time, record mobile numbers, and verify voter slip delivery.',
        workflows: [
          { step: 1, phase: 'Household Identification', action: 'Locate the assigned family address from your mobile device.', detail: 'Verify names of eligible voters residing at the address.' },
          { step: 2, phase: 'Sentiment Tagging', action: 'Mark voter status: Favorable (Green), Swing (Yellow), Opposition (Red), Shifted/Dead.', detail: 'Immediate sync updates the war room dashboard.' }
        ],
        grantedPermissions: ['View assigned booth voters', 'Update sentiment tag', 'Record phone number'],
        restrictedOperations: ['Viewing other wards\' voter lists', 'Exporting master voter database'],
        proTips: ['Mark shifted or deceased voters immediately to prevent your team from wasting time on repeated visits.']
      }
    }
  },

  'financial-dashboard': {
    id: 'financial-dashboard',
    title: 'Campaign Financials & ECI Compliance',
    tagline: 'Itemized Expenditure Tracking, Invoices & Statutory Caps',
    category: 'Strategy & AI Operations',
    route: 'financial-dashboard',
    description: 'Financial ledger system designed for statutory expenditure tracking under Indian election laws, with real-time budget burn rate visualizers and vendor PAN verification.',
    roles: {
      super_admin: {
        designation: 'Statutory Compliance Auditor',
        howToUse: 'Inspect expenditure reports across all campaigns, verify tax invoice attachments, and ensure adherence to statutory caps.',
        workflows: [
          { step: 1, phase: 'Cross-Campaign Expenditure Audit', action: 'Review aggregate spends against statutory ceilings.', detail: 'Flags high-burn campaigns nearing legal limits.' },
          { step: 2, phase: 'Vendor Verification', action: 'Validate GST and PAN numbers for high-value rental, printing, and media contracts.', detail: 'Ensures ironclad legal defense during post-poll audits.' }
        ],
        grantedPermissions: ['Audit all ledgers', 'Approve/reject expense records', 'Export Form 20/21'],
        restrictedOperations: ['None'],
        proTips: ['Set auto-alert notifications at 75% and 90% of statutory expenditure ceilings.']
      },
      admin: {
        designation: 'Campaign Treasurer & War Room Accountant',
        howToUse: 'Record daily expenses, classify payments by category (Printing, Rallies, Vehicles, Digital), and generate statutory accounts.',
        workflows: [
          { step: 1, phase: 'Expense Entry', action: 'Click "+ Add Expense" $\\rightarrow$ Enter Amount, Vendor Name, PAN, Invoice Number, and Payment Mode.', detail: 'Attach PDF or photo of vendor invoice.' },
          { step: 2, phase: 'Category Reconciliation', action: 'Monitor spending breakdown to ensure rally and vehicle rentals do not crowd out booth day reserves.', detail: 'Keep ₹5–10L reserved for polling day logistics.' }
        ],
        grantedPermissions: ['Create and edit expense entries', 'Upload invoice proofs', 'Export ledger CSV'],
        restrictedOperations: ['Altering audited ledger entries after lock date'],
        proTips: ['Always disburse via Account Payee Cheque or RTGS for amounts exceeding ₹10,000 as required by ECI rules.']
      },
      candidate: {
        designation: 'Nominated Candidate (Legal Payee)',
        howToUse: 'Review financial burn rate, authorize major vendor contracts, and ensure your campaign remains strictly within legal expenditure boundaries.',
        workflows: [
          { step: 1, phase: 'Daily Expenditure Review', action: 'Inspect total funds expended vs statutory maximum.', detail: 'Prevent personal legal liability for over-spending.' },
          { step: 2, phase: 'Invoice Authorization', action: 'Review and approve high-value invoices submitted by the treasurer.', detail: 'Verify that billed services were delivered.' }
        ],
        grantedPermissions: ['Full read access to all accounts', 'Expenditure authorization'],
        restrictedOperations: ['Manual ledger tampering'],
        proTips: ['Review expenditure reports with your election legal counsel every Sunday.']
      },
      volunteer: {
        designation: 'Ground Worker (Expense Reimbursement)',
        howToUse: 'View authorized volunteer refreshment and fuel allowances and submit petty cash reimbursement receipts.',
        workflows: [
          { step: 1, phase: 'Petty Expense Submission', action: 'Submit fuel or refreshment receipt to your Ward In-Charge.', detail: 'Ward In-Charge forwards to the central treasurer.' }
        ],
        grantedPermissions: ['View personal claim status'],
        restrictedOperations: ['Access to main candidate bank accounts or ledger records'],
        proTips: ['Always request a printed bill with date and vehicle number for fuel reimbursement.']
      }
    }
  },

  'booth-canvassing': {
    id: 'booth-canvassing',
    title: 'Booth Canvassing Intelligence & GIS',
    tagline: 'Polling Station Run Sheets, Vulnerability Index & GOTV Strategy',
    category: 'Geospatial & Field Intelligence',
    route: 'booth-canvassing',
    description: 'Hyper-local booth mapping and canvassing run sheet generator. Identifies critical swing polling stations, committee coverage gaps, and voter turnout projections.',
    roles: {
      super_admin: {
        designation: 'National Electoral GIS Administrator',
        howToUse: 'Audit booth boundary shapefiles, monitor polling station clustering, and verify voter-to-booth assignments.',
        workflows: [
          { step: 1, phase: 'GIS Boundary Verification', action: 'Inspect booth location coordinates and electoral roll mappings.', detail: 'Ensure GPS accuracy for every polling booth.' }
        ],
        grantedPermissions: ['Master booth editing', 'GIS coordinates correction'],
        restrictedOperations: ['None'],
        proTips: ['Cross-reference polling station list with ECI gazette notification for newly added auxiliary booths.']
      },
      admin: {
        designation: 'Ground Field Operations Director',
        howToUse: 'Classify booths by vulnerability (Categories A, B, C, D), deploy committee members, and generate daily canvassing routes.',
        workflows: [
          { step: 1, phase: 'Vulnerability Index Assignment', action: 'Tag booths based on historical win/loss margins: A (Safe), B (Favorable), C (Swing), D (Difficult).', detail: 'Allocate 60% of campaign resources to Category C.' },
          { step: 2, phase: 'Booth Committee Staffing', action: 'Assign 1 Booth President, 1 Secretary, and 10 Panna Pramukhs (Page In-Charges) per booth.', detail: 'Track unfilled positions with the gap detector.' }
        ],
        grantedPermissions: ['Booth classification', 'Committee assignment', 'Run sheet generation'],
        restrictedOperations: ['Changing official constituency boundaries'],
        proTips: ['Prioritize filling women Panna Pramukh positions; female voter turnout often decides tight swing contests.']
      },
      candidate: {
        designation: 'Electoral Strategist',
        howToUse: 'Review booth-by-booth victory projections, target personal visits to Category C swing booths, and monitor committee formation status.',
        workflows: [
          { step: 1, phase: 'High-Impact Itinerary Planning', action: 'Identify 20 critical swing booths with high voter density.', detail: 'Schedule street-corner corner meetings (nukkad sabhas) in those locations.' }
        ],
        grantedPermissions: ['Full booth intelligence overview', 'Forecast modeling access'],
        restrictedOperations: ['Raw data modifications'],
        proTips: ['Spending 30 minutes in a Category C booth cluster often generates higher ROI than large rallies in safe Category A strongholds.']
      },
      volunteer: {
        designation: 'Booth Level Worker / Panna Pramukh',
        howToUse: 'Access your assigned voter page list, verify resident presence, identify elderly electors needing transport on polling day, and distribute voter guide slips.',
        workflows: [
          { step: 1, phase: 'Panna (Voter Roll Page) Verification', action: 'Canvass the 60 voters on your assigned page list.', detail: 'Confirm contact details and identify swing electors.' },
          { step: 2, phase: 'Polling Day GOTV Mobilization', action: 'On election morning, tick off voters as they cast their ballots.', detail: 'Call and mobilize those who have not voted by 2:00 PM.' }
        ],
        grantedPermissions: ['Access assigned booth run sheet', 'Mark voter turnout on poll day'],
        restrictedOperations: ['Accessing other booths without authorization'],
        proTips: ['Keep a list of elderly and disabled electors who will need volunteer transport to the polling station.']
      }
    }
  }
};
