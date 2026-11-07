# VOTERISE — MASTER PRACTICAL TRAINING & OPERATIONS GUIDE
## Complete Election Campaign Workflow
**Application:** Voterise — AI Election Campaign OS  
**Training audience:** Candidates, Campaign Managers, Field Volunteers  
**Training method:** Practical, screen-by-screen, click-by-click  
**Purpose:** Train users to operate Voterise from their first login through campaign execution, task assignment, reporting, performance evaluation and final election completion.

---

# PART 1 — UNDERSTANDING THE COMPLETE SYSTEM

## 1.1 Who does what?

| Role | Main responsibility | Authority |
|---|---|---|
| Candidate | Owns the campaign and delegates work | Assigns campaign managers and reviews campaign progress |
| Campaign Manager | Runs assigned campaign operations | Organizes and assigns volunteer work |
| Volunteer | Performs assigned field activities | Accepts, declines, executes and reports assigned work |
| Candidate | Final campaign oversight | Reviews manager reports and overall performance |

### The complete working chain

1. Candidate logs in.
2. Candidate checks their campaign and constituency.
3. Candidate adds or invites Campaign Managers.
4. Campaign Manager logs in and verifies their assignment.
5. Campaign Manager organizes volunteers and their reporting structure.
6. Campaign Manager assigns activities to volunteers.
7. Volunteer logs in and receives the assigned activities.
8. Volunteer accepts or declines an assignment.
9. Volunteer performs the activity and submits a completion report.
10. Campaign Manager reviews the submission.
11. Campaign Manager accepts, rejects or returns the submission for correction, according to the available workflow.
12. Candidate reviews the manager's work and campaign progress.
13. Candidate monitors outstanding assignments and overall team performance.
14. The campaign is closed after the election workflow is completed and outstanding records are reconciled.

**Remember:** An assignment is not the same as completed work. A submitted report is not the same as an accepted report. These must be tracked separately.

---

# PART 2 — TRAINING ENVIRONMENT AND SAMPLE DATA

## 2.1 Training scenario

Use this example throughout the training.

All names and task figures below are illustrative.

| Field | Sample training information |
|---|---|
| Candidate | Training Candidate A |
| Party | Training Party |
| State | Uttar Pradesh |
| District | Lucknow |
| Parliamentary Constituency | Lucknow |
| Assembly Constituency | Lucknow Central |
| Assembly reference | AC-101 |
| Campaign Manager 1 | Priya Sharma |
| Campaign Manager 2 | Aman Kumar |
| Volunteer 1 | Rahul Verma |
| Volunteer 2 | Neha Singh |
| Volunteer 3 | Imran Khan |
| Volunteer 4 | Pooja Gupta |

### Sample team structure

**Candidate A**
- Priya Sharma — Campaign Manager, North Zone.
- Aman Kumar — Campaign Manager, Central Zone.

**Priya Sharma's team**
- Rahul Verma — Field Volunteer.
- Neha Singh — Field Volunteer.

**Aman Kumar's team**
- Imran Khan — Field Volunteer.
- Pooja Gupta — Field Volunteer.

### Training safety

Use an authorized test/staging environment wherever possible.

If training in production:
- Use clearly labelled training activities.
- Use authorized accounts and approved campaign records.
- Do not create fictitious voter identities, EPIC numbers or polling records.
- Do not mark a real assignment complete when the work was not performed.
- Do not use fabricated evidence or reports.
- Do not alter actual candidate ownership or constituency assignments just to demonstrate the workflow.

The sample people above are training examples, not verified Voterise accounts.

---

# PART 3 — CANDIDATE TRAINING: FIRST LOGIN TO CAMPAIGN CONTROL

## 3.1 Candidate login

**Objective:** Log in and confirm that the candidate has access to their own campaign.

### Step-by-step

1. Open the Voterise application website.
2. Click **Login**.
3. Enter the candidate's registered email address.
4. Enter the password.
5. Complete OTP verification if enabled.
6. Click **Verify / Login**.
7. Wait for the Candidate Dashboard to load.
8. Check the logged-in profile.
9. Confirm the candidate's name.
10. Confirm the political party.
11. Confirm the state, district and constituency.

### Training example

- Login: Authorized Training Candidate A account.
- Expected dashboard: Candidate Dashboard.
- Expected constituency: Lucknow Central.
- Expected role: Candidate.

### Practical verification

The candidate must verify:

- Is the correct candidate name displayed?
- Is the correct constituency displayed?
- Is the correct party displayed?
- Can the candidate see their own campaign team?
- Can the candidate access their assigned campaign modules?

