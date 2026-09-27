import fs from 'fs';

const content = fs.readFileSync('server.js', 'utf8');
const lines = content.split('\n');

lines.forEach((line, idx) => {
  if (line.includes('cadre_designations') || line.includes('/cadre-designations') || line.includes('/designations')) {
    console.log(`Line ${idx + 1}: ${line.trim()}`);
  }
});
