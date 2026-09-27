import fs from 'fs';
import path from 'path';

function searchDirectory(dir, keywords) {
  const results = {};
  keywords.forEach(k => results[k] = []);

  function walk(currentDir) {
    const files = fs.readdirSync(currentDir);
    for (const file of files) {
      if (file === 'node_modules' || file === '.git' || file === 'dist' || file === 'build') continue;
      const fullPath = path.join(currentDir, file);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        walk(fullPath);
      } else if (file.endsWith('.js') || file.endsWith('.jsx') || file.endsWith('.ts') || file.endsWith('.tsx')) {
        const content = fs.readFileSync(fullPath, 'utf8');
        keywords.forEach(keyword => {
          if (content.includes(keyword)) {
            const matches = [];
            const lines = content.split('\n');
            lines.forEach((line, idx) => {
              if (line.includes(keyword)) {
                matches.push({ lineNum: idx + 1, text: line.trim() });
              }
            });
            results[keyword].push({ file: fullPath, matches: matches.slice(0, 5) });
          }
        });
      }
    }
  }

  walk(dir);
  return results;
}

const keywords = [
  'campaign_os_users',
  'INITIAL_VOLUNTEERS',
  'INITIAL_BOOTHS',
  'Zakir Nagar',
  'Okhla',
  'Varanasi'
];

const found = searchDirectory('./src', keywords);
console.log(JSON.stringify(found, null, 2));
