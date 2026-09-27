const http = require('http');
const crypto = require('crypto');

const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'election-campaign-os-jwt-secret-key-prod-2026-v1';

function base64UrlEncode(str) {
  return Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function signToken(payload, expiresInSeconds = 7 * 24 * 3600) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds
  };

  const headerB64 = base64UrlEncode(JSON.stringify(header));
  const payloadB64 = base64UrlEncode(JSON.stringify(fullPayload));
  const data = `${headerB64}.${payloadB64}`;

  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${data}.${signature}`;
}

function makeRequest(path, headers = {}, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method,
      headers: {
        'Accept': 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...headers
      }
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
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function testManagerApi() {
  console.log('=== TESTING API CALLS FOR CAMPAIGN MANAGER ===');

  // Token for Sameer Mangan
  const mgrToken = signToken({
    userId: 'cm-1790188392966',
    dbId: 9278,
    role: 'campaign_manager',
    email: 'mangancmanager@voterise.in',
    candidateId: 'usr-cand-1789853241511',
    assignedCandidateId: 'usr-cand-1789853241511',
    constituencyName: 'Lucknow Central (AC-101)'
  });

  const headers = { 'Authorization': `Bearer ${mgrToken}` };

  const volRes = await makeRequest('/api/volunteers', headers);
  console.log('\nGET /api/volunteers:');
  console.log('Status:', volRes.status);
  console.log('Count returned in JSON:', volRes.data.count, 'Data length:', volRes.data.data ? volRes.data.data.length : (volRes.data.volunteers ? volRes.data.volunteers.length : null));

  const tskRes = await makeRequest('/api/tasks', headers);
  console.log('\nGET /api/tasks:');
  console.log('Status:', tskRes.status);
  console.log('Count returned in JSON:', tskRes.data.count, 'Data length:', tskRes.data.data ? tskRes.data.data.length : null);

  const bthRes = await makeRequest('/api/vms/booths', headers);
  console.log('\nGET /api/vms/booths:');
  console.log('Status:', bthRes.status);
  console.log('Count returned in JSON:', bthRes.data.count, 'Data length:', bthRes.data.data ? bthRes.data.data.length : null);
}

testManagerApi().catch(console.error);
