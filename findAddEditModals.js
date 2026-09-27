import fs from 'fs';

const content = fs.readFileSync('src/components/volunteers/VolunteerDirectory.jsx', 'utf8');
const lines = content.split('\n');

let inAddModal = false;
let inEditModal = false;

lines.forEach((line, idx) => {
  if (line.includes('Add New Volunteer') || line.includes('Add Volunteer Modal') || line.includes('isAddModalOpen') || line.includes('isAddVolunteerOpen')) {
    console.log(`Add Modal Marker Line ${idx + 1}: ${line.trim()}`);
  }
  if (line.includes('Edit Volunteer') || line.includes('isEditModalOpen') || line.includes('selectedVolunteerForEdit')) {
    console.log(`Edit Modal Marker Line ${idx + 1}: ${line.trim()}`);
  }
});
