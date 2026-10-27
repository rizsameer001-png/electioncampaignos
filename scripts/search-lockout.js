// scripts/search-lockout.js
import fs from 'fs';
import path from 'path';

function searchDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      if (file !== 'node_modules' && file !== '.git' && file !== 'dist') {
        searchDir(fullPath);
      }
    } else if (file.endsWith('.js') || file.endsWith('.jsx') || file.endsWith('.ts') || file.endsWith('.tsx')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      if (content.includes('Too many failed') || content.includes('lock') || content.includes('Lock')) {
        console.log('Found in:', fullPath);
      }
    }
  }
}

searchDir('src');
if (fs.existsSync('server.js')) {
  const sContent = fs.readFileSync('server.js', 'utf8');
  if (sContent.includes('Too many failed') || sContent.includes('lock')) {
    console.log('Found in: server.js');
  }
}
