import fs from 'fs';

function findStorageCalls(dir) {
  const files = fs.readdirSync(dir);
  for (const f of files) {
    if (f === 'node_modules' || f === '.git' || f === 'dist') continue;
    const p = `${dir}/${f}`;
    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      findStorageCalls(p);
    } else if (f.endsWith('.js') || f.endsWith('.jsx')) {
      const content = fs.readFileSync(p, 'utf8');
      if (content.includes("setItem('campaign_os_users'") || content.includes('setItem("campaign_os_users"')) {
        console.log(`setItem in ${p}`);
      }
    }
  }
}

findStorageCalls('src');
