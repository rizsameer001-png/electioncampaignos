import fs from 'fs';

const files = ['server.js', 'src/server/authRoutes.js', 'src/server/electoralRoutes.js'];
files.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  content.split('\n').forEach((line, idx) => {
    if (line.includes('approve') || line.includes('suspend') || line.includes('symbol')) {
      if (line.includes('app.post') || line.includes('app.put') || line.includes('app.patch')) {
        console.log(`${file}:${idx + 1}: ${line.slice(0, 100)}`);
      }
    }
  });
});
