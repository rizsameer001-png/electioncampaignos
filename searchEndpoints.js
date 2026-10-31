import fs from 'fs';

const files = [
  'server.js',
  'src/server/authRoutes.js',
  'src/server/electoralRoutes.js',
  'src/server/operationalRoutes.js',
  'src/services/api.js',
  'src/services/electoralHubService.js'
];

files.forEach(file => {
  if (!fs.existsSync(file)) return;
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    if (line.includes('/api/users') || line.includes('/api/candidates') || line.includes('/api/nominations') || line.includes('/api/parties')) {
      console.log(`${file}:${idx + 1}: ${line.slice(0, 100)}`);
    }
  });
});
