import fs from 'fs';
import { execSync } from 'child_process';
import fetch from 'node-fetch';
import pg from 'pg';
import { signToken } from '../src/server/jwtUtils.js';

function getActiveDatabaseUrl() {
  try {
    const pid = execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
    if (pid) {
      const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
      const dbEntry = envStr.split('\0').find(e => e.startsWith('DATABASE_URL='));
      if (dbEntry) return dbEntry.replace('DATABASE_URL=', '');
    }
  } catch (err) {
    console.warn('Could not read DATABASE_URL from server.js process:', err.message);
  }
  return process.env.DATABASE_URL;
}

const { Pool } = pg;
const dbUrl = getActiveDatabaseUrl();
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
const BASE_URL = 'http://localhost:3000';

function mintUserToken(u) {
  return signToken({
    userId: String(u.id),
    id: String(u.id),
    email: u.email,
    role: u.role,
    tokenVersion: Number(u.token_version ?? 0)
  });
}

async function fetchJsonAuth(path, token = null) {
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${path}`, { headers });
  let body = null;
  try {
    body = await res.json();
  } catch (_) {}
  return { status: res.status, body };
}

async function runVerification() {
  console.log('==================================================================');
  console.log('CHECKPOINT 2.2 — ELECTORAL ANALYTICS & AUTHORIZATION VERIFICATION');
  console.log('==================================================================\n');

  // 1. Direct PostgreSQL Database Reconciliation
  console.log('[1] DIRECT POSTGRESQL DATABASE RECONCILIATION:');
  const [distSummaryRes, acTotalsRes, unlinkedAcRes, boothCountRes, adilabadRes, agraRes, rolesRes] = await Promise.all([
    pool.query(`
      SELECT 
        COUNT(DISTINCT d.id)::int AS total_districts,
        COUNT(DISTINCT CASE WHEN a.id IS NOT NULL THEN d.id END)::int AS districts_with_acs,
        COUNT(DISTINCT CASE WHEN a.id IS NULL THEN d.id END)::int AS districts_without_acs,
        SUM(a.total_electors)::bigint AS linked_electors,
        SUM(a.total_booths)::bigint AS linked_ac_booths
      FROM electoral_districts d
      LEFT JOIN electoral_acs a ON a.district_id = d.id;
    `),
    pool.query(`
      SELECT COUNT(*)::int AS total_acs, SUM(total_electors)::bigint AS total_electors, SUM(total_booths)::bigint AS total_ac_booths
      FROM electoral_acs;
    `),
    pool.query(`
      SELECT COUNT(*)::int AS unlinked_acs, COALESCE(SUM(total_electors), 0)::bigint AS unlinked_electors, COALESCE(SUM(total_booths), 0)::bigint AS unlinked_booths
      FROM electoral_acs
      WHERE district_id IS NULL;
    `),
    pool.query(`SELECT COUNT(*)::int AS ingested_booths FROM electoral_booths;`),
    pool.query(`
      SELECT d.id, d.state_id, d.district_code, d.name, COUNT(a.id)::int AS ac_count, SUM(a.total_electors) AS total_electors, SUM(a.total_booths) AS total_booths
      FROM electoral_districts d
      LEFT JOIN electoral_acs a ON a.district_id = d.id
      WHERE LOWER(d.name) = 'adilabad'
      GROUP BY d.id, d.state_id, d.district_code, d.name;
    `),
    pool.query(`
      SELECT d.id, d.state_id, d.district_code, d.name, COUNT(a.id)::int AS ac_count, SUM(a.total_electors) AS total_electors, SUM(a.total_booths) AS total_booths,
             (SELECT COUNT(*)::int FROM electoral_booths b WHERE b.district_id = d.id) AS ingested_booths
      FROM electoral_districts d
      LEFT JOIN electoral_acs a ON a.district_id = d.id
      WHERE LOWER(d.name) = 'agra'
      GROUP BY d.id, d.state_id, d.district_code, d.name;
    `),
    pool.query(`SELECT LOWER(role) AS role, COUNT(*)::int AS cnt FROM users GROUP BY LOWER(role) ORDER BY cnt DESC;`)
  ]);

  console.log('  District Roll Summary:', distSummaryRes.rows[0]);
  console.log('  AC Master Totals:', acTotalsRes.rows[0]);
  console.log('  Unlinked ACs (district_id IS NULL):', unlinkedAcRes.rows[0]);
  console.log('  Ingested Booth Rows (electoral_booths):', boothCountRes.rows[0]);
  console.log('  Adilabad DB Row:', adilabadRes.rows[0]);
  console.log('  Agra DB Row:', agraRes.rows[0]);
  console.log('  DB User Role Counts:', rolesRes.rows);

  // 2. Unauthenticated Rejection (HTTP 401)
  console.log('\n[2] UNAUTHENTICATED ACCESS REJECTION (EXPECT 401):');
  for (const ep of [
    '/api/electoral/districts-heatmap',
    '/api/electoral/analytics/summary',
    '/api/electoral/dashboard/live-metrics',
    '/api/electoral/metrics/dashboard',
    '/api/campaign-managers/me',
    '/api/campaign-managers/constituency'
  ]) {
    const r = await fetchJsonAuth(ep);
    console.log(`  GET ${ep} -> HTTP ${r.status}`);
  }

  // 3. SuperAdmin Platform-Wide Verification
  console.log('\n[3] SUPERADMIN PLATFORM-WIDE PIPELINE VERIFICATION:');
  const saUserRes = await pool.query(`SELECT id, user_code, email, role, token_version FROM users WHERE LOWER(role) = 'super_admin' AND status = 'active' LIMIT 1;`);
  const saUser = saUserRes.rows[0];
  if (!saUser) throw new Error('No active super_admin user found');
  const saToken = mintUserToken(saUser);

  const [saHeatmap, saSummary, saLiveA, saLiveB] = await Promise.all([
    fetchJsonAuth('/api/electoral/districts-heatmap', saToken),
    fetchJsonAuth('/api/electoral/analytics/summary', saToken),
    fetchJsonAuth('/api/electoral/dashboard/live-metrics', saToken),
    fetchJsonAuth('/api/electoral/metrics/dashboard', saToken)
  ]);

  const adilabadApi = saHeatmap.body?.districts?.find(d => d.name.toLowerCase() === 'adilabad');
  const agraApi = saHeatmap.body?.districts?.find(d => d.name.toLowerCase() === 'agra');

  console.log('  SuperAdmin email:', saUser.email);
  console.log('  /districts-heatmap status:', saHeatmap.status, '| districts:', saHeatmap.body?.districts?.length, '| summary.totalElectors:', saHeatmap.body?.summary?.totalElectors, '| summary.totalBooths:', saHeatmap.body?.summary?.totalBooths);
  console.log('  /analytics/summary status:', saSummary.status, '| summary:', {
    totalDistricts: saSummary.body?.summary?.totalDistricts,
    totalAcs: saSummary.body?.summary?.totalAcs,
    totalElectors: saSummary.body?.summary?.totalElectors,
    totalBooths: saSummary.body?.summary?.totalBooths,
    districtsWithElectorsCount: saSummary.body?.summary?.districtsWithElectorsCount,
    districtsWithoutElectorsCount: saSummary.body?.summary?.districtsWithoutElectorsCount
  });
  console.log('  /dashboard/live-metrics status:', saLiveA.status, '| scope:', saLiveA.body?.scope, '| summary:', {
    totalPcs: saLiveA.body?.summary?.totalPcs,
    totalAcs: saLiveA.body?.summary?.totalAcs,
    totalBooths_ingested: saLiveA.body?.summary?.totalBooths,
    totalAcBooths: saLiveA.body?.summary?.totalAcBooths,
    totalDistrictBooths: saLiveA.body?.summary?.totalDistrictBooths,
    totalElectors: saLiveA.body?.summary?.totalElectors,
    totalAcElectors: saLiveA.body?.summary?.totalAcElectors
  });
  console.log('  /metrics/dashboard alias status:', saLiveB.status, '| matches /dashboard/live-metrics totalElectors:', saLiveA.body?.summary?.totalElectors === saLiveB.body?.summary?.totalElectors);
  console.log('  Adilabad in API:', {
    code: adilabadApi?.code,
    acCount: adilabadApi?.acCount,
    registeredElectors: adilabadApi?.registeredElectors,
    totalBooths: adilabadApi?.totalBooths,
    areaSqKm: adilabadApi?.areaSqKm,
    voterDensityPerSqKm: adilabadApi?.voterDensityPerSqKm,
    activityScore: adilabadApi?.campaignActivity?.activityScore,
    electorsStatus: adilabadApi?.metricsStatus?.registeredElectors?.status
  });
  console.log('  Agra in API:', {
    code: agraApi?.code,
    acCount: agraApi?.acCount,
    registeredElectors: agraApi?.registeredElectors,
    totalBooths: agraApi?.totalBooths
  });

  // 4. Candidate Isolation & Unmapped Candidate Check
  console.log('\n[4] CANDIDATE AUTHORIZATION & CROSS-TENANT ISOLATION:');
  const candRes = await pool.query(`
    SELECT u.id, u.user_code, u.email, u.role, u.token_version, u.constituency_name,
           c.id AS cand_id, c.candidate_name, c.ac_id, c.district_id, c.constituency_name AS cand_const
    FROM users u
    JOIN candidates c ON (c.user_id = CAST(u.id AS TEXT) OR c.id = u.user_code OR c.candidate_code = u.user_code)
    WHERE LOWER(u.role) = 'candidate' AND u.status = 'active'
      AND u.email IN ('aazuo007@gmail.com', '563@voteris.in', 'jamun.can@voterise.in', '5@voteris.in')
    ORDER BY u.id ASC;
  `);

  for (const cu of candRes.rows) {
    const cTok = mintUserToken(cu);
    const [hm, sm, lm] = await Promise.all([
      fetchJsonAuth('/api/electoral/districts-heatmap', cTok),
      fetchJsonAuth('/api/electoral/analytics/summary', cTok),
      fetchJsonAuth('/api/electoral/dashboard/live-metrics', cTok)
    ]);
    console.log(`  Candidate: ${cu.candidate_name} (${cu.email}, ac_id=${cu.ac_id}, const=${cu.cand_const})`);
    console.log('    Heatmap:', hm.status, '| scope:', hm.body?.scope, '| districts:', (hm.body?.districts || []).map(d => ({ name: d.name, electors: d.registeredElectors, booths: d.totalBooths })));
    console.log('    Summary:', sm.status, '| totalElectors:', sm.body?.summary?.totalElectors, '| status:', sm.body?.summary?.metricsStatus?.totalElectors?.status);
    console.log('    LiveMetrics:', lm.status, '| acs:', lm.body?.acs?.map(a => ({ id: a.id, name: a.name, total_electors: a.total_electors, total_booths: a.total_booths })), '| requiresVerification:', lm.body?.requiresVerification);
  }

  // 5. Campaign Manager Assignment-Level & Cross-Manager Isolation
  console.log('\n[5] CAMPAIGN MANAGER ASSIGNMENT & CROSS-MANAGER ISOLATION:');
  const cmRes = await pool.query(`
    SELECT u.id, u.user_code, u.email, u.role, u.token_version, cm.id AS cm_id, cm.name AS cm_name
    FROM users u
    JOIN campaign_managers cm ON (LOWER(cm.email) = LOWER(u.email) OR cm.id = u.user_code)
    WHERE LOWER(u.email) IN ('ajay.campaignmanager@voterise.com', 'ramesh.cc@campaign.in', 'priya.sharma@campaign.in', 'azzu@gmail.com')
    ORDER BY u.id ASC;
  `);

  let ajayTeamsCount = null;
  let rameshTeamsCount = null;
  let rameshAsgId = null;

  for (const cm of cmRes.rows) {
    const cmTok = mintUserToken(cm);
    const [hm, sm, lm, me, cst, act, rep] = await Promise.all([
      fetchJsonAuth('/api/electoral/districts-heatmap', cmTok),
      fetchJsonAuth('/api/electoral/analytics/summary', cmTok),
      fetchJsonAuth('/api/electoral/dashboard/live-metrics', cmTok),
      fetchJsonAuth('/api/campaign-managers/me', cmTok),
      fetchJsonAuth('/api/campaign-managers/constituency', cmTok),
      fetchJsonAuth('/api/campaign-managers/activity', cmTok),
      fetchJsonAuth('/api/campaign-managers/reports', cmTok)
    ]);
    const asgId = me.body?.activeAssignment?.id;
    const teamsRes = asgId ? await fetchJsonAuth(`/api/campaign-managers/scoped-teams?assignmentId=${encodeURIComponent(asgId)}`, cmTok) : null;
    if (cm.email === 'ajay.campaignmanager@voterise.com') ajayTeamsCount = teamsRes?.body?.count;
    if (cm.email === 'ramesh.cc@campaign.in') {
      rameshTeamsCount = teamsRes?.body?.count;
      rameshAsgId = asgId;
    }

    console.log(`  CM: ${cm.cm_name} (${cm.email})`);
    console.log('    ActiveAssignment:', {
      id: asgId,
      scope: me.body?.activeAssignment?.operationalScope,
      label: me.body?.activeAssignment?.operationalScopeLabel,
      constituency: me.body?.activeAssignment?.constituencyName,
      metrics: me.body?.activeAssignment?.metrics
    });
    console.log('    Heatmap:', hm.status, '| districts:', (hm.body?.districts || []).map(d => ({ name: d.name, electors: d.registeredElectors, booths: d.totalBooths })));
    console.log('    Summary:', sm.status, '| totalElectors:', sm.body?.summary?.totalElectors);
    console.log('    LiveMetrics:', lm.status, '| acsCount:', lm.body?.acs?.length, '| boothMetrics.totalBooths:', lm.body?.boothMetrics?.totalBooths);
    console.log('    CM /constituency:', cst.status, '| acName:', cst.body?.data?.acName, '| totalWards:', cst.body?.data?.totalWards, '| totalBooths:', cst.body?.data?.totalBooths, '| electoralAnalytics:', cst.body?.data?.electoralAnalytics);
    console.log('    CM /scoped-teams:', teamsRes?.status, '| count:', teamsRes?.body?.count, '| /activity logs:', act.body?.data?.canvassLogs?.length, '| /reports leaderboard:', rep.body?.data?.volunteerLeaderboard?.length);
  }

  // Cross-manager direct forbidden check: Ajay requesting Ramesh's assignmentId on /scoped-teams
  const ajayRow = cmRes.rows.find(r => r.email === 'ajay.campaignmanager@voterise.com');
  if (ajayRow && rameshAsgId) {
    const crossTeam = await fetchJsonAuth(`/api/campaign-managers/scoped-teams?assignmentId=${encodeURIComponent(rameshAsgId)}`, mintUserToken(ajayRow));
    console.log(`  Cross-Manager Probe (Ajay requesting Ramesh assignment ${rameshAsgId}): HTTP ${crossTeam.status} | ajayTeams=${ajayTeamsCount} | rameshTeams=${rameshTeamsCount}`);
  }

  // 6. Volunteer & Public Rejection (HTTP 403) + Survey DB check
  console.log('\n[6] ROLE RESTRICTION REJECTION (EXPECT 403):');
  const [volRes, pubRes, survRes] = await Promise.all([
    pool.query(`SELECT id, email, role, token_version FROM users WHERE LOWER(role) = 'volunteer' AND status = 'active' LIMIT 1;`),
    pool.query(`SELECT id, email, role, token_version FROM users WHERE LOWER(role) = 'public' AND status = 'active' LIMIT 1;`),
    pool.query(`SELECT id, email, role, token_version FROM users WHERE LOWER(role) IN ('survey', 'survey_agent', 'intelligence', 'telecalling_agent') LIMIT 1;`)
  ]);

  for (const labelUser of [
    { label: 'Volunteer', row: volRes.rows[0] },
    { label: 'Public', row: pubRes.rows[0] },
    { label: 'Survey', row: survRes.rows[0] }
  ]) {
    if (!labelUser.row) {
      console.log(`  ${labelUser.label}: NO_DB_USER (0 active rows in users table)`);
      continue;
    }
    const tok = mintUserToken(labelUser.row);
    const [h, s, l] = await Promise.all([
      fetchJsonAuth('/api/electoral/districts-heatmap', tok),
      fetchJsonAuth('/api/electoral/analytics/summary', tok),
      fetchJsonAuth('/api/electoral/dashboard/live-metrics', tok)
    ]);
    console.log(`  ${labelUser.label} (${labelUser.row.email}): heatmap=${h.status}, summary=${s.status}, live-metrics=${l.status}`);
  }

  console.log('\n==================================================================');
  console.log('VERIFICATION COMPLETE');
  console.log('==================================================================');
  await pool.end();
}

runVerification().catch(err => {
  console.error('Verification failed with error:', err);
  process.exit(1);
});