**Important:** If the candidate sees another candidate's constituency, another campaign's team or incorrect geographical information, stop training and report the issue. Do not continue with incorrect campaign ownership.

## 3.2 Understand the Candidate Dashboard

After login, the candidate should learn the dashboard before assigning any work.

Explore the available modules and identify:

1. Campaign overview.
2. Campaign Team / My Campaign Team.
3. Campaign Managers.
4. Volunteers.
5. Campaign Tasks / Mandates.
6. Field Operations.
7. VMS System.
8. Booth Mapping.
9. Attendance and Rally Reports.
10. Live GPS and Field Coverage, where authorized.
11. Performance and reports.
12. Campaign finance, where authorized.

### Candidate's first exercise

Open each available module and identify:

- What information is displayed?
- Which information is editable?
- Which actions are available?
- Which actions are restricted?
- Which reports are available?

Do not assume that viewing a module gives permission to modify it.

## 3.3 Open My Campaign Team Command Center

**Navigation:**

Candidate Dashboard → My Campaign Team / Campaign Team Command Center.

Explore these tabs where available:

| Tab | What the candidate learns |
|---|---|
| Volunteers | View the volunteer directory |
| Campaign Team | View the overall workforce |
| Campaign Managers | View managers assigned to the campaign |
| Reporting Hierarchy | Understand who reports to whom |
| Pending Approvals & Invites | Monitor invitations and approval requests |
| Assignment Audit Trail | Review recorded assignment actions |

### Practical exercise

1. Open Campaign Team.
2. Check the total workforce.
3. Open Campaign Managers.
4. Review the manager directory.
5. Open Volunteers.
6. Check volunteer status.
7. Open Reporting Hierarchy.
8. Confirm the reporting structure.
9. Open Pending Approvals & Invites.
10. Identify outstanding invitations.
11. Open Assignment Audit Trail.
12. Review the recorded assignment history.

**Expected result:** The candidate understands the workforce and knows where to manage and monitor it.

## 3.4 Candidate adds a Campaign Manager

**Navigation:**

Candidate Dashboard → My Campaign Team → Campaign Managers → Add Team Member.

Depending on the available interface, this may be shown as Centralized Add Team Member.

### Step-by-step

1. Click **Add Team Member**.
2. Select the appropriate personnel type: Campaign Manager.
3. Enter the person's name.
4. Enter their registered email or required contact information.
5. Select their designation if requested.
6. Select the correct geographical scope.
7. Verify the state.
8. Verify the district.
9. Select the Parliamentary Constituency (PC).
10. Select the Assembly Constituency (AC).
11. Select the appropriate ward or geographical assignment where supported.
12. Verify the assignment summary.
13. Choose the appropriate available onboarding method:
    - Direct Add (Immediate Active), if authorized.
    - Send Official Invitation (Verification), if the person must accept an invitation.
14. Review all details.
15. Submit the form.

### Sample manager entry

| Field | Example |
|---|---|
| Name | Priya Sharma |
| Role | Campaign Manager |
| Email | priya.training@example.com |
| Zone/Area | North Zone |
| State | Uttar Pradesh |
| District | Lucknow |
| PC | Lucknow |
| AC | Lucknow Central |
| Status | Invited / Active, according to onboarding method |

### After adding

1. Return to Campaign Managers.
2. Search for Priya Sharma.
3. Verify the displayed role.
4. Verify her geographical assignment.
5. Check whether the account is Active or Invitation Pending.
6. If invited, ask the user to complete the official onboarding process.
7. Confirm that the manager can log in.
8. Verify that the manager sees the correct candidate and campaign.

**Training checkpoint:** Candidate A must see Priya Sharma as a manager under the correct campaign, and Priya must not see another candidate's campaign.

## 3.5 Candidate assigns work to Campaign Managers

**Navigation:**

Candidate Dashboard → Campaign Tasks / Mandates → Create or Assign, depending on the available interface.

The candidate should create clear operational objectives before delegating.

### Sample manager assignment

**Assignment ID:** TRAIN-CM-001

**Title:** North Zone Field Operations Preparation

**Assigned to:** Priya Sharma

**Objective:** Organize the assigned team, verify the operational reporting structure, and submit a zone-level readiness report.

**Sample deliverables:**

1. Verify the assigned team directory.
2. Confirm volunteer onboarding.
3. Review assigned geographical coverage.
4. Prepare a team deployment plan.
5. Submit a progress report.
6. Report missing resources or unresolved issues.

### Steps

