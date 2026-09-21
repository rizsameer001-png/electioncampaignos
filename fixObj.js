import fs from 'fs';

let content = fs.readFileSync('src/server/userManualRoutes.js', 'utf8');

const cmObj = `  {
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
      'Do not use generic passwords when creating new volunteer accounts.',
      'Never share your active manager session with subordinates.'
    ],
    steps: [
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
    ]
  },`;

const lines = content.split('\n');
// find the index of "id: 'campaign-manager-operations'"
let startIdx = lines.findIndex(l => l.includes("id: 'campaign-manager-operations'"));
// it's actually 1 line above
startIdx--;
let endIdx = lines.findIndex(l => l.includes("id: 'volunteer-ground-missions'"));
endIdx--;

const newLines = [...lines.slice(0, startIdx), cmObj, ...lines.slice(endIdx)];

fs.writeFileSync('src/server/userManualRoutes.js', newLines.join('\n'), 'utf8');
console.log('Fixed');
