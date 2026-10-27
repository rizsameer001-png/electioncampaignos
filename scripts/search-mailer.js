// scripts/search-mailer.js
import fs from 'fs';

function searchFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('getMailTransporter') || content.includes('nodemailer') || content.includes('createTransport')) {
    console.log('Found in:', filePath);
    const lines = content.split('\n');
    lines.forEach((l, idx) => {
      if (l.includes('getMailTransporter') || l.includes('nodemailer') || l.includes('createTransport') || l.includes('smtp') || l.includes('auth')) {
        console.log(`  Line ${idx + 1}: ${l.trim()}`);
      }
    });
  }
}

searchFile('server.js');
const serverFiles = fs.readdirSync('src/server');
serverFiles.forEach(f => searchFile(`src/server/${f}`));