1. Open the appropriate campaign task or mandate module.
2. Click Create Assignment, if available.
3. Enter the assignment title.
4. Enter the objective.
5. Select Priya Sharma.
6. Set the permitted geographical scope.
7. Set the priority.
8. Enter the deadline.
9. Add the expected deliverables.
10. Review the assignment.
11. Submit or publish it.
12. Check the assignment status.
13. Confirm that the manager can see the assignment.

**Expected result:** Priya Sharma receives an official assignment from Candidate A.

---

# PART 4 — CAMPAIGN MANAGER TRAINING

## 4.1 Campaign Manager first login

**Objective:** Learn to operate the campaign using the manager's own account.

### Step-by-step

1. Open Voterise.
2. Click Login.
3. Enter the registered Campaign Manager email.
4. Enter the password.
5. Complete OTP verification if required.
6. Click Login.
7. Wait for the Campaign Manager Dashboard.
8. Verify the displayed name.
9. Verify the reporting candidate.
10. Verify the assigned constituency.
11. Verify the assigned geographical scope.

### Training example

- User: Priya Sharma.
- Role: Campaign Manager.
- Reporting authority: Training Candidate A.
- Assignment: North Zone.
- Constituency: Lucknow Central.

### Manager verification checklist

- Correct account?
- Correct candidate?
- Correct constituency?
- Correct manager designation?
- Correct geographical scope?
- Correct team directory?

If any answer is incorrect, stop and report it.

## 4.2 Campaign Manager checks assigned work

**Navigation:**

Campaign Manager Dashboard → Campaign Tasks / Assigned Mandates.

### Steps

1. Open the dashboard.
2. Find Assigned Tasks or Campaign Mandates.
3. Open the task received from Candidate A.
4. Read the complete assignment.
5. Review the deadline.
6. Check the geographical scope.
7. Check the expected deliverables.
8. Review any instructions.
9. Use the available acceptance or acknowledgement action, if provided.
10. Check the updated task status.

### Sample task

TRAIN-CM-001 — North Zone Field Operations Preparation.

The manager should understand what must be delivered before assigning subordinate tasks.

## 4.3 Campaign Manager manages volunteers

**Navigation:**

Campaign Manager Dashboard → VMS System → Onboarding & Directory / Volunteer Directory.

The exact tab availability depends on the manager's permissions.

### Steps

1. Open VMS System.
2. Open Onboarding & Directory.
3. Review the volunteer directory.
4. Check whether existing volunteers are already assigned.
5. Identify volunteers within the manager's permitted scope.
6. Add or invite a volunteer using the authorized onboarding process.
7. Enter the volunteer's details.
8. Select the appropriate role.
9. Verify geographical assignment.
10. Submit the invitation or direct-add action, where authorized.
11. Verify the account's status.
12. Confirm that the volunteer can log in.

### Sample volunteer records

| Name | Email | Designation | Team |
|---|---|---|---|
| Rahul Verma | rahul.training@example.com | Field Volunteer | North Zone |
| Neha Singh | neha.training@example.com | Field Volunteer | North Zone |

**Important:** Do not give a volunteer Campaign Manager or Candidate permissions simply to complete an onboarding exercise.

## 4.4 Campaign Manager organizes the reporting hierarchy

**Navigation:**

Campaign Team → Reporting Hierarchy.

The illustrative organizational structure is:

Candidate Apex  
↓  
Campaign Managers  
↓  
Assembly Coordinators  
↓  
Mandal / Sector Karyakartas  
↓  
Booth Pramukhs  
↓  
Panna Pramukhs and Field Volunteers

### Training steps

1. Open Reporting Hierarchy.
2. Find the manager's own position.
3. Identify the team members reporting to the manager.
4. Check the available designations.
5. Verify geographical assignments.
6. Confirm that each subordinate has the correct reporting authority.
7. Identify any missing reporting relationships.
8. Report any issue to the candidate.

The reporting hierarchy must reflect actual database-backed organizational relationships. A displayed hierarchy alone does not establish an assignment.

## 4.5 Campaign Manager assigns work to Volunteers

**Navigation:**

VMS System → Campaign Action & Volunteer Task Management.

This is the most important practical training exercise.

### Sample volunteer assignment

**Assignment ID:** TRAIN-VOL-001

**Title:** Assigned Area Field Activity Report

**Assigned by:** Priya Sharma

**Assigned to:** Rahul Verma

**Objective:** Conduct the approved training field activity within the assigned geographical scope and submit an accurate activity report.

**Sample deliverables:**

