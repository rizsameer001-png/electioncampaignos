import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  const userEmail = 'dinesh.prajapati@campaign.in';

  // 1. Fetch user
  const userRes = await pool.query(
    `SELECT id, user_code, name, email, phone, role, status, constituency_name, 
            assigned_candidate_id, assigned_candidate_name, state, avatar_url, 
            party_affiliation, is_independent, created_at
     FROM users 
     WHERE LOWER(email) = $1 LIMIT 1;`,
    [userEmail]
  );
  const dbUser = userRes.rows[0];

  // 2. Fetch scoped & volunteer records
  const scopedRes = await pool.query(
    `SELECT * FROM scoped_team_members WHERE LOWER(email) = $1 LIMIT 1;`,
    [userEmail]
  );
  const scopedMember = scopedRes.rows[0] || {};

  const volRes = await pool.query(
    `SELECT * FROM volunteers WHERE LOWER(email) = $1 LIMIT 1;`,
    [userEmail]
  );
  const volRecord = volRes.rows[0] || {};

  // 3. Resolve Candidate
  const candidateId = dbUser.assigned_candidate_id || volRecord.candidate_id || scopedMember.candidate_id || null;
  let candidate = {
    id: candidateId,
    name: dbUser.assigned_candidate_name || volRecord.candidate_name || scopedMember.candidate_name || null,
    party: dbUser.party_affiliation || null,
    avatar: null
  };

  const [candUserRes, candTableRes, candPhotosRes] = await Promise.all([
    pool.query(
      `SELECT id, user_code, name, email, phone, party_affiliation, state, constituency_name, avatar_url 
       FROM users 
       WHERE user_code = $1 OR CAST(id AS TEXT) = $1 LIMIT 1;`,
      [String(candidateId)]
    ),
    pool.query(
      `SELECT c.id, c.candidate_name, c.party_name, c.constituency_name, c.state, c.election_type, camp.title AS campaign_title, camp.campaign_name
       FROM candidates c
       LEFT JOIN campaigns camp ON (camp.candidate_id = c.id OR camp.candidate_id = c.user_id)
       WHERE c.id = $1 OR c.user_id = $1 OR c.candidate_code = $1 LIMIT 1;`,
      [String(candidateId)]
    ).catch(() => ({ rows: [] })),
    pool.query(
      `SELECT url FROM candidate_photos 
       WHERE candidate_id = $1 
          OR candidate_id = (SELECT user_code FROM users WHERE user_code = $1 OR CAST(id AS TEXT) = $1 LIMIT 1)
          OR candidate_id = (SELECT user_id FROM candidates WHERE id = $1 OR user_id = $1 OR candidate_code = $1 LIMIT 1)
       ORDER BY is_primary DESC, order_index ASC, created_at DESC LIMIT 1;`,
      [String(candidateId)]
    ).catch(() => ({ rows: [] }))
  ]);

  if (candUserRes.rows[0]) {
    const candUser = candUserRes.rows[0];
    candidate.name = candUser.name || candidate.name;
    candidate.avatar = candUser.avatar_url || null;
  }
  if (candPhotosRes.rows && candPhotosRes.rows[0]?.url) {
    candidate.avatar = candPhotosRes.rows[0].url;
  }
  candidate.photo = candidate.avatar;

  // 4. Resolve Reporting Manager
  const managerId = scopedMember.reporting_manager_id || volRecord.reporting_manager_id || volRecord.manager_id || null;
  let managerUserRow = null;
  if (managerId) {
    const mRes = await pool.query(
      `SELECT id, user_code, name, email, phone, role, avatar_url FROM users WHERE user_code = $1 OR CAST(id AS TEXT) = $1 LIMIT 1;`,
      [String(managerId)]
    );
    if (mRes.rows[0]) managerUserRow = mRes.rows[0];
  }

  const reportingManagerName = managerUserRow?.name || scopedMember.reporting_manager_name || volRecord.reporting_manager_name || null;
  let managerAvatar = managerUserRow?.avatar_url || null;
  let managerPhone = managerUserRow?.phone || null;
  let managerEmail = managerUserRow?.email || null;
  let managerRole = managerUserRow?.role || null;

  if (reportingManagerName && (!managerAvatar || !managerPhone)) {
    const uMgrRes = await pool.query(
      `SELECT id, user_code, name, email, phone, role, avatar_url 
       FROM users 
       WHERE LOWER(TRIM(name)) = LOWER(TRIM($1))
       ORDER BY id DESC LIMIT 1;`,
      [reportingManagerName]
    );
    if (uMgrRes.rows[0]) {
      managerPhone = managerPhone || uMgrRes.rows[0].phone;
      managerEmail = managerEmail || uMgrRes.rows[0].email;
      managerAvatar = managerAvatar || uMgrRes.rows[0].avatar_url;
      managerRole = managerRole || uMgrRes.rows[0].role;
    }

    const stmMgrRes = await pool.query(
      `SELECT id, member_id, name, email, phone, role, designation, avatar 
       FROM scoped_team_members 
       WHERE LOWER(TRIM(name)) = LOWER(TRIM($1)) OR member_id = $1
       ORDER BY id DESC LIMIT 1;`,
      [reportingManagerName]
    );
    if (stmMgrRes.rows[0]) {
      managerPhone = managerPhone || stmMgrRes.rows[0].phone;
      managerEmail = managerEmail || stmMgrRes.rows[0].email;
      managerAvatar = managerAvatar || stmMgrRes.rows[0].avatar;
      managerRole = managerRole || stmMgrRes.rows[0].designation || stmMgrRes.rows[0].role;
    }
  }

  const reportingManager = {
    name: reportingManagerName,
    role: managerRole || 'Campaign Manager',
    phone: managerPhone,
    email: managerEmail,
    avatar: managerAvatar
  };

  // 5. Construct reporting hierarchy
  const reportingHierarchy = [
    {
      level: 1,
      role: 'Candidate & Campaign Apex',
      name: candidate.name,
      avatar: candidate.avatar,
      photo: candidate.avatar
    },
    {
      level: 2,
      role: 'Assigned Lead (Campaign Manager)',
      name: reportingManager.name,
      avatar: reportingManager.avatar,
      isDirectManager: true
    },
    {
      level: 3,
      role: scopedMember.designation || 'Field Volunteer',
      name: dbUser.name,
      avatar: dbUser.avatar_url || scopedMember.avatar || null,
      isCurrent: true
    }
  ];

  console.log('=== TEST RESULT: RESOLVED HIERARCHY ===');
  console.log(JSON.stringify({ candidate, reportingManager, reportingHierarchy }, null, 2));

  await pool.end();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
