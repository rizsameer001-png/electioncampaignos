import fs from 'fs';
import path from 'path';

function searchForRoutes(dir) {
  const files = fs.readdirSync(dir);
  for (const f of files) {
    if (f === 'node_modules' || f === '.git' || f === 'dist') continue;
    const p = path.join(dir, f);
    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      searchForRoutes(p);
    } else if (f.endsWith('.js') || f.endsWith('.jsx')) {
      const content = fs.readFileSync(p, 'utf8');
      if (content.includes('cadreDesignationMaster') || content.includes('/cadre-designations') || content.includes('fetchDesignationsFromDb') || content.includes('CANONICAL_DESIGNATIONS')) {
        console.log(`Match in ${p}:`);
        content.split('\n').forEach((line, idx) => {
          if (line.includes('cadre') || line.includes('designation') || line.includes('app.get') || line.includes('router.get')) {
            console.log(`  Line ${idx + 1}: ${line.trim()}`);
          }
        });
      }
    }
  }
}

searchForRoutes('.');
