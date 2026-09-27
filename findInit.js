import fs from 'fs';

function findLines(filePath, term) {
  const content = fs.readFileSync(filePath, 'utf8');
  content.split('\n').forEach((line, idx) => {
    if (line.includes(term)) {
      console.log(`${filePath}:${idx + 1}: ${line.trim()}`);
    }
  });
}

findLines('src/components/volunteers/VolunteerDirectory.jsx', 'INITIAL_VOLUNTEERS');
findLines('src/components/volunteers/VolunteerRosterTable.jsx', 'INITIAL_VOLUNTEERS');
findLines('src/components/volunteers/VolunteerDirectory.jsx', 'INITIAL_BOOTHS');
