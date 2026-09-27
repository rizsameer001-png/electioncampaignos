import fs from 'fs';

const content = fs.readFileSync('src/context/AuthContext.jsx', 'utf8');
content.split('\n').forEach((line, idx) => {
  if (line.includes('setItem')) {
    console.log(`Line ${idx + 1}: ${line.trim()}`);
  }
});
