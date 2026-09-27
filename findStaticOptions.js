import fs from 'fs';

const vd = fs.readFileSync('src/components/volunteers/VolunteerDirectory.jsx', 'utf8');
const lines = vd.split('\n');

lines.forEach((line, idx) => {
  if (line.includes('<option value="Booth Captain"') || line.includes('<option value="Ground Canvasser"')) {
    console.log(`Line ${idx + 1}: ${line.trim()}`);
  }
});
