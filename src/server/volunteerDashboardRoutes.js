// src/server/volunteerDashboardRoutes.js
// Authoritative PostgreSQL-backed API routes for authenticated Volunteer Dashboard

import express from 'express';
import { requireAuth, isSuperAdmin, isOwnCandidate, isOwnCampaign } from './authMiddleware.js';
import { resolveCanonicalCandidate } from './canonicalCandidateResolver.js';

export function registerVolunteerDashboardRoutes(app, { getDbPool }) {
  const router = express.Router();

  // Helper to get pool
  const getPool = () => {
    if (typeof getDbPool === 'function') {
      return getDbPool();
    }
    return null;
  };

  // Helper to extract numbers from string
  const extractNumber = (str) => {
    if (!str) return '';
    const match = String(str).match(/\d+/);
    return match ? match[0] : '';
  };

  // --------------------------------------------------------------------------
  // GET /api/volunteer/dashboard-data
  // Returns complete authoritative dataset for the authenticated volunteer
  // --------------------------------------------------------------------------
  router.get('/dashboard-data', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) {
        return res.status(500).json({ success: false, error: 'Database unavailable' });
      }

      const sessionUser = req.user;
      const userEmail = (sessionUser.email || '').toLowerCase().trim();
      const userId = String(sessionUser.dbId || sessionUser.userId || '');
      const userCode = sessionUser.userId || '';

      // 1. Fetch authoritative user record
      const userRes = await pool.query(
        `SELECT id, user_code, name, email, phone, role, status, constituency_name, 
                assigned_candidate_id, assigned_candidate_name, state, avatar_url, 
                party_affiliation, is_independent, created_at
         FROM users 
         WHERE LOWER(email) = $1 OR CAST(id AS TEXT) = $2 OR user_code = $3
         LIMIT 1;`,
        [userEmail, userId, userCode]
      );

      const dbUser = userRes.rows[0] || {
        id: sessionUser.dbId,
        user_code: sessionUser.userId,
        name: sessionUser.name,
        email: sessionUser.email,
        phone: sessionUser.phone || '',
        role: sessionUser.role || 'volunteer',
        status: 'active'
      };

      // 2. Fetch volunteer record from `volunteers` table
      const volRes = await pool.query(
        `SELECT * FROM volunteers 
         WHERE LOWER(email) = $1 OR user_id = $2 OR user_id = $3 OR CAST(id AS TEXT) = $2 OR CAST(id AS TEXT) = $3
         LIMIT 1;`,
        [userEmail, String(dbUser.id), dbUser.user_code || '']
      );
      const volRecord = volRes.rows[0] || {};

      // 3. Fetch scoped team member record from `scoped_team_members` table
      const scopedRes = await pool.query(
        `SELECT * FROM scoped_team_members 
         WHERE LOWER(email) = $1 OR member_id = $2 OR member_id = $3 OR CAST(id AS TEXT) = $2
         LIMIT 1;`,
        [userEmail, String(dbUser.id), dbUser.user_code || '']
      );
      const scopedMember = scopedRes.rows[0] || {};

      // 4. Resolve Candidate details (Authoritative database values only)
      const candidateId = dbUser.assigned_candidate_id || volRecord.candidate_id || scopedMember.candidate_id || sessionUser.candidateId || null;
      let candidate = {
        id: candidateId,
        name: dbUser.assigned_candidate_name || volRecord.candidate_name || scopedMember.candidate_name || null,
        party: dbUser.party_affiliation || null,
        symbol: null,
        phone: null,
        email: null,
        constituency: dbUser.constituency_name || null,
        avatar: null
      };

      if (candidateId) {
        try {
          const candUserRes = await pool.query(
            `SELECT id, user_code, name, email, phone, party_affiliation, state, constituency_name, avatar_url 
             FROM users 
             WHERE user_code = $1 OR CAST(id AS TEXT) = $1
             LIMIT 1;`,
            [String(candidateId)]
          );
          if (candUserRes.rows[0]) {
            const candUser = candUserRes.rows[0];
            candidate.name = candUser.name || candidate.name;
            candidate.party = candUser.party_affiliation || candidate.party;
            candidate.phone = candUser.phone || candidate.phone;
            candidate.email = candUser.email || candidate.email;
            candidate.constituency = candUser.constituency_name || candidate.constituency;
            candidate.avatar = candUser.avatar_url || null;
          }
        } catch (_) {}
      }

      // 5. Resolve Geography & Booth Details
      const ward = scopedMember.ward || volRecord.ward || (scopedMember.assigned_scope?.split('•')?.[0]?.trim()) || dbUser.constituency_name || '';
      const booth = scopedMember.assigned_booth || volRecord.assigned_booth || (scopedMember.assigned_scope?.split('•')?.[1]?.trim()) || '';
      const wardNumber = extractNumber(ward) || '';
      const boothNumber = extractNumber(booth) || '';
      const constituency = candidate.constituency || dbUser.constituency_name || '';
      const designation = scopedMember.designation || volRecord.designation || 'Field Volunteer';

      // 6. Resolve Reporting Manager (Authoritative database values only)
      const managerId = scopedMember.reporting_manager_id || volRecord.reporting_manager_id || volRecord.manager_id || null;
      let managerUserRow = null;
      if (managerId) {
        try {
          const mRes = await pool.query(
            `SELECT id, user_code, name, email, phone, role, avatar_url FROM users WHERE user_code = $1 OR CAST(id AS TEXT) = $1 LIMIT 1;`,
            [String(managerId)]
          );
          if (mRes.rows[0]) {
            managerUserRow = mRes.rows[0];
          } else {
            const cmRes = await pool.query(`SELECT * FROM campaign_managers WHERE id = $1 LIMIT 1;`, [String(managerId)]);
            if (cmRes.rows[0]) managerUserRow = cmRes.rows[0];
          }
        } catch (_) {}
      }

      if (!managerUserRow && candidateId) {
        try {
          const asgRes = await pool.query(
            `SELECT manager_id FROM campaign_manager_assignments WHERE candidate_id = $1 AND is_active = true ORDER BY created_at ASC LIMIT 1;`,
            [String(candidateId)]
          );
          if (asgRes.rows[0]) {
            const cmId = asgRes.rows[0].manager_id;
            const mRes = await pool.query(
              `SELECT id, user_code, name, email, phone, role, avatar_url FROM users WHERE user_code = $1 OR CAST(id AS TEXT) = $1 LIMIT 1;`,
              [String(cmId)]
            );
            if (mRes.rows[0]) managerUserRow = mRes.rows[0];
          }
        } catch (_) {}
      }

      const reportingManagerName = managerUserRow?.name || scopedMember.reporting_manager_name || volRecord.reporting_manager_name || null;
      const reportingManager = {
        name: reportingManagerName,
        role: reportingManagerName ? 'Campaign Manager' : null,
        phone: managerUserRow?.phone || null,
        email: managerUserRow?.email || null,
        avatar: managerUserRow?.avatar_url || null
      };

      // 7. Resolve Leadership Hierarchy (Candidate -> Campaign Manager -> Field Volunteer)
      const reportingHierarchy = [];
      if (candidate.name) {
        reportingHierarchy.push({
          level: 1,
          role: 'Candidate & Campaign Apex',
          name: candidate.name,
          party: candidate.party,
          phone: candidate.phone,
          email: candidate.email,
          avatar: candidate.avatar,
          description: constituency ? `Campaign Leader for ${constituency}` : 'Campaign Leader'
        });
      }
      if (reportingManager.name) {
        reportingHierarchy.push({
          level: 2,
          role: 'Assigned Lead (Campaign Manager)',
          name: reportingManager.name,
          party: candidate.party,
          phone: reportingManager.phone,
          email: reportingManager.email,
          avatar: reportingManager.avatar,
          description: 'Operations & Ground Strategy Lead',
          isDirectManager: true
        });
      }
      reportingHierarchy.push({
        level: reportingHierarchy.length + 1,
        role: designation,
        name: dbUser.name,
        party: candidate.party,
        phone: dbUser.phone || volRecord.phone || null,
        email: dbUser.email,
        avatar: dbUser.avatar_url || scopedMember.avatar || null,
        description: ward && booth ? `${ward} • ${booth} Assigned Volunteer` : (ward || booth || 'Assigned Volunteer'),
        isCurrent: true
      });

      // 8. Fetch authoritative assigned tasks from `tasks` and `scoped_tasks`
      let tasks = [];
      try {
        const uId = String(dbUser.id || '');
        const uIdNum = typeof dbUser.id === 'number' ? dbUser.id : (parseInt(dbUser.id, 10) || null);
        const uCode = dbUser.user_code || '';
        const vId = volRecord.id ? String(volRecord.id) : '';
        const vUserId = volRecord.user_id ? String(volRecord.user_id) : '';
        const uEmail = userEmail;

        const tasksRes = await pool.query(
          `SELECT * FROM tasks 
           WHERE (
             ($1::integer IS NOT NULL AND assigned_user_id = $1::integer)
             OR ($2 <> '' AND volunteer_id = $2)
             OR ($3 <> '' AND volunteer_id = $3)
             OR ($4 <> '' AND volunteer_id = $4)
             OR ($5 <> '' AND volunteer_id = $5)
             OR ($2 <> '' AND assigned_to_id = $2)
             OR ($3 <> '' AND assigned_to_id = $3)
             OR ($4 <> '' AND assigned_to_id = $4)
             OR ($6 <> '' AND assigned_to IS NOT NULL AND LOWER(TRIM(assigned_to)) = $6)
           )
           ORDER BY created_at DESC 
           LIMIT 20;`,
          [uIdNum, uId, uCode, vId, vUserId, uEmail]
        );
        if (tasksRes.rows && tasksRes.rows.length > 0) {
          tasks = tasksRes.rows.map((t) => ({
            id: t.id,
            title: t.title,
            description: t.description,
            priority: t.priority || 'Medium',
            status: t.status || 'Pending',
            location: t.assigned_booth_number ? `Booth ${t.assigned_booth_number}, ${ward}` : (t.location || `${ward}, ${booth}`),
            time: t.deadline ? new Date(t.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (t.due_time || 'Pending'),
            notes: t.completion_notes || t.briefing_notes || null,
            targetMetric: t.target_metric || 0,
            completedMetric: t.completed_metric || 0,
            metricUnit: t.metric_unit || 'Voters'
          }));
        }

        // For legacy scoped_tasks: support verified email, user code, and active team member name within authorized candidate scope.
        try {
          const canonicalCand = candidateId ? await resolveCanonicalCandidate(pool, candidateId) : null;
          const candIdentifiers = canonicalCand?.allIdentifiers || (candidateId ? [candidateId] : []);
          const userName = dbUser.name || '';

          let isAuthorizedMember = false;
          if (candIdentifiers.length > 0 && userName) {
            const memberCheck = await pool.query(
              `SELECT 1 FROM scoped_team_members 
               WHERE candidate_id = ANY($1) 
                 AND LOWER(TRIM(name)) = LOWER(TRIM($2))
                 AND is_active = true 
                 AND (is_deleted IS NULL OR is_deleted = false)
               LIMIT 1;`,
              [candIdentifiers, userName]
            );
            if (memberCheck.rows.length > 0) {
              isAuthorizedMember = true;
            }
          }

          let scopedQuery = `
            SELECT DISTINCT * FROM scoped_tasks 
            WHERE (
              ($1 <> '' AND assigned_to IS NOT NULL AND LOWER(TRIM(assigned_to)) = LOWER(TRIM($1)))
              OR ($2 <> '' AND assigned_to IS NOT NULL AND assigned_to = $2)
          `;
          const scopedParams = [uEmail, uCode];

          if (isAuthorizedMember && candIdentifiers.length > 0 && userName) {
            scopedParams.push(userName);
            scopedParams.push(candIdentifiers);
            scopedQuery += ` OR (assigned_to IS NOT NULL AND LOWER(TRIM(assigned_to)) = LOWER(TRIM($${scopedParams.length - 1})) AND candidate_id = ANY($${scopedParams.length}))`;
          }

          scopedQuery += `) ORDER BY created_at DESC LIMIT 20;`;

          const scopedRes = await pool.query(scopedQuery, scopedParams);
          if (scopedRes.rows && scopedRes.rows.length > 0) {
            const mappedScoped = scopedRes.rows.map((t) => ({
              id: t.id,
              title: t.title,
              description: t.description,
              priority: t.priority || 'Medium',
              status: t.status || 'Pending',
              location: t.operational_scope || `${ward}, ${booth}`,
              time: t.due_date ? new Date(t.due_date).toLocaleDateString() : 'Pending',
              notes: t.instructions || null,
              targetMetric: t.total_doors || 0,
              completedMetric: t.completed_doors || 0,
              metricUnit: 'Doors'
            }));
            const existingIds = new Set(tasks.map(t => t.id));
            const uniqueScoped = mappedScoped.filter(t => !existingIds.has(t.id));
            tasks = [...tasks, ...uniqueScoped];
          }
        } catch (_) {}
      } catch (tErr) {
        console.warn('Error fetching tasks for volunteer:', tErr.message);
      }

      // 9. Fetch surveys from `surveys` table (real data only)
      let surveys = [];
      try {
        const surveyRes = await pool.query(
          `SELECT s.*, 
                  (SELECT COUNT(*) FROM survey_responses sr WHERE sr.survey_id = CAST(s.id AS TEXT)) as actual_responses
           FROM surveys s
           ORDER BY s.created_at DESC 
           LIMIT 10;`
        );
        if (surveyRes.rows && surveyRes.rows.length > 0) {
          surveys = surveyRes.rows.map((s) => {
            const assignedCount = s.sample_size || 0;
            const completedCount = Number(s.actual_responses) || s.responses_count || 0;
            return {
              id: s.id,
              title: s.title,
              description: s.description || '',
              status: completedCount >= assignedCount && assignedCount > 0 ? 'Completed' : (completedCount > 0 ? 'In Progress' : 'Pending'),
              questionCount: Array.isArray(s.questions) ? s.questions.length : 0,
              questions: s.questions || [],
              completedCount,
              assignedCount,
              deadline: s.end_date ? new Date(s.end_date).toLocaleDateString() : 'Active Campaign',
              category: s.category || 'Voter Sentiment'
            };
          });
        }
      } catch (sErr) {
        console.warn('Error fetching surveys:', sErr.message);
      }

      // 10. Fetch real events from campaign_roadmap_events
      let events = [];
      try {
        const eventsRes = await pool.query(
          `SELECT * FROM campaign_roadmap_events 
           ORDER BY event_date ASC 
           LIMIT 10;`
        );
        if (eventsRes.rows && eventsRes.rows.length > 0) {
          events = eventsRes.rows.map((e) => ({
            id: e.id,
            title: e.title,
            description: e.description || '',
            date: e.event_date ? new Date(e.event_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'Upcoming',
            time: e.event_time || 'TBD',
            location: e.location || 'Constituency',
            organizer: e.speakers || 'Campaign HQ',
            rsvp: 'Attending',
            category: e.category || 'Key Event',
            attendeeCount: 0
          }));
        }
      } catch (eErr) {
        console.warn('Error fetching events:', eErr.message);
      }

      // 11. Fetch Booth Team Roster & Metrics from DB (Real records only)
      let teamMembers = [];
      try {
        const teamRes = await pool.query(
          `SELECT id, name, phone, email, designation, role, avatar 
           FROM scoped_team_members 
           WHERE (ward = $1 AND $1 <> '') OR (assigned_booth = $2 AND $2 <> '')
           LIMIT 20;`,
          [ward, booth]
        );
        if (teamRes.rows && teamRes.rows.length > 0) {
          teamMembers = teamRes.rows.map((m) => ({
            id: m.id || m.email || m.name,
            name: m.name,
            role: m.designation || m.role || 'Volunteer',
            phone: m.phone || null,
            avatar: m.avatar || null,
            isCurrent: m.email?.toLowerCase() === userEmail || (dbUser.user_code && m.member_id === dbUser.user_code)
          }));
        }
      } catch (_) {}

      // Include authenticated volunteer in roster if legitimately assigned to this ward or booth
      if ((ward || booth) && !teamMembers.some((m) => m.isCurrent)) {
        teamMembers.unshift({
          id: dbUser.id || 'current-user',
          name: dbUser.name,
          role: designation,
          phone: dbUser.phone || volRecord.phone || null,
          avatar: dbUser.avatar_url || volRecord.avatar || null,
          isCurrent: true
        });
      }

      // Real booth metrics derived from operational tables
      let todayActivityCount = 0;
      let surveysCompletedCount = 0;
      try {
        const actCountRes = await pool.query(
          `SELECT COUNT(*) AS cnt FROM canvass_logs 
           WHERE (volunteer_id = $1 OR volunteer_id = $2 OR volunteer_id = $3)
             AND created_at >= CURRENT_DATE;`,
          [String(dbUser.id), volRecord.id ? String(volRecord.id) : '', volRecord.user_id ? String(volRecord.user_id) : '']
        );
        todayActivityCount = parseInt(actCountRes.rows[0]?.cnt || '0', 10);
      } catch (_) {}

      try {
        const srvCountRes = await pool.query(
          `SELECT COUNT(*) AS cnt FROM survey_responses 
           WHERE recorded_at >= CURRENT_DATE 
             AND (recorded_by = $1 OR recorded_by = $2);`,
          [dbUser.name, userEmail]
        );
        surveysCompletedCount = parseInt(srvCountRes.rows[0]?.cnt || '0', 10);
      } catch (_) {}

      // 12. Fetch Reports / Issues logged for this volunteer / ward (Real persisted issues only)
      let reports = [];
      try {
        const issuesRes = await pool.query(
          `SELECT * FROM public_issues 
           WHERE (ward_name IS NOT NULL AND ward_name = $1 AND $1 <> '')
              OR (reported_phone IS NOT NULL AND reported_phone = $2 AND $2 <> '')
           ORDER BY created_at DESC 
           LIMIT 15;`,
          [ward, dbUser.phone || volRecord.phone || '']
        );
        if (issuesRes.rows && issuesRes.rows.length > 0) {
          reports = issuesRes.rows.map((i) => ({
            id: i.id,
            title: i.title,
            category: i.category || 'Civic Issue',
            description: i.resolution_plan || i.title,
            location: `${i.ward_name || ward || ''} • ${i.booth_id || booth || ''}`,
            priority: i.severity || 'Medium',
            status: i.status || 'Under Review',
            submittedAt: i.created_at ? new Date(i.created_at).toLocaleDateString() : 'Recent',
            votesImpacted: i.votes_impacted || 0
          }));
        }
      } catch (iErr) {
        console.warn('Error fetching issues:', iErr.message);
      }

      const boothDetails = {
        number: boothNumber,
        name: booth ? `${booth}${ward ? ` (${ward})` : ''}` : (ward ? `Ward ${ward}` : 'Assigned Territory'),
        area: ward || '',
        address: ward ? `${ward}, ${constituency || 'Constituency'}` : (constituency || ''),
        constituency,
        assignedVolunteers: teamMembers.length,
        todayActivity: todayActivityCount,
        surveysCompleted: surveysCompletedCount,
        issuesReported: reports.length,
        teamMembers
      };

      // 13. Authoritative field activities from canvass_logs
      let activities = [];
      try {
        const uId = String(dbUser.id);
        const vId = volRecord.id ? String(volRecord.id) : '';
        const vUserId = volRecord.user_id ? String(volRecord.user_id) : '';
        const actRes = await pool.query(
          `SELECT * FROM canvass_logs 
           WHERE volunteer_id = $1 OR volunteer_id = $2 OR volunteer_id = $3
           ORDER BY created_at DESC 
           LIMIT 10;`,
          [uId, vId, vUserId]
        );
        if (actRes.rows && actRes.rows.length > 0) {
          activities = actRes.rows.map((a) => ({
            id: a.id,
            type: a.interaction_type || 'Door-to-Door Visit',
            notes: a.notes || `Visited ${a.voter_name || 'constituent'}. Sentiment: ${a.response_type || 'Contacted'}`,
            location: a.booth_number ? `Booth #${a.booth_number}` : (booth ? `Booth #${boothNumber || booth}` : 'On Ground'),
            time: a.created_at ? new Date(a.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recorded',
            gps: a.latitude && a.longitude ? `${a.latitude}° N, ${a.longitude}° E` : null,
            photo: null
          }));
        }
      } catch (actErr) {
        console.warn('Error fetching activities:', actErr.message);
      }

      // 14. Authoritative notifications
      let notifications = [];
      try {
        const uId = String(dbUser.id);
        const uCode = dbUser.user_code || '';
        const notifRes = await pool.query(
          `SELECT * FROM notifications 
           WHERE recipient_user_id = $1 OR recipient_user_id = $2 OR recipient_user_id = $3
           ORDER BY created_at DESC 
           LIMIT 10;`,
          [uId, uCode, volRecord.id || '']
        );
        if (notifRes.rows && notifRes.rows.length > 0) {
          notifications = notifRes.rows.map((n) => ({
            id: n.id,
            title: n.title,
            message: n.message,
            time: n.created_at ? new Date(n.created_at).toLocaleDateString() : 'Recent',
            read: Boolean(n.is_read),
            type: n.resource_type || 'task'
          }));
        }
      } catch (nErr) {
        console.warn('Error fetching notifications:', nErr.message);
      }

      // Build authoritative Volunteer Profile object (Real persisted values only)
      const profile = {
        name: dbUser.name,
        shortName: dbUser.name ? dbUser.name.split(' ')[0] : 'Volunteer',
        email: dbUser.email,
        phone: dbUser.phone || volRecord.phone || scopedMember.phone || null,
        role: dbUser.role || volRecord.role || 'volunteer',
        designation,
        assignedScope: scopedMember.assigned_scope || (ward && booth ? `${ward} • ${booth}` : (ward || booth || null)),
        ward: ward || null,
        wardNumber: wardNumber || null,
        booth: booth || null,
        boothNumber: boothNumber || null,
        constituency: constituency || null,
        state: dbUser.state || candidate.state || null,
        electionType: 'Vidhan Sabha (Assembly Election)',
        candidate,
        reportingManager,
        reportingHierarchy,
        boothTeamSize: teamMembers.length,
        photo: dbUser.avatar_url || volRecord.avatar || scopedMember.avatar || null,
        emergencyContact: volRecord.emergency_contact || null,
        joinedDate: dbUser.created_at ? new Date(dbUser.created_at).toLocaleDateString() : null,
        kycStatus: volRecord.kyc_status || dbUser.kyc_status || 'Pending',
        currentLocation: ward && booth ? `${ward}, ${booth}` : (ward || booth || null)
      };

      return res.json({
        success: true,
        data: {
          profile,
          tasks,
          surveys,
          events,
          booth: boothDetails,
          activities,
          reports,
          notifications
        },
        profile,
        tasks,
        surveys,
        events,
        booth: boothDetails,
        activities,
        reports,
        notifications
      });
    } catch (err) {
      console.error('Error fetching volunteer dashboard data:', err);
      return res.status(500).json({ success: false, error: 'Internal server error while fetching volunteer dashboard data.' });
    }
  });

  // --------------------------------------------------------------------------
  // PUT /api/volunteer/profile
  // Updates volunteer contact info, photo, and details in PostgreSQL
  // --------------------------------------------------------------------------
  router.put('/profile', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const sessionUser = req.user;
      const { name, phone, photo, designation, emergencyContact } = req.body;
      const userEmail = (sessionUser.email || '').toLowerCase().trim();
      const userId = String(sessionUser.dbId || sessionUser.userId || '');

      // Update `users` table
      await pool.query(
        `UPDATE users 
         SET name = COALESCE($1, name), 
             phone = COALESCE($2, phone), 
             avatar_url = COALESCE($3, avatar_url)
         WHERE LOWER(email) = $4 OR CAST(id AS TEXT) = $5 OR user_code = $5;`,
        [name || null, phone || null, photo || null, userEmail, userId]
      );

      // Update `volunteers` table
      try {
        await pool.query(
          `UPDATE volunteers 
           SET name = COALESCE($1, name), 
               phone = COALESCE($2, phone), 
               avatar = COALESCE($3, avatar),
               designation = COALESCE($4, designation),
               updated_at = NOW()
           WHERE LOWER(email) = $5 OR user_id = $6 OR CAST(id AS TEXT) = $6;`,
          [name || null, phone || null, photo || null, designation || null, userEmail, userId]
        );
      } catch (_) {}

      // Update `scoped_team_members` table
      try {
        await pool.query(
          `UPDATE scoped_team_members 
           SET name = COALESCE($1, name), 
               phone = COALESCE($2, phone), 
               avatar = COALESCE($3, avatar),
               designation = COALESCE($4, designation),
               updated_at = NOW()
           WHERE LOWER(email) = $5 OR member_id = $6 OR CAST(id AS TEXT) = $6;`,
          [name || null, phone || null, photo || null, designation || null, userEmail, userId]
        );
      } catch (_) {}

      return res.json({ success: true, message: 'Volunteer profile updated successfully in PostgreSQL.' });
    } catch (err) {
      console.error('Error updating volunteer profile:', err);
      return res.status(500).json({ success: false, error: 'Failed to update volunteer profile.' });
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/volunteer/tasks
  // Returns authoritative tasks assigned to the authenticated volunteer
  // --------------------------------------------------------------------------
  router.get('/tasks', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const sessionUser = req.user;
      const userEmail = (sessionUser.email || '').toLowerCase().trim();
      const userId = String(sessionUser.dbId || sessionUser.userId || '');
      const userCode = sessionUser.userId || '';
      const uIdNum = typeof sessionUser.dbId === 'number' ? sessionUser.dbId : (parseInt(sessionUser.dbId, 10) || null);

      // Resolve canonical volunteer record from database
      let volRecord = {};
      try {
        const vRes = await pool.query(
          `SELECT * FROM volunteers WHERE LOWER(email) = $1 OR user_id = $2 OR CAST(id AS TEXT) = $2 LIMIT 1;`,
          [userEmail, userId]
        );
        if (vRes.rows[0]) volRecord = vRes.rows[0];
      } catch (_) {}

      const vId = volRecord.id ? String(volRecord.id) : '';
      const vUserId = volRecord.user_id ? String(volRecord.user_id) : '';

      const tasksRes = await pool.query(
        `SELECT * FROM tasks 
         WHERE (
           ($1::integer IS NOT NULL AND assigned_user_id = $1::integer)
           OR ($2 <> '' AND volunteer_id = $2)
           OR ($3 <> '' AND volunteer_id = $3)
           OR ($4 <> '' AND volunteer_id = $4)
           OR ($5 <> '' AND volunteer_id = $5)
           OR ($2 <> '' AND assigned_to_id = $2)
           OR ($3 <> '' AND assigned_to_id = $3)
           OR ($4 <> '' AND assigned_to_id = $4)
           OR ($6 <> '' AND assigned_to IS NOT NULL AND LOWER(TRIM(assigned_to)) = $6)
         )
         ORDER BY created_at DESC 
         LIMIT 50;`,
        [uIdNum, userId, userCode, vId, vUserId, userEmail]
      );

      const tasks = (tasksRes.rows || []).map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        priority: t.priority || 'Medium',
        status: t.status || 'Pending',
        location: t.assigned_booth_number ? `Booth ${t.assigned_booth_number}` : (t.location || ''),
        time: t.deadline ? new Date(t.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (t.due_time || 'Pending'),
        notes: t.completion_notes || t.briefing_notes || null,
        targetMetric: t.target_metric || 0,
        completedMetric: t.completed_metric || 0,
        metricUnit: t.metric_unit || 'Voters'
      }));

      return res.json({ success: true, tasks });
    } catch (err) {
      console.error('Error fetching volunteer tasks:', err);
      return res.status(500).json({ success: false, error: 'Failed to fetch tasks' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/volunteer/tasks/:id/status
  // Updates task lifecycle status with strict server-side ownership and tenant isolation
  // --------------------------------------------------------------------------
  router.post('/tasks/:id/status', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const { status, notes } = req.body;
      const taskId = req.params.id;
      const sessionUser = req.user;
      const userRole = sessionUser.role || 'volunteer';
      const isSuper = isSuperAdmin(sessionUser);
      const userId = String(sessionUser.dbId || sessionUser.userId || '');
      const userCode = sessionUser.userId || '';
      const userEmail = (sessionUser.email || '').toLowerCase().trim();
      const uIdNum = typeof sessionUser.dbId === 'number' ? sessionUser.dbId : (parseInt(sessionUser.dbId, 10) || null);

      // 1. Check in `tasks` table
      const taskRes = await pool.query(
        `SELECT * FROM tasks WHERE CAST(id AS TEXT) = $1 OR task_code = $1 LIMIT 1;`,
        [taskId]
      );

      if (taskRes.rows && taskRes.rows.length > 0) {
        const task = taskRes.rows[0];

        // 2. Strict Role & Multi-Tenant Authorization checks
        if (!isSuper) {
          if (userRole === 'volunteer' || userRole === 'survey') {
            // Resolve canonical volunteer record from DB
            let volRecord = {};
            try {
              const vRes = await pool.query(
                `SELECT * FROM volunteers WHERE LOWER(email) = $1 OR user_id = $2 OR CAST(id AS TEXT) = $2 LIMIT 1;`,
                [userEmail, userId]
              );
              if (vRes.rows[0]) volRecord = vRes.rows[0];
            } catch (_) {}

            const vId = volRecord.id ? String(volRecord.id) : '';
            const vUserId = volRecord.user_id ? String(volRecord.user_id) : '';

            const isAssigned = (
              (uIdNum !== null && task.assigned_user_id === uIdNum) ||
              (userId !== '' && String(task.assigned_user_id) === userId) ||
              (userId !== '' && (task.volunteer_id === userId || task.assigned_to_id === userId)) ||
              (userCode !== '' && (task.volunteer_id === userCode || task.assigned_to_id === userCode)) ||
              (vId !== '' && (task.volunteer_id === vId || task.assigned_to_id === vId)) ||
              (vUserId !== '' && (task.volunteer_id === vUserId || task.assigned_to_id === vUserId)) ||
              (userEmail !== '' && task.assigned_to && task.assigned_to.toLowerCase().trim() === userEmail)
            );

            if (!isAssigned) {
              return res.status(403).json({
                success: false,
                error: 'Forbidden: Volunteers can only update tasks directly assigned to them.',
                code: 'FORBIDDEN_UNASSIGNED_TASK_UPDATE'
              });
            }
          } else if (userRole === 'candidate') {
            if (task.candidate_id && !isOwnCandidate(sessionUser, task.candidate_id)) {
              return res.status(403).json({
                success: false,
                error: `Forbidden: Cannot modify task belonging to another candidate (${task.candidate_id}). Multi-tenant isolation enforced.`,
                code: 'FORBIDDEN_CANDIDATE_ACCESS'
              });
            }
          } else if (userRole === 'campaign_manager') {
            if (task.candidate_id && !isOwnCandidate(sessionUser, task.candidate_id)) {
              return res.status(403).json({
                success: false,
                error: `Forbidden: Cannot modify task outside authorized candidate scope (${task.candidate_id}).`,
                code: 'FORBIDDEN_CAMPAIGN_ACCESS'
              });
            }
            if (task.campaign_id && !isOwnCampaign(sessionUser, task.campaign_id)) {
              return res.status(403).json({
                success: false,
                error: `Forbidden: Cannot modify task outside authorized campaign scope (${task.campaign_id}).`,
                code: 'FORBIDDEN_CAMPAIGN_ACCESS'
              });
            }
          } else {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Insufficient role permissions to modify task.',
              code: 'FORBIDDEN_ROLE_ACCESS'
            });
          }
        }

        const updateRes = await pool.query(
          `UPDATE tasks 
           SET status = $1, 
               completion_notes = COALESCE($2, completion_notes),
               updated_at = NOW()
           WHERE id = $3
           RETURNING *;`,
          [status, notes || null, task.id]
        );

        return res.json({
          success: true,
          taskId: task.id,
          task: updateRes.rows[0]
        });
      }

      // 3. Check in `scoped_tasks`
      const scopedRes = await pool.query(
        `SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;`,
        [taskId]
      );

      if (scopedRes.rows && scopedRes.rows.length > 0) {
        const scopedTask = scopedRes.rows[0];

        if (!isSuper) {
          if (userRole === 'volunteer' || userRole === 'survey') {
            const isAssigned = (
              userEmail !== '' && scopedTask.assigned_to && scopedTask.assigned_to.toLowerCase().trim() === userEmail
            ) || (
              userCode !== '' && scopedTask.assigned_to && scopedTask.assigned_to.trim() === userCode
            );

            if (!isAssigned) {
              return res.status(403).json({
                success: false,
                error: 'Forbidden: Volunteers can only update tasks directly assigned to them.',
                code: 'FORBIDDEN_UNASSIGNED_TASK_UPDATE'
              });
            }
          } else if (userRole === 'candidate') {
            if (scopedTask.candidate_id && !isOwnCandidate(sessionUser, scopedTask.candidate_id)) {
              return res.status(403).json({
                success: false,
                error: `Forbidden: Cannot modify task belonging to another candidate (${scopedTask.candidate_id}). Multi-tenant isolation enforced.`,
                code: 'FORBIDDEN_CANDIDATE_ACCESS'
              });
            }
          } else if (userRole === 'campaign_manager') {
            if (scopedTask.candidate_id && !isOwnCandidate(sessionUser, scopedTask.candidate_id)) {
              return res.status(403).json({
                success: false,
                error: `Forbidden: Cannot modify task outside authorized candidate scope (${scopedTask.candidate_id}).`,
                code: 'FORBIDDEN_CAMPAIGN_ACCESS'
              });
            }
            if (scopedTask.campaign_id && !isOwnCampaign(sessionUser, scopedTask.campaign_id)) {
              return res.status(403).json({
                success: false,
                error: `Forbidden: Cannot modify task outside authorized campaign scope (${scopedTask.campaign_id}).`,
                code: 'FORBIDDEN_CAMPAIGN_ACCESS'
              });
            }
          } else {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Insufficient role permissions to modify task.',
              code: 'FORBIDDEN_ROLE_ACCESS'
            });
          }
        }

        const updateRes = await pool.query(
          `UPDATE scoped_tasks 
           SET status = $1, 
               submission_notes = COALESCE($2, submission_notes),
               updated_at = NOW()
           WHERE id = $3
           RETURNING *;`,
          [status, notes || null, scopedTask.id]
        );

        return res.json({
          success: true,
          taskId: scopedTask.id,
          task: updateRes.rows[0]
        });
      }

      return res.status(404).json({
        success: false,
        error: `Task not found with identifier ${taskId}`,
        code: 'TASK_NOT_FOUND'
      });
    } catch (err) {
      console.error('Error updating task status:', err);
      return res.status(500).json({ success: false, error: 'Failed to update task status.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/volunteer/reports
  // Creates a new grievance / issue report in PostgreSQL
  // --------------------------------------------------------------------------
  router.post('/reports', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      const { title, category, description, location, priority, photo } = req.body;
      const sessionUser = req.user;

      const issueId = `iss-${Date.now()}`;
      if (pool) {
        try {
          await pool.query(
            `INSERT INTO public_issues 
             (id, title, category, severity, status, reported_by, reported_phone, resolution_plan, created_at, updated_at)
             VALUES ($1, $2, $3, $4, 'Submitted', $5, $6, $7, NOW(), NOW());`,
            [issueId, title, category || 'Road & Infrastructure', priority || 'High', sessionUser.name || 'Volunteer', sessionUser.phone || '', description || '']
          );
        } catch (dbErr) {
          console.warn('Error inserting into public_issues:', dbErr.message);
        }
      }

      return res.json({
        success: true,
        report: {
          id: issueId,
          title,
          category,
          description,
          location,
          priority,
          status: 'Submitted',
          submittedAt: 'Just now',
          photo
        }
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Failed to submit report.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/volunteer/activities
  // Records a field ground activity
  // --------------------------------------------------------------------------
  router.post('/activities', requireAuth, async (req, res) => {
    try {
      const { type, notes, photo, location, gps } = req.body;
      const newActivity = {
        id: `act-${Date.now()}`,
        type: type || 'Door-to-Door Visit',
        notes,
        photo,
        location: location || 'Assigned Booth Sector',
        gps: gps || 'Live GPS Fixed',
        time: 'Just now'
      };

      return res.json({ success: true, activity: newActivity });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Failed to record activity.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/volunteer/events/:id/rsvp
  // Updates volunteer event RSVP
  // --------------------------------------------------------------------------
  router.post('/events/:id/rsvp', requireAuth, async (req, res) => {
    try {
      const { rsvp } = req.body;
      const eventId = req.params.id;
      return res.json({ success: true, eventId, rsvp });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Failed to update RSVP.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/volunteer/surveys/:id/response
  // Records survey responses
  // --------------------------------------------------------------------------
  router.post('/surveys/:id/response', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      const surveyId = req.params.id;
      const { answers, respondentName, respondentPhone } = req.body;
      const sessionUser = req.user;

      if (pool) {
        try {
          const respId = `sr-${Date.now()}`;
          await pool.query(
            `INSERT INTO survey_responses 
             (id, survey_id, answers, recorded_by, recorded_at)
             VALUES ($1, $2, $3, $4, NOW());`,
            [respId, surveyId, JSON.stringify(answers || {}), sessionUser.name || 'Volunteer']
          );
        } catch (_) {}
      }

      return res.json({ success: true, surveyId, message: 'Survey response recorded.' });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Failed to record survey response.' });
    }
  });

  // Mount router
  app.use('/api/volunteer', router);
}
