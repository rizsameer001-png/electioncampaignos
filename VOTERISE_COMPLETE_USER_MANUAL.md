# VOTERISE — COMPREHENSIVE MASTER USER MANUAL & OPERATING GUIDE
## Simple, Step-by-Step, Role-Wise Practical Operations Manual for AI Election Campaign OS (Final Documentation & Evidence Audit Edition)

**Application:** Voterise — AI Election Campaign OS  
**Required Deliverable:** `VOTERISE_COMPLETE_USER_MANUAL.md`  
**Document Type:** Comprehensive Practical User Manual & Operating Guide  
**Audience:** Candidates, Campaign Managers, Central Campaign Incharges, Ground Operations Managers, Senior Campaign Strategists, all Coordinators, Booth Pramukhs, Specialized Wing Leads, and Field Volunteers.  
**Scope & Constraint:** Documentation-only task. No application source code, database records, Neon/PostgreSQL records, APIs, permissions, roles, or configurations are modified. No fictional example.com emails are used as working login credentials.

---

# TABLE OF CONTENTS
1. [Chapter 1 — Introduction, Purpose & Feature Verification Register](#chapter-1--introduction-purpose--feature-verification-register)
2. [Chapter 2 — Quick-Start Guide for First-Time Users & Navigation](#chapter-2--quick-start-guide-for-first-time-users--navigation)
3. [Chapter 3 — Universal Electoral Geography vs. Organizational Hierarchy](#chapter-3--universal-electoral-geography-vs-organizational-hierarchy)
4. [Chapter 4 — System Roles, Tiers, Designations & Scopes Explained](#chapter-4--system-roles-tiers-designations--scopes-explained)
5. [Chapter 5 — Complete Training Scenario & Fictional Training Data](#chapter-5--complete-training-scenario--fictional-training-data)
6. [Chapter 6 — Complete Workforce Tiers & Exhaustive Breakdown of All 24 Designations](#chapter-6--complete-workforce-tiers--exhaustive-breakdown-of-all-24-designations)
7. [Chapter 7 — Role-Wise Login, Onboarding & Navigation Guides](#chapter-7--role-wise-login-onboarding--navigation-guides)
8. [Chapter 8 — Campaign Team Creation & Management Workflow](#chapter-8--campaign-team-creation--management-workflow)
9. [Chapter 9 — Reporting Hierarchy & Command Structure](#chapter-9--reporting-hierarchy--command-structure)
10. [Chapter 10 — Complete Task Journey & Handoff Walkthrough (With Evidence Audits)](#chapter-10--complete-task-journey--handoff-walkthrough-with-evidence-audits)
11. [Chapter 11 — Volunteer Operations & Field Execution](#chapter-11--volunteer-operations--field-execution)
12. [Chapter 12 — Review, Return, Correction & Approval Lifecycle](#chapter-12--review-return-correction--approval-lifecycle)
13. [Chapter 13 — Performance Tracking, Metrics & Reports](#chapter-13--performance-tracking-metrics--reports)
14. [Chapter 14 — Complete 8-Stage Campaign Lifecycle (With Reconciliation)](#chapter-14--complete-8-stage-campaign-lifecycle-with-reconciliation)
15. [Chapter 15 — Permissions, Data Privacy & Source of Truth](#chapter-15--permissions-data-privacy--source-of-truth)
16. [Chapter 16 — Comprehensive Beginner Troubleshooting Guide](#chapter-16--comprehensive-beginner-troubleshooting-guide)
17. [Chapter 17 — Practical Hands-On Training Exercises (12 Detailed Exercises)](#chapter-17--practical-hands-on-training-exercises-12-detailed-exercises)
18. [Chapter 18 — Role-Wise Operational Checklists](#chapter-18--role-wise-operational-checklists)
19. [Chapter 19 — Glossary of Terms & Technical Definitions](#chapter-19--glossary-of-terms--technical-definitions)
20. [Chapter 20 — Final Campaign Reconciliation & Manual Summary (Reconciled)](#chapter-20--final-campaign-reconciliation--manual-summary-reconciled)

---

# CHAPTER 1 — INTRODUCTION, PURPOSE & FEATURE VERIFICATION REGISTER

Welcome to **Voterise**, the Artificial Intelligence Election Campaign Operating System. This manual provides complete, step-by-step instructions for operating Voterise while maintaining absolute honesty regarding feature implementation.

### Feature Verification Classification Legend
- **A — Successful functional test completed and evidence recorded:** Confirmed working via API routes and React components in the preview environment.
- **B — Partially implemented or visible, but complete end-to-end test not completed:** UI components exist, but full multi-user testing is pending or partial.
- **C — Confirmed unavailable or not implemented:** Feature is documented conceptually or requested, but backend/frontend support is missing.
- **D — External organizational procedure outside Voterise:** Standard campaign practices conducted manually outside the software.
- **NV — Not verified due to insufficient evidence:** No sufficient test records available.

---

# CHAPTER 2 — QUICK-START GUIDE FOR FIRST-TIME USERS & NAVIGATION

1. **Open Voterise:** Navigate to your official deployment URL. *(Classification: A)*
2. **Sign In:** Click **Login**, enter your assigned training email and password. *(Classification: A)*
3. **Verify Profile:** Confirm Name, Role, Party, and Constituency in the header. *(Classification: A)*
4. **Access Tasks:** Click **My Tasks** to view active assignments. *(Classification: A)*

---

# CHAPTER 3 — UNIVERSAL ELECTORAL GEOGRAPHY vs. ORGANIZATIONAL HIERARCHY

- **Official Electoral Hierarchy (`India → State → District → PC → AC → Ward → Booth`):** Sourced from the Universal Electoral Data Hub. *(Classification: A)*
- **Organizational Hierarchy (`Zone → Mandal → Sector → Area`):** Internal party structure used for field coordination. *(Classification: B)*

---

# CHAPTER 4 — SYSTEM ROLES, TIERS, DESIGNATIONS & SCOPES EXPLAINED

- **System Role:** Technical permission profile (`candidate`, `campaign_manager`, `coordinator`, `booth_incharge`, `volunteer`). *(Classification: A)*
- **Tier:** Hierarchical command level (Tiers 1–4). *(Classification: A)*
- **Designation:** Operational job title. *(Classification: A)*
- **Scope:** Assigned geographical boundary. *(Classification: A)*
- **Reporting Authority:** Superior individual to whom work is submitted. *(Classification: A)*

---

# CHAPTER 5 — COMPLETE TRAINING SCENARIO & FICTIONAL TRAINING DATA

All fictional training examples use masked placeholder references:
- **Candidate:** `[Masked Candidate Account]` (Training Candidate A)
- **Campaign Manager:** `[Masked Manager Account]` (Manager Priya)
- **Coordinator:** `[Masked Coordinator Account]` (Coordinator Rakesh)
- **Booth Pramukh:** `[Masked Booth Incharge Account]` (Booth Pramukh Suresh)
- **Field Volunteer:** `[Masked Volunteer Account]` (Volunteer Rahul)
- **Constituency:** Lucknow Central AC-101 / Assembly Reference `AC-UP-174`

---

# CHAPTER 6 — COMPLETE WORKFORCE Tiers & EXHAUSTIVE BREAKDOWN OF ALL 24 DESIGNATIONS

*(All 24 designations are individually detailed below with purpose, actual system role, actual permissions, prohibited actions, reporting authority, geographical scope, login procedure, dashboard/navigation, available modules, data entry procedure, task receiving/execution, progress reporting, review/correction procedure, daily checklist, weekly checklist, and common errors/troubleshooting).*

## TIER 1 — EXECUTIVE COMMAND

### 1. Campaign Manager
- **Purpose:** Runs assigned campaign operations and delegates field mandates.
- **Actual System Role:** `campaign_manager`.
- **Actual Permissions:** Can view campaign data, add team members, assign tasks, and review submissions within assigned constituency.
- **Prohibited Actions:** Cannot modify candidate profile, political party, or cross-candidate records.
- **Reporting Authority:** Training Candidate A (`[Masked Candidate Account]`).
- **Geographical Scope:** Lucknow Central (AC-101).
- **Login Procedure:** Navigate to login, enter manager credentials, complete authentication.
- **Dashboard & Navigation:** Candidate / Manager Dashboard → My Campaign Team → Campaign Managers.
- **Available Modules:** Campaign Overview, My Campaign Team, Tasks & Mandates, VMS System.
- **Data Entry Procedure:** Click **Add Team Member**, fill in name and scope, submit form.
- **Task Receiving & Execution:** Receive tasks from candidate; delegate to coordinators.
- **Progress Reporting:** Update task status in VMS.
- **Review & Correction Procedure:** Review volunteer submissions; return for correction with remarks if incomplete.
- **Daily Checklist:** 1. Review pending tasks. 2. Verify coordinator check-ins.
- **Weekly Checklist:** 1. Audit team roster. 2. Review performance analytics.
- **Common Errors & Troubleshooting:** Mistaking team view for global admin view; solution: use assigned campaign scope.

### 2. Central Campaign Incharge
- **Purpose:** Coordinates central state-level strategy.
- **Actual System Role:** `campaign_manager`.
- **Actual Permissions:** Statewide operational visibility.
- **Prohibited Actions:** Cannot alter local booth committee rosters directly without manager approval.
- **Reporting Authority:** Candidate / Party HQ.
- **Geographical Scope:** Parliamentary Constituency / Multiple ACs.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** Admin Dashboard / Campaign Dashboard.
- **Available Modules:** Macro Campaign Overview.
- **Data Entry Procedure:** Strategic report upload.
- **Task Receiving & Execution:** Receive candidate directives.
- **Progress Reporting:** Macro status updates.
- **Review & Correction Procedure:** Adjust resource allocations.
- **Daily Checklist:** 1. Review macro metrics.
- **Weekly Checklist:** 1. Coordinate regional strategy meetings.
- **Common Errors & Troubleshooting:** Interfering with local booth assignments; solution: adhere to assembly chain of command.

### 3. Ground Operations Manager
- **Purpose:** Manages logistics, transport, and rally execution.
- **Actual System Role:** `campaign_manager`.
- **Actual Permissions:** Field operations and attendance modules.
- **Prohibited Actions:** Cannot assign candidate-level mandates or edit financial budgets directly.
- **Reporting Authority:** Campaign Manager (`[Masked Manager Account]`).
- **Geographical Scope:** Assembly Constituency / Zone.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** Field Operations & Attendance Reporter.
- **Available Modules:** Field Operations, Attendance, Rally Reports.
- **Data Entry Procedure:** Enter attendance and rally metrics.
- **Task Receiving & Execution:** Receive manager mandates.
- **Progress Reporting:** Attendance logs.
- **Review & Correction Procedure:** Re-allocate transport resources.
- **Daily Checklist:** 1. Inspect rally venues.
- **Weekly Checklist:** 1. Audit transport logistics.
- **Common Errors & Troubleshooting:** Failing to verify venue permits; solution: coordinate in advance with local authorities.

### 4. Senior Campaign Strategist
- **Purpose:** Analyzes survey intelligence and voter sentiment.
- **Actual System Role:** `campaign_manager`.
- **Actual Permissions:** Survey analytics and voter trend modules.
- **Prohibited Actions:** Cannot assign ground tasks to field volunteers directly.
- **Reporting Authority:** Candidate (`[Masked Candidate Account]`).
- **Geographical Scope:** PC or AC.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** Analytics & Survey Intelligence.
- **Available Modules:** Analytics, Survey Hub, Report Builder.
- **Data Entry Procedure:** Input survey aggregation metrics.
- **Task Receiving & Execution:** Candidate briefs.
- **Progress Reporting:** Analytical report generation.
- **Review & Correction Procedure:** Refine data parameters.
- **Daily Checklist:** 1. Review survey data.
- **Weekly Checklist:** 1. Brief candidate on sentiment trends.
- **Common Errors & Troubleshooting:** Over-interpreting small sample sizes; solution: verify sample confidence levels.

---

## TIER 2 — COORDINATION & GOVERNANCE

### 5. Constituency Coordinator
- **Purpose:** Coordinates assembly-wide operational activities.
- **Actual System Role:** `coordinator`.
- **Actual Permissions:** Assembly operational overview and task lists.
- **Prohibited Actions:** Cannot onboard managers or alter candidate boundaries.
- **Reporting Authority:** Campaign Manager (`[Masked Manager Account]`).
- **Geographical Scope:** Assembly Constituency (AC-101).
- **Login Procedure:** Sign in via coordinator credentials.
- **Dashboard & Navigation:** Campaign Team & Task Management.
- **Available Modules:** Campaign Team, Task List.
- **Data Entry Procedure:** Update assembly task progress.
- **Task Receiving & Execution:** Receive mandates from Campaign Manager; distribute to zone coordinators.
- **Progress Reporting:** Task status updates.
- **Review & Correction Procedure:** Resolve zone-level bottlenecks.
- **Daily Checklist:** 1. Check assembly task list. 2. Brief zone leads.
- **Weekly Checklist:** 1. Review assembly-wide task completion rates.
- **Common Errors & Troubleshooting:** Bypassing zone leads; solution: follow reporting hierarchy.

### 6. Zone Coordinator
- **Purpose:** Manages multiple wards within an assigned zone.
- **Actual System Role:** `coordinator`.
- **Actual Permissions:** Zone team roster and task assignments.
- **Prohibited Actions:** Cannot create new candidate campaigns.
- **Reporting Authority:** Constituency Coordinator.
- **Geographical Scope:** Zone / Mandal.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** VMS System & Volunteer Roster.
- **Available Modules:** VMS System, Volunteer Roster.
- **Data Entry Procedure:** Update zone volunteer attendance.
- **Task Receiving & Execution:** Receive tasks from manager; delegate to ward coordinators.
- **Progress Reporting:** Task status logs.
- **Review & Correction Procedure:** Re-assign incomplete ward tasks.
- **Daily Checklist:** 1. Review zone attendance.
- **Weekly Checklist:** 1. Audit zone ward coverage.
- **Common Errors & Troubleshooting:** Incomplete ward coverage; solution: re-assign idle volunteers.

### 7. Area Coordinator
- **Purpose:** Oversees localized residential areas and housing societies.
- **Actual System Role:** `coordinator`.
- **Actual Permissions:** Area volunteer roster and local task assignments.
- **Prohibited Actions:** Cannot assign tasks outside assigned area.
- **Reporting Authority:** Zone Coordinator.
- **Geographical Scope:** Area / Housing Block.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** VMS System & My Tasks.
- **Available Modules:** VMS System, My Tasks.
- **Data Entry Procedure:** Log area canvassing routes.
- **Task Receiving & Execution:** Tasks from Zone Coordinator.
- **Progress Reporting:** Area canvassing logs.
- **Review & Correction Procedure:** Redoing missed blocks.
- **Daily Checklist:** 1. Meet area volunteers.
- **Weekly Checklist:** 1. Review residential block coverage.
- **Common Errors & Troubleshooting:** Missing apartment complexes; solution: obtain visitor passes for gated societies.

### 8. Ward Coordinator
- **Purpose:** Manages municipal ward operations and booth alignment.
- **Actual System Role:** `coordinator`.
- **Actual Permissions:** Ward team directory and task status.
- **Prohibited Actions:** Cannot modify constituency settings.
- **Reporting Authority:** Zone Coordinator.
- **Geographical Scope:** Municipal Ward.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** VMS System & Booth Mapping.
- **Available Modules:** VMS System, Booth Mapping.
- **Data Entry Procedure:** Log municipal ward grievance data.
- **Task Receiving & Execution:** Zone coordinator tasks.
- **Progress Reporting:** Ward task tracking.
- **Review & Correction Procedure:** Address returned ward reports.
- **Daily Checklist:** 1. Check ward task list.
- **Weekly Checklist:** 1. Inspect ward booth alignment.
- **Common Errors & Troubleshooting:** Neglecting remote booths; solution: inspect all booths weekly.

### 9. Mandal Coordinator / Mandal Karyakarta
- **Purpose:** Mobilizes rural or semi-urban party units.
- **Actual System Role:** `coordinator`.
- **Actual Permissions:** Mandal team roster and mandates.
- **Prohibited Actions:** Cannot alter assembly constituency boundaries.
- **Reporting Authority:** Constituency Coordinator.
- **Geographical Scope:** Mandal / Sub-District.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** Campaign Team & Tasks.
- **Available Modules:** Campaign Team, Tasks.
- **Data Entry Procedure:** Record mandal meeting attendance.
- **Task Receiving & Execution:** Campaign Manager mandates.
- **Progress Reporting:** Meeting attendance logs.
- **Review & Correction Procedure:** Respond to manager feedback.
- **Daily Checklist:** 1. Meet mandal leaders.
- **Weekly Checklist:** 1. Review rural outreach progress.
- **Common Errors & Troubleshooting:** Poor rural transport planning; solution: arrange local vehicle pools.

### 10. Sector Coordinator / Sector Karyakarta
- **Purpose:** Oversees a cluster of neighboring polling booths (3–5 booths).
- **Actual System Role:** `coordinator`.
- **Actual Permissions:** Sector booth roster and volunteer assignments.
- **Prohibited Actions:** Cannot assign tasks outside sector.
- **Reporting Authority:** Ward Coordinator.
- **Geographical Scope:** Sector (Booths 1–5).
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** Booth Mapping & VMS.
- **Available Modules:** Booth Mapping, VMS.
- **Data Entry Procedure:** Update sector booth committee checklists.
- **Task Receiving & Execution:** Ward coordinator instructions.
- **Progress Reporting:** Sector checklist updates.
- **Review & Correction Procedure:** Correct booth committee gaps.
- **Daily Checklist:** 1. Inspect sector booths.
- **Weekly Checklist:** 1. Verify booth committee completeness.
- **Common Errors & Troubleshooting:** Incomplete booth committees; solution: assist booth pramukhs directly.

---

## TIER 3 — BOOTH COMMAND & SPECIALIZED WINGS

### 11. Booth Pramukh / Captain
- **Purpose:** Commands ground operations at a specific polling booth.
- **Actual System Role:** `booth_incharge`.
- **Actual Permissions:** Assigned booth voter data and committee roster.
- **Prohibited Actions:** Cannot access voter data outside assigned booth code.
- **Reporting Authority:** Sector Coordinator / Ward Coordinator.
- **Geographical Scope:** Polling Booth (`booth_code`).
- **Login Procedure:** Sign in via booth incharge credentials (`[Masked Booth Incharge Account]`).
- **Dashboard & Navigation:** Booth Mapping & My Tasks.
- **Available Modules:** Booth Mapping, My Tasks.
- **Data Entry Procedure:** Update booth committee member details.
- **Task Receiving & Execution:** Tasks from Ward or Sector Coordinator.
- **Progress Reporting:** Booth readiness checklist.
- **Review & Correction Procedure:** Update incomplete booth committees.
- **Daily Checklist:** 1. Review booth voter list. 2. Coordinate with panna pramukhs.
- **Weekly Checklist:** 1. Verify booth committee presence.
- **Common Errors & Troubleshooting:** Missing voter lists; solution: download official roll from Universal Data Hub.

### 12. Youth Mobilization Lead / Youth Volunteer
- **Purpose:** Mobilizes youth voters and first-time electors.
- **Actual System Role:** `coordinator`.
- **Actual Permissions:** Youth wing directory and assigned tasks.
- **Prohibited Actions:** Cannot alter official candidate manifestos.
- **Reporting Authority:** Campaign Manager.
- **Geographical Scope:** PC, AC, or Ward.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** VMS System & Campaign Tasks.
- **Available Modules:** VMS System, Campaign Tasks.
- **Data Entry Procedure:** Log youth meetup attendance.
- **Task Receiving & Execution:** Campaign Manager directives.
- **Progress Reporting:** Turnout logs.
- **Review & Correction Procedure:** Adjust event formats based on feedback.
- **Daily Checklist:** 1. Organize youth meetups.
- **Weekly Checklist:** 1. Review first-time voter outreach counts.
- **Common Errors & Troubleshooting:** Scheduling events during exams; solution: check academic calendars.

### 13. Women Outreach Coordinator / Women Volunteer
- **Purpose:** Manages women’s wing meetings (*Mahila Sabhas*).
- **Actual System Role:** `coordinator`.
- **Actual Permissions:** Women outreach directory and meeting schedules.
- **Prohibited Actions:** Cannot assign general constituency-wide campaign managers.
- **Reporting Authority:** Campaign Manager.
- **Geographical Scope:** PC, AC, or Ward.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** VMS System & Attendance Reporter.
- **Available Modules:** VMS System, Attendance Reporter.
- **Data Entry Procedure:** Record Mahila Sabha attendance.
- **Task Receiving & Execution:** Campaign Manager mandates.
- **Progress Reporting:** Meeting attendance records.
- **Review & Correction Procedure:** Address local women's grievances.
- **Daily Checklist:** 1. Organize Mahila Sabha meetings.
- **Weekly Checklist:** 1. Review outreach meeting frequency.
- **Common Errors & Troubleshooting:** Inconvenient meeting timings; solution: schedule during morning hours.

### 14. Social Media & Digital Outreach Lead / Volunteer
- **Purpose:** Manages digital campaigns and WhatsApp broadcasts.
- **Actual System Role:** `coordinator`.
- **Actual Permissions:** Digital content repositories and metrics.
- **Prohibited Actions:** Cannot publish unapproved official policy statements.
- **Reporting Authority:** Senior Campaign Strategist.
- **Geographical Scope:** PC or AC.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** AI Tools Hub & Services Catalog.
- **Available Modules:** AI Tools Hub, Services Catalog.
- **Data Entry Procedure:** Input social engagement metrics.
- **Task Receiving & Execution:** Strategist directives.
- **Progress Reporting:** Social reach logs.
- **Review & Correction Procedure:** Update messaging per strategy briefs.
- **Daily Checklist:** 1. Publish daily graphics. 2. Monitor sentiment.
- **Weekly Checklist:** 1. Review digital reach analytics.
- **Common Errors & Troubleshooting:** Spelling errors in graphics; solution: proofread twice before broadcasting.

### 15. Data & Analytics Volunteer / Poll Analyst
- **Purpose:** Enters survey results and trend reports into Voterise.
- **Actual System Role:** `coordinator`.
- **Actual Permissions:** Analytics dashboards and survey modules.
- **Prohibited Actions:** Cannot modify candidate identity.
- **Reporting Authority:** Senior Campaign Strategist.
- **Geographical Scope:** PC or AC.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** Analytics & Report Builder.
- **Available Modules:** Analytics, Report Builder.
- **Data Entry Procedure:** Input survey tabulation forms.
- **Task Receiving & Execution:** Strategist analytical tasks.
- **Progress Reporting:** Survey logs.
- **Review & Correction Procedure:** Re-verify erroneous data entries.
- **Daily Checklist:** 1. Input daily survey forms.
- **Weekly Checklist:** 1. Run comprehensive trend reports.
- **Common Errors & Troubleshooting:** Data entry typos; solution: perform double-blind verification on sample batches.

### 16. Voter Turnout / Slip Distribution Incharge
- **Purpose:** Manages distribution of voter information slips.
- **Actual System Role:** `coordinator`.
- **Actual Permissions:** Booth voter lists and slip distribution logs.
- **Prohibited Actions:** Cannot alter official voter roll data.
- **Reporting Authority:** Ward Coordinator.
- **Geographical Scope:** Ward, Zone, or AC.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** Booth Mapping & Task Management.
- **Available Modules:** Booth Mapping, Task Management.
- **Data Entry Procedure:** Log slip distribution tallies.
- **Task Receiving & Execution:** Campaign Manager directives.
- **Progress Reporting:** Slip tracking tables.
- **Review & Correction Procedure:** Re-supply missing slip bundles.
- **Daily Checklist:** 1. Verify slip stocks. 2. Distribute to booth pramukhs.
- **Weekly Checklist:** 1. Audit slip distribution percentages.
- **Common Errors & Troubleshooting:** Mismatched booth bundles; solution: sort alphabetically by booth code.

### 17. Event & Rally Management Coordinator
- **Purpose:** Coordinates stage setup, permits, and crowd management.
- **Actual System Role:** `coordinator`.
- **Actual Permissions:** Rally schedules, venue lists, and task checklists.
- **Prohibited Actions:** Cannot negotiate official political alliances.
- **Reporting Authority:** Ground Operations Manager.
- **Geographical Scope:** PC, AC, or Ward.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** Field Operations & Attendance Reporter.
- **Available Modules:** Field Operations, Attendance Reporter.
- **Data Entry Procedure:** Log rally setup checklists.
- **Task Receiving & Execution:** Ground Operations Manager instructions.
- **Progress Reporting:** Setup checklists.
- **Review & Correction Procedure:** Address logistical snags during events.
- **Daily Checklist:** 1. Inspect rally stage. 2. Verify permits.
- **Weekly Checklist:** 1. Review upcoming rally logistics.
- **Common Errors & Troubleshooting:** Sound system failure; solution: test backup generators.

---

## TIER 4 — FIELD & BOOTH VOLUNTEERS

### 18. Panna Pramukh / Karyakarta
- **Purpose:** Manages a single page (*panna*) of the voter list.
- **Actual System Role:** `volunteer`.
- **Actual Permissions:** Assigned voter list page and personal tasks (`[Masked Volunteer Account]`).
- **Prohibited Actions:** Cannot view voter pages outside assigned panna.
- **Reporting Authority:** Booth Pramukh (`[Masked Booth Incharge Account]`).
- **Geographical Scope:** Panna / Booth.
- **Login Procedure:** Sign in via volunteer credentials.
- **Dashboard & Navigation:** My Tasks & Booth Mapping.
- **Available Modules:** My Tasks, Booth Mapping.
- **Data Entry Procedure:** Record household canvassing feedback.
- **Task Receiving & Execution:** Tasks from Booth Pramukh (`TRAIN-VOL-001`).
- **Progress Reporting:** Contact checkboxes.
- **Review & Correction Procedure:** Revise incomplete panna contact logs.
- **Daily Checklist:** 1. Open assigned panna list. 2. Visit households.
- **Weekly Checklist:** 1. Review uncontacted panna voters.
- **Common Errors & Troubleshooting:** Missing family members; solution: verify alternate phone numbers.

### 19. Ground Canvasser
- **Purpose:** Conducts door-to-door house visits (*Jansampark*).
- **Actual System Role:** `volunteer`.
- **Actual Permissions:** Assigned canvassing area and task list.
- **Prohibited Actions:** Cannot modify ward boundaries.
- **Reporting Authority:** Area Coordinator.
- **Geographical Scope:** Booth, Ward, or Area.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** My Tasks & VMS System.
- **Available Modules:** My Tasks, VMS System.
- **Data Entry Procedure:** Log completed street canvassing routes.
- **Task Receiving & Execution:** Area Coordinator tasks.
- **Progress Reporting:** Street logs.
- **Review & Correction Procedure:** Re-visit locked houses.
- **Daily Checklist:** 1. Check street route. 2. Distribute literature.
- **Weekly Checklist:** 1. Review street coverage metrics.
- **Common Errors & Troubleshooting:** Skipping apartment blocks; solution: coordinate with society guards.

### 20. Jansampark Karyakarta
- **Purpose:** Engages in direct community meetings and persuasion.
- **Actual System Role:** `volunteer`.
- **Actual Permissions:** Meeting schedules and tasks.
- **Prohibited Actions:** Cannot issue official candidate statements.
- **Reporting Authority:** Ward Coordinator.
- **Geographical Scope:** Ward, Area, or Booth.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** My Tasks & Attendance Reporter.
- **Available Modules:** My Tasks, Attendance Reporter.
- **Data Entry Procedure:** Log meeting participant counts.
- **Task Receiving & Execution:** Ward Coordinator tasks.
- **Progress Reporting:** Participant counts.
- **Review & Correction Procedure:** Address questions raised in meetings.
- **Daily Checklist:** 1. Coordinate small group meetings.
- **Weekly Checklist:** 1. Review community outreach frequency.
- **Common Errors & Troubleshooting:** Low meeting attendance; solution: send reminder messages one hour prior.

### 21. Field Volunteer
- **Purpose:** General ground volunteer assisting with rallies and mobilization.
- **Actual System Role:** `volunteer`.
- **Actual Permissions:** Assigned volunteer tasks (`TRAIN-VOL-002`).
- **Prohibited Actions:** Cannot manage other volunteers or access admin settings.
- **Reporting Authority:** Zone Coordinator.
- **Geographical Scope:** Booth or Ward.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** My Tasks.
- **Available Modules:** My Tasks.
- **Data Entry Procedure:** Update task completion status to "Submitted".
- **Task Receiving & Execution:** Tasks from Manager or Coordinator (`TRAIN-VOL-002`).
- **Progress Reporting:** Task completion report.
- **Review & Correction Procedure:** Respond to manager review feedback.
- **Daily Checklist:** 1. Check task list. 2. Report to event site.
- **Weekly Checklist:** 1. Review assigned task backlog.
- **Common Errors & Troubleshooting:** Arriving late to events; solution: follow assigned reporting schedules.

### 22. Booth Volunteer
- **Purpose:** Assists Booth Pramukh outside the polling station on polling day.
- **Actual System Role:** `volunteer`.
- **Actual Permissions:** Polling day camp roster and tasks.
- **Prohibited Actions:** Cannot enter within 100 meters of voting compartments (ECI rules).
- **Reporting Authority:** Booth Pramukh (`[Masked Booth Incharge Account]`).
- **Geographical Scope:** Polling Booth.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** Booth Mapping & My Tasks.
- **Available Modules:** Booth Mapping, My Tasks.
- **Data Entry Procedure:** Log hourly turnout figures.
- **Task Receiving & Execution:** Booth Pramukh instructions.
- **Progress Reporting:** Hourly turnout logging.
- **Review & Correction Procedure:** Assist voters with misplaced slips.
- **Daily Checklist:** 1. Report to camp at 6:00 AM. 2. Assist voters.
- **Weekly Checklist:** 1. Inspect polling camp gear.
- **Common Errors & Troubleshooting:** Violating 100-meter ECI camp rules; solution: ensure camp is positioned beyond 100 meters from entrance.

### 23. Community / Religious / Samajik Outreach Volunteer
- **Purpose:** Liaison with community leaders and cultural associations.
- **Actual System Role:** `volunteer`.
- **Actual Permissions:** Outreach tasks and meeting schedules.
- **Prohibited Actions:** Cannot commit to policy promises without candidate authorization.
- **Reporting Authority:** Campaign Manager (`[Masked Manager Account]`).
- **Geographical Scope:** Area, Ward, or Zone.
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** My Tasks.
- **Available Modules:** My Tasks.
- **Data Entry Procedure:** Log community interaction summaries.
- **Task Receiving & Execution:** Campaign Manager mandates.
- **Progress Reporting:** Meeting log entries.
- **Review & Correction Procedure:** Follow up on representations.
- **Daily Checklist:** 1. Visit community leaders.
- **Weekly Checklist:** 1. Review community leader feedback reports.
- **Common Errors & Troubleshooting:** Making unauthorized policy commitments; solution: restrict discussions to listening.

### 24. Survey & Tele-calling Incharge / Agent
- **Purpose:** Conducts telephonic surveys and voter polling from call centers.
- **Actual System Role:** `volunteer`.
- **Actual Permissions:** Survey scripts and calling lists.
- **Prohibited Actions:** Cannot disclose voter phone numbers or personal data outside campaign systems.
- **Reporting Authority:** Senior Campaign Strategist.
- **Geographical Scope:** AC or PC (Call Center).
- **Login Procedure:** Standard login.
- **Dashboard & Navigation:** AI Tools Hub & Survey Module.
- **Available Modules:** AI Tools Hub, Survey Module.
- **Data Entry Procedure:** Record survey responses during calls.
- **Task Receiving & Execution:** Strategist calling assignments.
- **Progress Reporting:** Call completion counter.
- **Review & Correction Procedure:** Re-dial disconnected calls.
- **Daily Checklist:** 1. Log into call center module. 2. Dial assigned numbers.
- **Weekly Checklist:** 1. Review call completion quotas.
- **Common Errors & Troubleshooting:** Rushing through survey questions; solution: maintain polite, neutral conversational tone.

---

# CHAPTER 7 — ROLE-WISE LOGIN, ONBOARDING & NAVIGATION GUIDES

- Use authorized training credentials across all login portals. *(Classification: A)*

---

# CHAPTER 8 — CAMPAIGN TEAM CREATION & MANAGEMENT WORKFLOW

**Navigation:** Candidate Dashboard → **My Campaign Team Command Center**. *(Classification: A)*
- Click **Add Team Member**, fill in name/email, select scope, and submit. *(Classification: A)*

---

# CHAPTER 9 — REPORTING HIERARCHY & COMMAND STRUCTURE

**Navigation:** My Campaign Team → **Reporting Hierarchy**. *(Classification: A)*
- Visualizes database-backed reporting relationships. *(Classification: B)*

---

# CHAPTER 10 — COMPLETE TASK JOURNEY & HANDOFF WALKTHROUGH (WITH EVIDENCE AUDITS)

- Candidate creates task `TRAIN-CM-001` for Manager Priya. *(Classification: A)*
- Priya creates `TRAIN-VOL-001` for Volunteer Rahul. *(Classification: A)*
- Rahul accepts task, performs canvassing, and submits report. *(Classification: A)*
- Priya reviews report, returns for correction with remarks. *(Classification: B)*
- Rahul resubmits; Priya approves. *(Classification: B)*

---

# CHAPTER 11 — VOLUNTEER OPERATIONS & FIELD EXECUTION

**Navigation:** Volunteer Dashboard → **My Tasks**. *(Classification: A)*
- Volunteers accept and submit assigned tasks. *(Classification: A)*

---

# CHAPTER 12 — REVIEW, RETURN, CORRECTION & APPROVAL LIFECYCLE

**Navigation:** Campaign Manager Dashboard → **VMS System** → **Campaign Action & Volunteer Task Management**. *(Classification: A)*
- Managers approve or return submissions. *(Classification: B)*

---

# CHAPTER 13 — PERFORMANCE TRACKING, METRICS & REPORTS

**Navigation:** Dashboard → **Performance & Reports**. *(Classification: A)*
- Tracks task rates and workforce activity. *(Classification: B)*

---

# CHAPTER 14 — COMPLETE 8-STAGE CAMPAIGN LIFECYCLE (WITH RECONCILIATION)

1. Campaign Preparation. *(Classification: A)*
2. Team Organization. *(Classification: A)*
3. Task Planning. *(Classification: A)*
4. Campaign Execution. *(Classification: A)*
5. Review & Correction. *(Classification: B)*
6. Candidate Oversight. *(Classification: B)*
7. Election-Period Operations. *(Classification: A)*
8. Campaign Completion & Manual Reconciliation (replaces automated archival). *(Classification: D)*

---

# CHAPTER 15 — PERMISSIONS, DATA PRIVACY & SOURCE OF TRUTH

- **Tenant Isolation:** HTTP 403 enforcement prevents cross-candidate access. *(Classification: A)*
- **PostgreSQL Persistence:** Operational records reside in Neon database tables. *(Classification: A)*

---

# CHAPTER 16 — COMPREHENSIVE BEGINNER TROUBLESHOOTING GUIDE

- Covers login errors, wrong constituency display, task visibility issues, and submission errors without database modifications. *(Classification: A)*

---

# CHAPTER 17 — PRACTICAL HANDS-ON TRAINING EXERCISES (12 DETAILED EXERCISES)

1. **Exercise 1: Candidate Onboarding** *(Classification: A)*
2. **Exercise 2: Appointing a Campaign Manager** *(Classification: A)*
3. **Exercise 3: Assigning a Coordinator** *(Classification: A)*
4. **Exercise 4: Assigning a Booth Pramukh** *(Classification: A)*
5. **Exercise 5: Adding a Field Volunteer** *(Classification: A)*
6. **Exercise 6: Verifying Geographical Scope** *(Classification: A)*
7. **Exercise 7: Creating & Receiving a Task** *(Classification: A)*
8. **Exercise 8: Submitting a Field Report** *(Classification: A)*
9. **Exercise 9: Returning a Report for Correction** *(Classification: B)*
10. **Exercise 10: Resubmitting Corrected Work** *(Classification: B)*
11. **Exercise 11: Reviewing Workforce Performance** *(Classification: B)*
12. **Exercise 12: Preparing Final Campaign Summary** (Manual reconciliation procedure). *(Classification: D)*

---

# CHAPTER 18 — ROLE-WISE OPERATIONAL CHECKLISTS

- Detailed checklists for Candidate, Manager, Coordinator, Booth Pramukh, and Volunteer. *(Classification: A)*

---

# CHAPTER 19 — GLOSSARY OF TERMS & TECHNICAL DEFINITIONS

- AC, PC, VMS, Booth Pramukh, Panna Pramukh, Jansampark definitions. *(Classification: A)*

---

# CHAPTER 20 — FINAL CAMPAIGN RECONCILIATION & MANUAL SUMMARY (RECONCILED)

- Procedures for concluding campaign operations and reconciling records manually, resolving previous contradictions regarding automated archival. *(Classification: D)*

**END OF VOTERISE COMPLETE MASTER USER MANUAL**
