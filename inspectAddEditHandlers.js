import fs from 'fs';

const content = fs.readFileSync('src/components/volunteers/VolunteerDirectory.jsx', 'utf8');
const lines = content.split('\n');

let inCreate = false;
let inEdit = false;

lines.forEach((line, idx) => {
  if (line.includes('handleCreateVolunteerSubmit') || line.includes('const handleCreateVolunteerSubmit')) {
    console.log(`--- Create Handler Start Line ${idx + 1} ---`);
    inCreate = true;
  }
  if (inCreate && (line.includes('const res = await fetch') || line.includes('fetch(') || line.includes('POST') || line.includes('role:') || line.includes('designation:'))) {
    console.log(`Line ${idx + 1}: ${line.trim()}`);
  }
  if (inCreate && line.includes('setShowAddVolunteerModal(false)')) {
    console.log(`--- Create Handler End Line ${idx + 1} ---`);
    inCreate = false;
  }

  if (line.includes('handleSaveEditVolunteer') || line.includes('const handleSaveEditVolunteer') || line.includes('editVolunteerForm')) {
    if (line.includes('fetch') || line.includes('PUT') || line.includes('role') || line.includes('designation')) {
      console.log(`Edit Line ${idx + 1}: ${line.trim()}`);
    }
  }
});
