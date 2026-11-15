/**
 * Batch 3: Strategic Master Plan API Routes
 * Implements PostgreSQL-backed Objectives, Milestones, Progress & Audit History
 */

import { Router } from 'express';
import { requireAuth, isSuperAdmin, isOwnCandidate, isOwnConstituency, isOwnCampaign } from './authMiddleware.js';

export function registerStrategicMasterPlanRoutes(app, pool) {
  const router = Router();

  const safeQuery = async (sql, params = []) => {
    if (!pool) return { rows: [], rowCount: 0 };
    try {
      return await pool.query(sql, params);
    } catch (err) {
      console.warn(`[StrategicMasterPlan DB Warning] ${err.message}`);
      return { rows: [], rowCount: 0 };
    }
  };

  // Helper to resolve candidate ownership / ownership IDs
  const resolveCandidateOwnershipIds = async (rawCandidateId) => {
    if (!rawCandidateId) return [];
    const ids = [rawCandidateId];
    const cRes = await safeQuery('SELECT id, user_id, candidate_code FROM candidates WHERE id = $1 OR user_id = $1 OR candidate_code = $1 LIMIT 1;', [rawCandidateId]);
    if (cRes.rows[0]) {
      const r = cRes.rows[0];
      if (r.id && !ids.includes(r.id)) ids.push(r.id);
      if (r.user_id && !ids.includes(r.user_id)) ids.push(r.user_id);
      if (r.candidate_code && !ids.includes(r.candidate_code)) ids.push(r.candidate_code);
    }
    return ids;
  };

  // 1. Strategic Overview Dashboard & Metrics
  router.get('/api/strategic-plan/:candidateId/overview', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && (isOwnCandidate(user, candidateId) || user.candidateId === candidateId || user.candidate_id === candidateId);
      const isCM = user.role === 'campaign_manager';

      if (!isSuper && !isCand && !isCM) {
        return res.status(403).json({ success: false, error: 'Unauthorized access to strategic master plan.' });
      }

      const ownershipIds = await resolveCandidateOwnershipIds(candidateId);

      // Query objectives
      const objRes = await safeQuery(
        `SELECT id, objective_id, title, category, priority, measurable_target, target_date, responsible_name, status, blocker_reason 
         FROM strategic_objectives WHERE candidate_id = ANY($1::text[]);`,
        [ownershipIds]
      );
      const objectives = objRes.rows;

      // Query milestones
      const milRes = await safeQuery(
        `SELECT id, milestone_id, objective_id, title, priority, target_date, responsible_name, status, completion_date 
         FROM strategic_milestones WHERE candidate_id = ANY($1::text[]);`,
        [ownershipIds]
      );
      const milestones = milRes.rows;

      const now = new Date();
      let completedObjectives = 0;
      let inProgressObjectives = 0;
      let blockedObjectives = 0;
      let notStartedObjectives = 0;

      for (const o of objectives) {
        const st = String(o.status || '').toLowerCase();
        if (st.includes('complet')) completedObjectives++;
        else if (st.includes('progress') || st.includes('active')) inProgressObjectives++;
        else if (st.includes('block')) blockedObjectives++;
        else notStartedObjectives++;
      }

      let completedMilestones = 0;
      let upcomingMilestones = 0;
      let overdueMilestones = 0;
      let inProgressMilestones = 0;

      for (const m of milestones) {
        const st = String(m.status || '').toLowerCase();
        const tDate = m.target_date ? new Date(m.target_date) : null;
        if (st.includes('complet')) {
          completedMilestones++;
        } else {
          if (tDate && tDate < now && !st.includes('complet')) {
            overdueMilestones++;
          } else if (st.includes('progress')) {
            inProgressMilestones++;
            upcomingMilestones++;
          } else {
            upcomingMilestones++;
          }
        }
      }

      const totalObjectives = objectives.length;
      const totalMilestones = milestones.length;

      // Overall completion calculation: average of objective completion % and milestone completion %
      const objPct = totalObjectives > 0 ? Math.round((completedObjectives / totalObjectives) * 100) : 0;
      const milPct = totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;
      const planCompletionPercent = totalObjectives === 0 && totalMilestones === 0 ? 0 : Math.round((objPct + milPct) / 2);

      res.json({
        success: true,
        candidateId,
        metrics: {
          totalObjectives,
          completedObjectives,
          inProgressObjectives,
          blockedObjectives,
          notStartedObjectives,
          totalMilestones,
          completedMilestones,
          upcomingMilestones,
          overdueMilestones,
          inProgressMilestones,
          planCompletionPercent
        },
        objectives,
        milestones
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 2. List Objectives
  router.get('/api/strategic-plan/:candidateId/objectives', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const ownershipIds = await resolveCandidateOwnershipIds(candidateId);
      const resObj = await safeQuery(
        `SELECT * FROM strategic_objectives WHERE candidate_id = ANY($1::text[]) ORDER BY created_at DESC;`,
        [ownershipIds]
      );
      res.json({ success: true, objectives: resObj.rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 3. Create Objective
  router.post('/api/strategic-plan/:candidateId/objectives', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const { title, description, category, priority, measurableTarget, targetDate, responsibleId, responsibleName, status, notes } = req.body;
      const user = req.user;

      if (!title) {
        return res.status(400).json({ success: false, error: 'Objective title is required.' });
      }

      const objectiveId = `obj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const ownershipIds = await resolveCandidateOwnershipIds(candidateId);
      const primCandidateId = ownershipIds[0] || candidateId;

      const insRes = await safeQuery(
        `INSERT INTO strategic_objectives (
           objective_id, candidate_id, title, description, category, priority, measurable_target,
           target_date, responsible_id, responsible_name, status, notes, created_by, updated_by
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING *;`,
        [
          objectiveId, primCandidateId, title, description || '', category || 'Field Operations',
          priority || 'Medium', measurableTarget || '', targetDate || null, responsibleId || null,
          responsibleName || null, status || 'Not Started', notes || '', user.id || user.userId, user.id || user.userId
        ]
      );

      // Log audit history
      await safeQuery(
        `INSERT INTO strategic_audit_history (entity_type, entity_id, candidate_id, action, actor_id, actor_name, details)
         VALUES ($1, $2, $3, $4, $5, $6, $7);`,
        ['objective', objectiveId, primCandidateId, 'CREATE', user.id || user.userId, user.name || 'User', JSON.stringify({ title, category, priority, status })]
      );

      res.status(201).json({ success: true, objective: insRes.rows[0] });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 4. Update Objective
  router.put('/api/strategic-plan/:candidateId/objectives/:objectiveId', requireAuth, async (req, res) => {
    try {
      const { candidateId, objectiveId } = req.params;
      const { title, description, category, priority, measurableTarget, targetDate, responsibleId, responsibleName, status, notes, blockerReason } = req.body;
      const user = req.user;

      const ownershipIds = await resolveCandidateOwnershipIds(candidateId);

      const updRes = await safeQuery(
        `UPDATE strategic_objectives
         SET title = COALESCE($1, title),
             description = COALESCE($2, description),
             category = COALESCE($3, category),
             priority = COALESCE($4, priority),
             measurable_target = COALESCE($5, measurable_target),
             target_date = COALESCE($6, target_date),
             responsible_id = COALESCE($7, responsible_id),
             responsible_name = COALESCE($8, responsible_name),
             status = COALESCE($9, status),
             notes = COALESCE($10, notes),
             blocker_reason = COALESCE($11, blocker_reason),
             updated_by = $12,
             updated_at = NOW()
         WHERE objective_id = $13 AND candidate_id = ANY($14::text[])
         RETURNING *;`,
        [
          title, description, category, priority, measurableTarget, targetDate,
          responsibleId, responsibleName, status, notes, blockerReason,
          user.id || user.userId, objectiveId, ownershipIds
        ]
      );

      if (updRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Objective not found.' });
      }

      await safeQuery(
        `INSERT INTO strategic_audit_history (entity_type, entity_id, candidate_id, action, actor_id, actor_name, details)
         VALUES ($1, $2, $3, $4, $5, $6, $7);`,
        ['objective', objectiveId, ownershipIds[0], 'UPDATE', user.id || user.userId, user.name || 'User', JSON.stringify({ title, status, priority })]
      );

      res.json({ success: true, objective: updRes.rows[0] });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 5. List Milestones
  router.get('/api/strategic-plan/:candidateId/milestones', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const ownershipIds = await resolveCandidateOwnershipIds(candidateId);
      const resMil = await safeQuery(
        `SELECT m.*, o.title as objective_title 
         FROM strategic_milestones m 
         LEFT JOIN strategic_objectives o ON m.objective_id = o.objective_id 
         WHERE m.candidate_id = ANY($1::text[]) ORDER BY m.target_date ASC NULLS LAST;`,
        [ownershipIds]
      );
      res.json({ success: true, milestones: resMil.rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 6. Create Milestone
  router.post('/api/strategic-plan/:candidateId/milestones', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const { objectiveId, title, description, priority, targetDate, responsibleId, responsibleName, status, notes, electionPhaseId } = req.body;
      const user = req.user;

      if (!title) {
        return res.status(400).json({ success: false, error: 'Milestone title is required.' });
      }

      const milestoneId = `mil-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const ownershipIds = await resolveCandidateOwnershipIds(candidateId);
      const primCandidateId = ownershipIds[0] || candidateId;

      const isCompleted = String(status || '').toLowerCase().includes('complet');
      const completionDate = isCompleted ? new Date().toISOString() : null;
      const completionActor = isCompleted ? (user.name || 'User') : null;

      const insRes = await safeQuery(
        `INSERT INTO strategic_milestones (
           milestone_id, objective_id, candidate_id, title, description, priority,
           target_date, responsible_id, responsible_name, status, notes, completion_date, completion_actor,
           election_phase_id, created_by, updated_by
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         RETURNING *;`,
        [
          milestoneId, objectiveId || null, primCandidateId, title, description || '', priority || 'Medium',
          targetDate || null, responsibleId || null, responsibleName || null, status || 'Not Started',
          notes || '', completionDate, completionActor, electionPhaseId || null, user.id || user.userId, user.id || user.userId
        ]
      );

      await safeQuery(
        `INSERT INTO strategic_audit_history (entity_type, entity_id, candidate_id, action, actor_id, actor_name, details)
         VALUES ($1, $2, $3, $4, $5, $6, $7);`,
        ['milestone', milestoneId, primCandidateId, 'CREATE', user.id || user.userId, user.name || 'User', JSON.stringify({ title, priority, status })]
      );

      res.status(201).json({ success: true, milestone: insRes.rows[0] });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 7. Update Milestone
  router.put('/api/strategic-plan/:candidateId/milestones/:milestoneId', requireAuth, async (req, res) => {
    try {
      const { candidateId, milestoneId } = req.params;
      const { objectiveId, title, description, priority, targetDate, responsibleId, responsibleName, status, notes, electionPhaseId } = req.body;
      const user = req.user;

      const ownershipIds = await resolveCandidateOwnershipIds(candidateId);

      const curRes = await safeQuery('SELECT status, completion_date FROM strategic_milestones WHERE milestone_id = $1;', [milestoneId]);
      const cur = curRes.rows[0];
      const newStatus = status;
      let completionDate = cur?.completion_date || null;
      let completionActor = cur?.completion_actor || null;

      if (newStatus) {
        const isNowCompleted = String(newStatus).toLowerCase().includes('complet');
        const wasCompleted = String(cur?.status || '').toLowerCase().includes('complet');
        if (isNowCompleted && !wasCompleted) {
          completionDate = new Date().toISOString();
          completionActor = user.name || 'User';
        }
      }

      const updRes = await safeQuery(
        `UPDATE strategic_milestones
         SET objective_id = COALESCE($1, objective_id),
             title = COALESCE($2, title),
             description = COALESCE($3, description),
             priority = COALESCE($4, priority),
             target_date = COALESCE($5, target_date),
             responsible_id = COALESCE($6, responsible_id),
             responsible_name = COALESCE($7, responsible_name),
             status = COALESCE($8, status),
             notes = COALESCE($9, notes),
             completion_date = $10,
             completion_actor = COALESCE($11, completion_actor),
             election_phase_id = COALESCE($12, election_phase_id),
             updated_by = $13,
             updated_at = NOW()
         WHERE milestone_id = $14 AND candidate_id = ANY($15::text[])
         RETURNING *;`,
        [
          objectiveId, title, description, priority, targetDate, responsibleId, responsibleName,
          status, notes, completionDate, completionActor, electionPhaseId,
          user.id || user.userId, milestoneId, ownershipIds
        ]
      );

      if (updRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Milestone not found.' });
      }

      await safeQuery(
        `INSERT INTO strategic_audit_history (entity_type, entity_id, candidate_id, action, actor_id, actor_name, details)
         VALUES ($1, $2, $3, $4, $5, $6, $7);`,
        ['milestone', milestoneId, ownershipIds[0], 'UPDATE', user.id || user.userId, user.name || 'User', JSON.stringify({ title, status, priority })]
      );

      res.json({ success: true, milestone: updRes.rows[0] });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 8. Read Applicable Election Phases (Statutory Phases)
  router.get('/api/strategic-plan/:candidateId/election-phases', requireAuth, async (req, res) => {
    try {
      const phasesRes = await safeQuery('SELECT * FROM polling_phases ORDER BY phase_number ASC;');
      const electionsRes = await safeQuery('SELECT * FROM elections LIMIT 1;');
      res.json({
        success: true,
        election: electionsRes.rows[0] || null,
        phases: phasesRes.rows
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 9. Read Audit History
  router.get('/api/strategic-plan/:candidateId/audit-history', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const ownershipIds = await resolveCandidateOwnershipIds(candidateId);
      const histRes = await safeQuery(
        `SELECT * FROM strategic_audit_history WHERE candidate_id = ANY($1::text[]) ORDER BY created_at DESC LIMIT 50;`,
        [ownershipIds]
      );
      res.json({ success: true, history: histRes.rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.use(router);
  console.log('✅ [ROUTER] Strategic Master Plan (Batch 3) REST APIs successfully mounted.');
}
