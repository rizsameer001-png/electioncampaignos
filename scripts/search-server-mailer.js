// scripts/search-server-mailer.js
import fs from 'fs';

const content = fs.readFileSync('server.js', 'utf8');
const lines = content.split('\n');
lines.forEach((l, idx) => {
  if (l.includes('getMailTransporter') || l.includes('createTransport') || l.includes('smtp_mail_configs')) {
    console.log(`Line ${idx + 1}: ${l.trim()}`);
  }
});
