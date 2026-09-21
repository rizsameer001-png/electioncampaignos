import fs from 'fs';

let content = fs.readFileSync('src/data/userManualData.js', 'utf8');

// The replacement for admin in campaign-manager failed.
// Let's find it.
const cmStr = `      campaign_manager: {
        designation: 'Ground Operations Director / Territory Manager',
        howToUse: 'Login \\u2192 Campaign Manager Hub \\u2192 Review Assignments \\u2192 Review Tasks \\u2192 Manage Volunteers \\u2192 Assign Ground Work \\u2192 Monitor Progress \\u2192 Update Tasks \\u2192 Report/Review Campaign Status.',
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
      },`;

const start = content.indexOf('      admin: {');
const endString = 'proTips: [';
const end = content.indexOf('      candidate: {', start);
// Find the admin block specifically under campaign-manager. 
// Let's just find the exact string to replace.

const moduleStart = content.indexOf(`id: 'campaign-manager',`);
const adminStart = content.indexOf(`admin: {`, moduleStart);
const nextRoleStart = content.indexOf(`candidate: {`, adminStart);

if (adminStart !== -1 && nextRoleStart !== -1) {
    content = content.substring(0, adminStart) + cmStr + '\n' + content.substring(nextRoleStart);
}

fs.writeFileSync('src/data/userManualData.js', content, 'utf8');
console.log('Fixed campaign_manager role');