1. Confirm the assigned area.
2. Record the activity date.
3. Record the actual activity performed.
4. Record the number of interactions or activities only when actually verified.
5. Submit a factual activity summary.
6. Attach permitted evidence if the application supports it.
7. Submit the report for manager review.

### Step-by-step assignment

1. Open VMS System.
2. Open Campaign Action & Volunteer Task Management.
3. Find Assign Campaign Action or the equivalent task-creation action.
4. Click the available creation button.
5. Enter the assignment title.
6. Enter the description.
7. Select the appropriate volunteer.
8. Confirm the assigned geographical scope.
9. Select the priority.
10. Set the deadline.
11. Enter expected deliverables.
12. Check the assignment details.
13. Submit the assignment.
14. Open the task list.
15. Confirm that the task appears against Rahul Verma.
16. Verify its initial status.

### Sample assignment

| Field | Sample |
|---|---|
| ID | TRAIN-VOL-001 |
| Task | Assigned Area Field Activity Report |
| Manager | Priya Sharma |
| Volunteer | Rahul Verma |
| Priority | Normal |
| Due date | 10 November 2026 |
| Initial status | Assigned |

### Repeat the exercise

Assign another task:

- ID: TRAIN-VOL-002
- Task: Team Activity Documentation
- Manager: Priya Sharma
- Volunteer: Neha Singh
- Due date: 10 November 2026

**Expected result:** Two different volunteers receive two distinct assignments, with the correct manager and candidate ownership.

## 4.6 Campaign Manager monitors volunteer activity

**Navigation:**

VMS System → Volunteer Roster Table / Campaign Action & Volunteer Task Management.

### Steps

1. Open Volunteer Roster.
2. Search Rahul Verma.
3. Check account status.
4. Check team assignment.
5. Check geographical scope.
6. Open assigned tasks.
7. Review task status.
8. Identify accepted assignments.
9. Identify declined assignments.
10. Identify pending assignments.
11. Identify submitted reports.
12. Identify overdue assignments.

### Other useful VMS modules

- Booth Mapping — inspect authorized geographical assignments.
- Attendance & Rally Reports — review recorded attendance and rally reports.
- Live GPS & Field Coverage — review authorized live field coverage.
- Roles & Permissions — understand what the manager and volunteers can access.

Live GPS must only be used with appropriate authorization, notice and consent. Do not treat an offline or missing GPS record as proof that work was not performed.

---

# PART 5 — VOLUNTEER TRAINING

## 5.1 Volunteer first login

**Objective:** Teach a volunteer to use Voterise independently.

### Step-by-step

1. Open Voterise.
2. Click Login.
3. Enter the registered volunteer email.
4. Enter the password.
5. Complete OTP verification if enabled.
6. Click Login.
7. Wait for the Volunteer Dashboard.
8. Verify the volunteer's name.
9. Verify the reporting manager.
10. Verify the candidate.
11. Verify the assigned geographical scope.

### Sample training account

| Field | Example |
|---|---|
| Name | Rahul Verma |
| Role | Field Volunteer |
| Reporting Manager | Priya Sharma |
| Candidate | Training Candidate A |
| Assigned area | North Zone |
| Account status | Active |

## 5.2 Volunteer checks assigned tasks

**Navigation:**

Volunteer Dashboard → My Tasks / Assigned Campaign Actions.

### Steps

1. Open My Tasks.
2. Review the task list.
3. Identify the newest assignment.
4. Open TRAIN-VOL-001.
5. Read the full task description.
6. Check the assigned manager.
7. Check the due date.
8. Check the assigned area.
9. Read the deliverables.
10. Select Accept, if available and appropriate.

If the volunteer cannot undertake the task:

1. Open the task.
2. Select Decline, if available.
3. Provide the actual reason.
4. Submit the response.
5. Verify the status.

**Important:** Accepting a task does not mean the task is complete.

## 5.3 Volunteer executes the assigned activity

After accepting the task:

1. Open My Tasks.
2. Select the accepted assignment.
3. Review the instructions again.
4. Perform the authorized activity.
5. Record the actual date and activity.
6. Enter factual observations.
7. Record actual quantities only when supported.
8. Upload permitted evidence, if requested.
9. Check the submitted information.
10. Click Submit Report / Mark for Review, or the actual equivalent action available.
11. Verify the submission status.

### Sample report — TRAIN-VOL-001

| Field | Training example |
|---|---|
| Task ID | TRAIN-VOL-001 |
| Volunteer | Rahul Verma |
| Activity | Training field activity documentation |
| Activity date | 10 November 2026 |
| Report | Activity completed as instructed in the training exercise |
| Evidence | Training-only document, where supported |
| Submission status | Submitted for review |

