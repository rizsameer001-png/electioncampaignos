import fs from 'fs';

const content = fs.readFileSync('src/components/volunteers/VolunteerDirectory.jsx', 'utf8');
const lines = content.split('\n');

lines.forEach((line, idx) => {
  if (line.includes('Enrolled Volunteers') || line.includes('/api/volunteers') || line.includes('getVolunteers') || line.includes('candidateId') || line.includes('role ===') || line.includes('role === \'campaign_manager\'')) {
    console.log(`Line ${idx + 1}: ${line.trim()}`);
  }
});
