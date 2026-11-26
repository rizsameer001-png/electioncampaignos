import 'dotenv/config';
import pg from 'pg';
import { signToken } from '../src/server/jwtUtils.js';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function testApi() {
  const uRes = await pool.query(`SELECT id, user_code, email, role, token_version, assigned_candidate_id FROM users WHERE LOWER(email) = 'dinesh.prajapati@campaign.in';`);
  const user = uRes.rows[0];
  await pool.end();

  console.log('User found:', user);

  const token = signToken({
    dbId: user.id,
    userId: user.user_code,
    email: user.email,
    role: user.role,
    tokenVersion: Number(user.token_version ?? 0),
    candidateId: user.assigned_candidate_id
  });

  const res = await fetch('http://localhost:3000/api/volunteer/dashboard-data', {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const json = await res.json();
  if (!json.success) {
    console.error('API Error:', json);
    process.exit(1);
  }

  const data = json.data || json;
  console.log('\n=== 1. CANDIDATE PROFILE ===');
  console.log({
    id: data.profile.candidate.id,
    name: data.profile.candidate.name,
    avatar: data.profile.candidate.avatar,
    photo: data.profile.candidate.photo
  });

  console.log('\n=== 2. REPORTING MANAGER ===');
  console.log({
    name: data.profile.reportingManager.name,
    role: data.profile.reportingManager.role,
    phone: data.profile.reportingManager.phone,
    email: data.profile.reportingManager.email,
    avatar: data.profile.reportingManager.avatar
  });

  console.log('\n=== 3. REPORTING HIERARCHY FLOWCHART ===');
  console.log(data.profile.reportingHierarchy.map(h => ({
    level: h.level,
    name: h.name,
    role: h.role,
    avatar: h.avatar,
    photo: h.photo,
    phone: h.phone,
    isDirectManager: h.isDirectManager,
    isCurrent: h.isCurrent
  })));

  console.log('\n=== 4. BOOTH DETAILS ===');
  console.log({
    name: data.booth.name,
    area: data.booth.area,
    inCharge: data.booth.inCharge
  });
}

testApi().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
