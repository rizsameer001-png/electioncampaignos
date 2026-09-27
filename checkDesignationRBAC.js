import fs from 'fs';

function searchRbac(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  content.split('\n').forEach((line, idx) => {
    if (line.includes('isDeletableUnderCandidateHierarchy') || line.includes('canUserManageMember') || line.includes('tierLevel') || line.includes('tier_level') || line.includes('designation')) {
      if (line.includes('role') || line.includes('function') || line.includes('SuperAdmin') || line.includes('candidate')) {
        console.log(`${filePath}:${idx + 1}: ${line.trim()}`);
      }
    }
  });
}

searchRbac('src/server/authMiddleware.js');
searchRbac('server.js');
searchRbac('src/server/campaignGovernanceRoutes.js');
