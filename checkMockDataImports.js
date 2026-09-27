import fs from 'fs';

function findImports(dir) {
  const files = fs.readdirSync(dir);
  for (const f of files) {
    if (f === 'node_modules' || f === '.git' || f === 'dist') continue;
    const p = `${dir}/${f}`;
    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      findImports(p);
    } else if (f.endsWith('.js') || f.endsWith('.jsx')) {
      const content = fs.readFileSync(p, 'utf8');
      if (content.includes('mockData') || content.includes('volunteerDashboardData') || content.includes('candidateDashboardData') || content.includes('campaignManagerData')) {
        console.log(`IMPORT in ${p}:`);
        content.split('\n').forEach((line, idx) => {
          if (line.includes('import') && (line.includes('mockData') || line.includes('volunteerDashboardData') || line.includes('candidateDashboardData') || line.includes('campaignManagerData'))) {
            console.log(`  Line ${idx + 1}: ${line.trim()}`);
          }
        });
      }
    }
  }
}

findImports('src');
