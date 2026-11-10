const http = require('http');

const options = {
  hostname: '127.0.0.1',
  port: 3000,
  path: '/api/volunteers/check-uniqueness',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer token-superadmin',
    'x-user-id': '13121',
    'x-user-email': 'amanku6007@gmail.com',
    'x-user-role': 'super_admin'
  }
};

const payload = JSON.stringify({ email: 'manoj.kumar@campaign.in' });
options.headers['Content-Length'] = Buffer.byteLength(payload);

const req = http.request(options, (res) => {
  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Headers:', res.headers);
    console.log('Body:', body);
  });
});

req.write(payload);
req.end();
