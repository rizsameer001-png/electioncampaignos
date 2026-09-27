import fs from 'fs';

const vd = fs.readFileSync('src/components/volunteers/VolunteerDirectory.jsx', 'utf8');
console.log('Includes /api/campaign/designations:', vd.includes('/api/campaign/designations'));
console.log('Includes fetchDesignations:', vd.includes('fetchDesignations') || vd.includes('designations'));
