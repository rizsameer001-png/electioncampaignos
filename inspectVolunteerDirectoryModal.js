import fs from 'fs';

const content = fs.readFileSync('src/components/volunteers/VolunteerDirectory.jsx', 'utf8');
const lines = content.split('\n');

lines.forEach((line, idx) => {
  if (line.includes('designation') || line.includes('Designation') || line.includes('newVolunteerForm') || line.includes('editVolunteerForm') || line.includes('Add New Volunteer') || line.includes('Edit Volunteer')) {
    if (line.includes('select') || line.includes('option') || line.includes('map(') || line.includes('const [') || line.includes('useEffect') || line.includes('fetch(') || line.includes('CADRE') || line.includes('ROLES')) {
      console.log(`Line ${idx + 1}: ${line.trim()}`);
    }
  }
});