This is a demonstration template. Only submit it after performing the actual exercise.

## 5.4 Volunteer handles rejected or returned tasks

Suppose Rahul submits an incomplete report.

The manager returns it for correction.

### Steps

1. Open My Tasks.
2. Find the returned assignment.
3. Open the manager's review comments.
4. Read the correction instructions.
5. Make the required corrections.
6. Add the missing factual information.
7. Resubmit the report.
8. Check the new status.

**Training objective:** Volunteers must understand that rejected or returned work requires attention. They should not create a duplicate assignment simply because a report needs correction.

---

# PART 6 — CAMPAIGN MANAGER REVIEWS VOLUNTEER WORK

## 6.1 Open submitted reports

**Navigation:**

Campaign Manager Dashboard → VMS System → Campaign Action & Volunteer Task Management / Volunteer Roster.

### Steps

1. Log in as Priya Sharma.
2. Open the assigned task list.
3. Find submitted volunteer reports.
4. Open Rahul Verma's TRAIN-VOL-001.
5. Read the report.
6. Check the activity date.
7. Check the assigned area.
8. Verify that the deliverables are present.
9. Review supporting evidence, if available.
10. Compare the report against the original assignment.

## 6.2 Accept a completed task

If the report is accurate and complete:

1. Open the submitted report.
2. Review all deliverables.
3. Select Accept / Approve, if that action is provided.
4. Enter review remarks where supported.
5. Submit the review.
6. Verify that the accepted status is recorded.

### Sample review

| Field | Value |
|---|---|
| Task | TRAIN-VOL-001 |
| Volunteer | Rahul Verma |
| Reviewer | Priya Sharma |
| Decision | Accepted |
| Remarks | Training report complete and verified |

## 6.3 Reject or return an incomplete task

Suppose Neha's report is missing required information.

### Steps

1. Open TRAIN-VOL-002.
2. Read the submitted report.
3. Identify the missing deliverable.
4. Select Reject / Return for Correction, according to the actual available workflow.
5. Enter a clear reason.
6. Submit the review.
7. Confirm that the decision is recorded.
8. Check whether the volunteer can see the review comments.

### Sample review

| Field | Value |
|---|---|
| Task | TRAIN-VOL-002 |
| Volunteer | Neha Singh |
| Reviewer | Priya Sharma |
| Decision | Returned for correction |
| Remarks | Please complete the missing activity documentation |

**Difference between rejection and correction:** A final rejection and a request to correct and resubmit are not necessarily the same status. Use the application's actual status definitions and do not assume they are interchangeable.

## 6.4 Campaign Manager prepares a report for the candidate

After reviewing the volunteer submissions:

1. Open the manager's assigned campaign task.
2. Review the status of all subordinate assignments.
3. Count accepted reports.
4. Count pending reports.
5. Count rejected or returned reports.
6. Identify overdue tasks.
7. Record unresolved issues.
8. Prepare a factual summary.
9. Submit the manager-level report.
10. Verify that Candidate A can access it.

### Sample manager report

**Report ID:** TRAIN-MGR-001

**Manager:** Priya Sharma

**Candidate:** Training Candidate A

| Performance item | Training figure |
|---|---:|
| Volunteers assigned | 2 |
| Tasks issued | 2 |
| Reports submitted | 2 |
| Accepted | 1 |
| Returned for correction | 1 |
| Pending | 0 |
| Overdue | 0 |

These figures are illustrative and must not be entered as actual performance unless verified by real application records.

---

# PART 7 — CANDIDATE REVIEWS CAMPAIGN MANAGERS

## 7.1 Candidate opens manager performance

**Navigation:**

Candidate Dashboard → My Campaign Team → Campaign Managers / Performance / Reports.

The exact report location depends on the enabled dashboard features.

### Steps

1. Log in as Training Candidate A.
2. Open My Campaign Team.
3. Open Campaign Managers.
4. Select Priya Sharma.
5. Review her assignment.
6. Open the manager's progress report.
7. Review the assigned team.
8. Review volunteer activity.
9. Check accepted reports.
10. Check returned reports.
11. Check pending assignments.
12. Check overdue work.
13. Review any unresolved issues.

## 7.2 Candidate reviews manager submissions

For each manager-level assignment:

