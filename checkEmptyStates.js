import fs from 'fs';

const vmsFiles = [
  'src/components/VolunteerOnboarding.jsx',
  'src/components/volunteers/VolunteerDirectory.jsx',
  'src/components/VolunteerTaskAssignment.jsx',
  'src/components/BoothMapping.jsx',
  'src/components/AttendanceReporter.jsx',
  'src/components/volunteers/VolunteerGpsStatusMap.jsx',
  'src/components/volunteers/VolunteerRolesPermissionsCharter.jsx',
  'src/components/volunteers/VolunteerRosterTable.jsx'
];

vmsFiles.forEach(file => {
  if (!fs.existsSync(file)) {
    console.log(`FILE NOT FOUND: ${file}`);
    return;
  }
  const content = fs.readFileSync(file, 'utf8');
  console.log(`=== ${file} (${content.split('\n').length} lines) ===`);
  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    if (line.includes('mock') || line.includes('INITIAL_') || line.includes('DEFAULT_') || line.includes('fallback') || line.includes('No volunteers found') || line.includes('No data')) {
      console.log(`  Line ${idx + 1}: ${line.trim()}`);
    }
  });
});
