import fs from 'fs';

let content = fs.readFileSync('src/server/userManualRoutes.js', 'utf8');

const candidateSteps = `    steps: [
      {
        stepNumber: 1,
        title: 'Login & Access Command Center',
        action: 'Log into the platform and navigate to your Candidate Dashboard.',
        detail: 'You will land on the "Command Center" (Overview) tab. Review high-level statistics, quick actions, today\\'s campaign activities, and AI strategy recommendations.',
        subSteps: [
          'Verify your authenticated scope (Read-Only) in the top bar.',
          'Review the AI Strategy widget for immediate daily directives.'
        ],
        tips: ['Use this tab as your daily morning briefing to grasp overall campaign health.']
      },
      {
        stepNumber: 2,
        title: 'Review Campaign Status',
        action: 'Click the "Campaign KPIs" tab.',
        detail: 'Monitor overall Victory Margin Projections, Voter Contact Milestones, Financial Burn Rate, and demographic breakdown of your constituency.',
        subSteps: [
          'Check the "Contacted" vs "Target" voter metrics.',
          'Review the "Budget vs Expenditure" bar chart.'
        ],
        tips: ['If your voter contact rate falls below 60% of the target, shift focus to ground canvassing.']
      },
      {
        stepNumber: 3,
        title: 'Review Managers & Assign Work',
        action: 'Navigate to the "Managers" tab.',
        detail: 'Review the list of assigned Campaign Managers and Ward Coordinators. Click "Create Task" on a specific manager to assign them work.',
        subSteps: [
          'Verify managers covering your key polling booths.',
          'Use the "+ Create Task" modal to assign specific door-to-door quotas or rally mobilization targets.'
        ],
        tips: ['Assign clear deadlines and set task priority to "Urgent" for polling day prep.']
      },
      {
        stepNumber: 4,
        title: 'Review Tasks & Monitor Progress',
        action: 'Open the "Task Center" tab.',
        detail: 'Track personal tasks and tasks assigned to your managers. Review incoming photo proofs submitted by field teams.',
        subSteps: [
          'Filter tasks by "Submitted for Review".',
          'Click to view task details, inspect photo proofs, and either "Approve" or "Reject & Reassign".'
        ],
        tips: ['Timely approval of tasks ensures your managers maintain high velocity scores.']
      },
      {
        stepNumber: 5,
        title: 'Review Intelligence & Use AI Campaign Tools',
        action: 'Navigate to "Surveys & Intel" and "AI Strategy" (Review) tabs.',
        detail: 'Analyze real-time voter sentiment, top public issues, and apply AI-recommended strategic actions to target weak polling booths.',
        subSteps: [
          'Check "Public Issues" tab to see top grievances (e.g., Water Supply, Roads).',
          'Go to "AI Strategy" tab, locate identified Weak Polling Stations, and click "Apply AI Recommendation" to automatically dispatch tactical instructions to your managers.'
        ],
        tips: ['Applying an AI Recommendation automatically creates an urgent task for the relevant ward manager.']
      }
    ]`;

const cmSteps = `    steps: [
      {
        stepNumber: 1,
        title: 'Login & Review Assignments',
        action: 'Log into the platform. Navigate to Campaign Manager Hub.',
        detail: 'Review the header to see your Active Assignment (e.g., General Election) and scoped metrics. Verify your assigned Booths, Volunteers, and Target Voters.',
        subSteps: [
          'Use the top navigation to switch assignments if you manage multiple wards.',
          'Review the high-level KPI cards for total territory progress.'
        ],
        tips: ['Always check your Active Assignment scope before dispatching tasks.']
      },
      {
        stepNumber: 2,
        title: 'Manage Volunteers & Hierarchy',
        action: 'Click "1. My Team" to review your roster. Use "2. Hierarchy Tree" to visualize the chain of command.',
        detail: 'Ensure every polling booth under your jurisdiction has an active Booth President and Panna Pramukhs.',
        subSteps: [
          'Click on any volunteer in "My Team" to view their contact info.',
          'Use the Hierarchy Tree to spot unassigned or unmanned polling booths.'
        ],
        warnings: ['Do not assign tasks to booths lacking a verified Booth President.']
      },
      {
        stepNumber: 3,
        title: 'Assign Ground Work',
        action: 'Click "3. Tasks & Proofs" and select "+ Assign New Field Mission".',
        detail: 'Dispatch door-to-door tasks, slip distributions, or rally mobilization targets to specific volunteers.',
        subSteps: [
          'Select the Target Volunteer from your active roster.',
          'Set a specific door quota (e.g., 50 doors) and an uncompromising deadline.'
        ],
        tips: ['Create tasks before 8:00 AM so volunteers have their daily directives upon waking.']
      },
      {
        stepNumber: 4,
        title: 'Review Tasks & Monitor Progress',
        action: 'In the "Tasks & Proofs" tab, review "Submitted for Review" tasks.',
        detail: 'Inspect submitted photo proofs from volunteers. Click "Approve Proof" or "Reject & Reassign" to ensure data integrity.',
        subSteps: [
          'Verify that photo proofs match the assigned mission (e.g., clear photo of voter slip handover).',
          'Provide clear rejection feedback if reassigning.'
        ],
        tips: ['Review pending task proofs twice daily (12:00 PM and 8:00 PM) so volunteers receive their velocity points without delay.']
      },
      {
        stepNumber: 5,
        title: 'Report & Review Campaign Status',
        action: 'Open "4. Velocity Analytics".',
        detail: 'Analyze task completion rates, top-performing volunteers, and territory burn-down charts to report status to the Candidate.',
        subSteps: [
          'Review the Top Performers leaderboard.',
          'Export the weekly burn-down chart for the central War Room meeting.'
        ]
      }
    ]`;

const candMatch = "    warnings: [\n      'Do not delegate financial bank authorization passwords to field personnel. Retain signing authority.',\n      'Filing deadlines for ECI affidavits are statutory and cannot be extended under any circumstance.'\n    ],\n";
const candEndMatch = "  },\n  {\n    id: 'campaign-manager-operations',";
const candStart = content.indexOf(candMatch) + candMatch.length;
const candEnd = content.indexOf(candEndMatch);
content = content.substring(0, candStart) + candidateSteps + "\n" + content.substring(candEnd);

const cmMatch = "    warnings: [\n      'Do not use generic passwords when creating new volunteer accounts.',\n      'Never share your active manager session with subordinates.'\n    ],\n";
const cmEndMatch = "  },\n  {\n    id: 'volunteer-operations',";
const cmStart = content.indexOf(cmMatch);
if (cmStart !== -1) {
    const startIdx = cmStart + cmMatch.length;
    const endIdx = content.indexOf(cmEndMatch, startIdx);
    if (endIdx !== -1) {
        content = content.substring(0, startIdx) + cmSteps + "\n" + content.substring(endIdx);
    }
} else {
    // maybe it is different for cm. Let's find cm Start safely.
    const cmStartSafe = content.indexOf("    steps: [", content.indexOf("id: 'campaign-manager-operations',"));
    const cmEndSafe = content.indexOf("  },\n  {\n    id: 'volunteer-operations',");
    content = content.substring(0, cmStartSafe) + cmSteps + "\n" + content.substring(cmEndSafe);
}


fs.writeFileSync('src/server/userManualRoutes.js', content, 'utf8');
console.log('Fixed exactly!');