1. Open the original candidate assignment.
2. Check the manager's submitted deliverables.
3. Compare the report against the objective.
4. Check whether all subordinate tasks are accounted for.
5. Check whether pending and rejected work is disclosed.
6. Verify the report evidence.
7. Accept, return or reject the manager's report according to the authorized workflow.
8. Record review remarks.
9. Verify the final recorded status.

### Sample candidate review

| Field | Example |
|---|---|
| Assignment | TRAIN-CM-001 |
| Manager | Priya Sharma |
| Reports reviewed | 2 |
| Accepted volunteer reports | 1 |
| Returned reports | 1 |
| Candidate decision | Accepted with one outstanding correction |
| Remarks | Manager report received; one volunteer correction remains outstanding |

The candidate must not mark an incomplete volunteer task as accepted merely because the manager submitted a summary.

## 7.3 Candidate compares managers

Example:

| Measure | Priya Sharma | Aman Kumar |
|---|---:|---:|
| Assigned volunteers | 2 | 2 |
| Tasks assigned | 2 | 2 |
| Reports submitted | 2 | 1 |
| Accepted | 1 | 1 |
| Returned | 1 | 0 |
| Pending | 0 | 1 |

This is sample training information only.

The candidate should use the actual dashboard and database-backed reports for real performance comparisons.

---

# PART 8 — COMPLETE TASK STATUS AND PERFORMANCE MANAGEMENT

## 8.1 Understand task statuses

The training must distinguish the following stages. Actual status names must match the application.

| Status | Meaning | Responsible person |
|---|---|---|
| Draft | Task not yet published | Creator |
| Assigned | Task allocated to a person | Assigning authority |
| Pending Acceptance | Awaiting recipient response | Recipient |
| Accepted | Recipient agrees to undertake it | Recipient |
| Declined | Recipient cannot undertake it | Recipient |
| In Progress | Work has started | Recipient |
| Submitted | Work submitted for review | Recipient |
| Under Review | Manager or authorized reviewer is checking it | Reviewer |
| Returned | Corrections required | Recipient |
| Rejected | Submission not accepted | Reviewer |
| Accepted / Approved | Submission has passed review | Reviewer |
| Completed | Completion condition has been met | According to application rules |
| Overdue | Deadline passed without the required completion | System |

A task may have multiple status stages. Do not combine the recipient's acceptance with the manager's approval or final completion.

## 8.2 Sample complete task journey

**TRAIN-VOL-003 — Training Activity Report**

| Stage | Action | Responsible role |
|---|---|---|
| 1 | Create task | Campaign Manager |
| 2 | Assign task | Campaign Manager |
| 3 | Receive task | Volunteer |
| 4 | Accept task | Volunteer |
| 5 | Execute activity | Volunteer |
| 6 | Submit report | Volunteer |
| 7 | Review report | Campaign Manager |
| 8 | Return for correction | Campaign Manager |
| 9 | Correct report | Volunteer |
| 10 | Resubmit report | Volunteer |
| 11 | Accept report | Campaign Manager |
| 12 | Include in manager summary | Campaign Manager |
| 13 | Review summary | Candidate |
| 14 | Record final oversight decision | Candidate, within permissions |

## 8.3 Performance evaluation

Performance should be calculated from recorded application activity, not manually invented numbers.

Recommended measures:

**Task acceptance rate**

Accepted assignments ÷ assignments requiring a response × 100.

**Task submission rate**

Submitted assignments ÷ assignments accepted × 100.

**Approval rate**

Approved submissions ÷ submissions reviewed × 100.

**On-time completion rate**

Approved tasks completed by deadline ÷ tasks due in the reporting period × 100.

**Correction rate**

Returned submissions ÷ submissions reviewed × 100.

Show the numerator, denominator and reporting period with every percentage. Exclude cancelled tasks and distinguish tasks that have not yet reached their deadline.

### Sample performance calculation

Suppose a manager has:

- 10 assignments requiring a response.
- 8 accepted.
- 6 accepted assignments submitted.
- 5 reports approved.
- 4 approved reports submitted before their deadlines.

Then:

- Acceptance rate = 80%.
- Submission rate = 75%.
- Approval rate = 83.33%.
- On-time completion rate = 80%.

These are training calculations, not actual Voterise statistics.

---

# PART 9 — COMPLETE ELECTION CAMPAIGN WORKFLOW

## 9.1 Campaign preparation

**Candidate responsibilities**

1. Verify candidate identity.
2. Verify party and constituency.
3. Review campaign objectives.
4. Review the organizational team.
5. Appoint authorized campaign managers.
6. Set reporting responsibilities.
7. Review geographical assignments.
8. Establish deadlines and reporting expectations.

**Manager responsibilities**

