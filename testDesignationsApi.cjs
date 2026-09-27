const http = require('http');

const PORT = 3000;

function makeRequest(path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, text: data });
        }
      });
    });

    req.on('error', (err) => reject(err));
    req.end();
  });
}

async function testDesignations() {
  console.log('Testing GET /api/campaign/designations:');
  const res = await makeRequest('/api/campaign/designations');
  console.log('Status:', res.status);
  console.log('Count:', res.data.count);
  if (res.data.data) {
    console.log('First 5 designations:', res.data.data.slice(0, 5).map(d => ({ id: d.id, title: d.title, category: d.category, tierLevel: d.tierLevel || d.tier_level, defaultRole: d.defaultRole || d.default_role })));
  }
}

testDesignations().catch(console.error);
