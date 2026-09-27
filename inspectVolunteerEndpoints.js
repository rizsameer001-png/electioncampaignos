import fs from 'fs';

const content = fs.readFileSync('server.js', 'utf8');
const lines = content.split('\n');

lines.forEach((line, idx) => {
  if (line.includes("app.post('/api/volunteers'") || line.includes("app.put('/api/volunteers/:id'") || line.includes("app.post('/api/volunteers") || line.includes("app.put('/api/volunteers")) {
    console.log(`Line ${idx + 1}: ${line.trim()}`);
  }
});