1. Verify the manager account.
2. Review the candidate's instructions.
3. Verify volunteer onboarding.
4. Organize the assigned team.
5. Confirm authorized geographical coverage.
6. Prepare operational readiness reports.

**Volunteer responsibilities**

1. Log in.
2. Verify the reporting manager.
3. Review assigned tasks.
4. Complete required training.
5. Confirm availability.

## 9.2 Campaign execution

1. Candidate issues campaign assignments.
2. Managers receive assignments.
3. Managers distribute authorized tasks.
4. Volunteers accept assignments.
5. Volunteers execute assigned activities.
6. Volunteers submit factual reports.
7. Managers review reports.
8. Managers return incomplete reports.
9. Volunteers correct and resubmit.
10. Managers submit consolidated reports.
11. Candidate reviews progress.
12. Outstanding issues are assigned for resolution.

## 9.3 Election-period operations

During the election period, maintain accurate records of:

- Campaign task status.
- Workforce attendance.
- Authorized field activity.
- Assigned geographical coverage.
- Completed and pending reports.
- Resource requests.
- Incident and issue reporting.
- Compliance-related records.
- Authorized polling-day operational duties.

All activities must comply with applicable election laws, Election Commission directions, privacy requirements and campaign permissions.

## 9.4 Polling-day operations

Use Voterise to coordinate only authorized campaign operations.

### Candidate

1. Open the campaign dashboard.
2. Review manager availability.
3. Review operational status.
4. Monitor authorized reports.
5. Review escalated issues.
6. Ensure outstanding responsibilities are assigned.

### Campaign Manager

1. Open assigned operational tasks.
2. Verify authorized team availability.
3. Monitor task progress.
4. Review incoming reports.
5. Escalate unresolved issues.
6. Submit accurate status summaries.

### Volunteer

1. Log in.
2. Review authorized assignments.
3. Follow lawful instructions.
4. Submit factual completion reports.
5. Report operational problems through the designated channel.

Do not use campaign records to collect or disclose an individual's vote choice. Voter privacy, ballot secrecy and applicable restrictions on campaign activity near polling stations must be respected.

## 9.5 After polling and election completion

The campaign must not be considered complete simply because polling has ended.

### Candidate final checklist

1. Review all campaign assignments.
2. Identify incomplete tasks.
3. Review manager reports.
4. Review volunteer submissions.
5. Resolve outstanding corrections.
6. Review attendance and activity records.
7. Verify the assignment audit trail.
8. Review campaign performance.
9. Reconcile authorized operational records.
10. Record outstanding issues and their owners.
11. Complete the final campaign review.
12. Close or archive the campaign only through the authorized application workflow.

### Final campaign report

Recommended report sections:

- Candidate and constituency details.
- Campaign period.
- Campaign managers.
- Workforce summary.
- Total assignments.
- Accepted assignments.
- Declined assignments.
- Submitted reports.
- Approved reports.
- Rejected and returned reports.
- Pending tasks.
- Overdue tasks.
- Manager performance.
- Volunteer performance.
- Attendance and activity summary.
- Audit trail.
- Outstanding matters.
- Final closure status.

Do not present a campaign activity report as an election result. Official election results must come from the appropriate official election authority.

---

# PART 10 — PRACTICAL HANDS-ON TRAINING EXERCISE

## 10.1 One complete exercise for all three roles

This exercise should be performed with separate authorized candidate, manager and volunteer accounts.

### Exercise A — Candidate

1. Log in as Training Candidate A.
2. Open My Campaign Team.
3. Add or select an authorized training Campaign Manager.
4. Verify the manager's geographical scope.
5. Create TRAIN-CM-001.
6. Assign it to Priya Sharma.
7. Verify that the assignment is recorded.

**Expected result:** Manager receives the candidate's assignment.

### Exercise B — Campaign Manager

1. Log in as Priya Sharma.
2. Open Assigned Campaign Tasks.
3. Find TRAIN-CM-001.
4. Acknowledge or accept it where available.
5. Open VMS System.
6. Open Onboarding & Directory.
7. Verify Rahul and Neha.
8. Open Campaign Action & Volunteer Task Management.
9. Create TRAIN-VOL-001.
10. Assign it to Rahul.
11. Create TRAIN-VOL-002.
12. Assign it to Neha.
13. Verify both assignments.

**Expected result:** Both volunteers receive their own tasks.

### Exercise C — Volunteer Rahul

1. Log in as Rahul Verma.
2. Open My Tasks.
3. Open TRAIN-VOL-001.
4. Review the instructions.
5. Accept the task.
6. Perform the training exercise.
7. Submit the report.
8. Verify the Submitted status.

