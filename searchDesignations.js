import fs from 'fs';
import path from 'path';

function searchFiles(dir) {
  const files = fs.readdirSync(dir);
  for (const f of files) {
    if (f === 'node_modules' || f === '.git' || f === 'dist') continue;
    const p = path.join(dir, f);
    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      searchFiles(p);
    } else if (f.endsWith('.js') || f.endsWith('.jsx')) {
      const content = fs.readFileSync(p, 'utf8');
      if (content.includes('cadre_designations') || content.includes('cadre-designation')) {
        console.log(`Matched in ${p}:`);
        content.split('\n').forEach((line, idx) => {
          if (line.includes('cadre_designations') || line.includes('cadre-designation')) {
            console.log(`  Line ${idx + 1}: ${line.trim()}`);
          }
        });
      }
    }
  }
}

searchFiles('.');
