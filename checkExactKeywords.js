import fs from 'fs';

function searchFile(filePath, keywords) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  keywords.forEach(kw => {
    if (content.includes(kw)) {
      console.log(`FOUND '${kw}' in ${filePath}`);
    }
  });
}

function walkDir(dir, keywords) {
  const files = fs.readdirSync(dir);
  for (const f of files) {
    if (f === 'node_modules' || f === '.git' || f === 'dist') continue;
    const p = `${dir}/${f}`;
    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      walkDir(p, keywords);
    } else {
      searchFile(p, keywords);
    }
  }
}

const kw = ['campaign_os_users', 'INITIAL_VOLUNTEERS', 'INITIAL_BOOTHS', 'Zakir Nagar', 'Okhla'];
walkDir('.', kw);
console.log('Search finished.');