**Expected result:** Priya can see Rahul's submitted report.

### Exercise D — Volunteer Neha

1. Log in as Neha Singh.
2. Open My Tasks.
3. Open TRAIN-VOL-002.
4. Accept the assignment.
5. Submit an incomplete training report deliberately, clearly labelled as a test exercise.
6. Verify the submitted status.

**Expected result:** Priya can review both volunteer submissions.

### Exercise E — Campaign Manager review

1. Log in as Priya.
2. Open submitted tasks.
3. Review Rahul's report.
4. Accept Rahul's complete report.
5. Review Neha's report.
6. Return Neha's report for correction, where supported.
7. Enter a review comment.
8. Verify both review decisions.
9. Prepare the manager summary.
10. Submit TRAIN-MGR-001.

**Expected result:** The system records one accepted submission and one returned submission.

### Exercise F — Candidate final review

1. Log in as Training Candidate A.
2. Open Campaign Managers.
3. Select Priya Sharma.
4. Open the manager's report.
5. Verify the original candidate assignment.
6. Check both volunteer tasks.
7. Verify Rahul's accepted report.
8. Verify Neha's returned report.
9. Review the manager's summary.
10. Record the candidate's authorized review decision.
11. Confirm that the reporting chain is visible.

**Expected result:** Candidate can trace the original assignment, the manager's delegation, the volunteer submissions and the manager's review.

### Exercise G — Complete correction cycle

1. Log in as Neha.
2. Open the returned task.
3. Read Priya's review remarks.
4. Correct the report using the actual training exercise.
5. Resubmit it.
6. Log in as Priya.
7. Review the corrected report.
8. Accept it if it now meets the requirements.
9. Log in as Candidate A.
10. Review the updated manager report.
11. Verify that the final status and audit history are consistent.

**Expected result:** The complete assignment, correction and approval cycle is demonstrated.

---

# PART 11 — FINAL TRAINING EXAMINATION

Every participant should demonstrate their role independently.

## Candidate examination

- [ ] Log in successfully.
- [ ] Verify candidate identity and constituency.
- [ ] Open Campaign Team.
- [ ] Review Campaign Managers.
- [ ] Verify the reporting hierarchy.
- [ ] Create a manager assignment.
- [ ] Monitor the assignment.
- [ ] Review manager performance.
- [ ] Review task submissions.
- [ ] Complete final campaign oversight.

## Campaign Manager examination

- [ ] Log in successfully.
- [ ] Verify reporting candidate.
- [ ] Open assigned mandates.
- [ ] Verify volunteer directory.
- [ ] Review reporting hierarchy.
- [ ] Assign a task to a volunteer.
- [ ] Monitor acceptance.
- [ ] Review a submitted report.
- [ ] Return an incomplete report.
- [ ] Accept a corrected report.
- [ ] Submit a manager summary.

## Volunteer examination

- [ ] Log in successfully.
- [ ] Verify assigned manager.
- [ ] Open My Tasks.
- [ ] Accept an assignment.
- [ ] Understand the deadline.
- [ ] Perform an assigned exercise.
- [ ] Submit a report.
- [ ] Read review remarks.
- [ ] Correct a returned report.
- [ ] Resubmit the report.
- [ ] Verify the final status.

---

# PART 12 — TRAINING COMPLETION AND SUCCESS CRITERIA

The training is complete only when all three roles can independently demonstrate the end-to-end workflow.

| Verification | Required outcome |
|---|---|
| Candidate identity | Correct candidate and constituency |
| Manager onboarding | Correct candidate ownership |
| Volunteer onboarding | Correct manager and team |
| Assignment | Correct task ownership |
| Volunteer acceptance | Recorded response |
| Task execution | Actual activity recorded |
| Submission | Report available to reviewer |
| Manager review | Decision and remarks recorded |
| Correction cycle | Returned work can be resubmitted |
| Candidate review | Manager-level reporting visible |
| Performance | Derived from actual recorded activities |
| Audit trail | Assignment and review history preserved |
| Campaign closure | Outstanding matters reconciled |

**Final training principle:**

Candidate assigns → Campaign Manager organizes → Volunteer executes → Campaign Manager verifies → Candidate reviews → Campaign closes.

The same task must be traceable from creation to final disposition. No duplicate task system, no fabricated completion figures, no local-only operational records and no bypassing of role permissions.

**END OF MASTER PRACTICAL TRAINING & OPERATIONS GUIDE**
