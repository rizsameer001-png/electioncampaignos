/**
 * Operational Data & Live REST API Routes
 * Phase 3 Implementation:
 * - Phase 3F: Check-in / Check-out / Attendance REST API
 * - Phase 3G: Live GPS & Field Telemetry Recording
 * - Phase 3H: Dashboard KPIs & Campaign Intelligence SQL Aggregations
 * 
 * Strict Multi-Tenant Isolation Enforced
 */

import { Router } from 'express';
import { requireAuth, isSuperAdmin, isOwnCandidate, isOwnCampaign, isOwnConstituency } from './authMiddleware.js';
import { realtimeHub, EVENT_TYPES } from './realtimeHub.js';
import { getSchemaCapabilities, validateGpsCoordinates, classifyTrackingFreshness } from './schemaCapabilities.js';
import { resolveStrictManagerContext, candidatesEquivalent, operationalScopeCoversTask, classifyAssignmentScope } from './cmScopeAuth.js';
import electoralAnalyticsService from './services/electoralAnalyticsService.js';
import {
  isVolunteerGpsRole,
  resolveVolunteerGpsIdentity,
  verifyVolunteerActiveConsentForWrite,
  fetchConsentedTelemetryMapStrict,
  evaluateConsentAndTrackingState
} from './gpsConsentGuard.js';

export function registerOperationalRoutes(app, pool) {
  const router = Router();

  async function safeQuery(sql, params = []) {
    if (!pool) return { rows: [], rowCount: 0 };
    try {
      return await pool.query(sql, params);
    } catch (err) {
      console.warn(`[Operational SafeQuery Warning] (${err.message.slice(0, 120)})`);
      return { rows: [], rowCount: 0, error: err.message };
    }
  }

  // ==========================================================================
  // PHASE 3F: ATTENDANCE & CHECK-IN / CHECK-OUT REST API
  // ==========================================================================

  // GET /api/attendance
  app.get('/api/attendance', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const { candidateId, campaignId, volunteerId, teamId, status, from, to } = req.query;

      // Multi-tenant authorization
      if (!isSuper && user.role === 'candidate') {
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other candidate attendance records (${candidateId}).`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (campaignId && !isOwnCampaign(user, campaignId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other campaign attendance records (${campaignId}).`,
            code: 'FORBIDDEN_CAMPAIGN_ACCESS'
          });
        }
      } else if (!isSuper && user.role === 'volunteer') {
        const myVolId = user.volunteerId || user.userId || user.id;
        if (volunteerId && volunteerId !== myVolId) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Volunteers can only query their own attendance history.',
            code: 'FORBIDDEN_VOLUNTEER_ACCESS'
          });
        }
      }

      let sql = 'SELECT * FROM attendance WHERE 1=1';
      const params = [];

      if (!isSuper && user.role === 'candidate') {
        const candId = user.candidateId || user.userId;
        params.push(candId);
        sql += ` AND (candidate_id = $${params.length} OR candidate_id IS NULL)`;
      } else if (!isSuper && user.role === 'volunteer') {
        const myVolId = user.volunteerId || user.userId || user.id;
        params.push(myVolId);
        sql += ` AND volunteer_id = $${params.length}`;
      } else {
        if (candidateId) {
          params.push(candidateId);
          sql += ` AND candidate_id = $${params.length}`;
        }
        if (volunteerId) {
          params.push(volunteerId);
          sql += ` AND volunteer_id = $${params.length}`;
        }
      }

      if (campaignId) {
        params.push(campaignId);
        sql += ` AND campaign_id = $${params.length}`;
      }
      if (teamId) {
        params.push(teamId);
        sql += ` AND team_id = $${params.length}`;
      }
      if (status) {
        params.push(status);
        sql += ` AND status = $${params.length}`;
      }
      if (from) {
        params.push(from);
        sql += ` AND check_in_at >= $${params.length}`;
      }
      if (to) {
        params.push(to);
        sql += ` AND check_in_at <= $${params.length}`;
      }

      sql += ' ORDER BY check_in_at DESC LIMIT 200;';
      const result = await safeQuery(sql, params);
      const rows = result.rows || [];

      res.json({
        success: true,
        count: rows.length,
        data: rows
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/attendance/:id
  app.get('/api/attendance/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const q = await safeQuery('SELECT * FROM attendance WHERE id = $1 LIMIT 1;', [id]);
      if (!q.rows || q.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Attendance record not found.' });
      }

      const record = q.rows[0];
      if (!isSuper && user.role === 'candidate') {
        if (record.candidate_id && !isOwnCandidate(user, record.candidate_id)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Access denied to other candidate attendance.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      } else if (!isSuper && user.role === 'volunteer') {
        const myVolId = user.volunteerId || user.userId || user.id;
        if (record.volunteer_id !== myVolId) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Volunteers can only access their own attendance.',
            code: 'FORBIDDEN_VOLUNTEER_ACCESS'
          });
        }
      }

      res.json({ success: true, data: record });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/attendance OR /api/attendance/check-in
  const handleCheckIn = async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const b = req.body || {};

      let candidateId = b.candidateId || b.candidate_id;
      let campaignId = b.campaignId || b.campaign_id;
      let volunteerId = b.volunteerId || b.volunteer_id;

      if (!isSuper && user.role === 'candidate') {
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot create attendance record for another candidate.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        candidateId = user.candidateId || user.userId;
        campaignId = user.campaignId || `camp-${candidateId}`;
      } else if (!isSuper && user.role === 'volunteer') {
        volunteerId = user.volunteerId || user.userId || user.id;
      }

      const id = b.id || `att-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const volunteerName = b.volunteerName || b.volunteer_name || user.name || 'Field Volunteer';
      const teamId = b.teamId || b.team_id || null;
      const boothCode = b.boothCode || b.booth_code || null;
      const boothName = b.boothName || b.booth_name || 'Assigned Polling Booth';
      const latitude = b.latitude || b.lat || null;
      const longitude = b.longitude || b.lng || null;
      const locationName = b.locationName || b.location_name || boothName;
      const deviceInfo = b.deviceInfo ? JSON.stringify(b.deviceInfo) : null;
      const status = b.status || 'present';

      const insertSql = `
        INSERT INTO attendance (
          id, candidate_id, campaign_id, team_id, volunteer_id, volunteer_name,
          booth_code, booth_name, check_in_at, status, latitude, longitude,
          location_name, device_info, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, $9, $10, $11, $12, $13, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status,
          updated_at = CURRENT_TIMESTAMP
        RETURNING *;
      `;

      const result = await safeQuery(insertSql, [
        id, candidateId, campaignId, teamId, volunteerId || 'vol-default', volunteerName,
        boothCode, boothName, status, latitude, longitude, locationName, deviceInfo
      ]);

      const savedRecord = result.rows[0] || { id, volunteerId, status, checkInAt: new Date().toISOString() };
      
      // Phase 4A: Broadcast real-time check-in event to authorized candidate channel
      if (candidateId) {
        realtimeHub.publishToCandidate(candidateId, EVENT_TYPES.CHECK_IN, savedRecord);
      }

      res.status(201).json({
        success: true,
        message: 'Attendance check-in logged successfully',
        data: savedRecord
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  };

  app.post('/api/attendance', requireAuth, handleCheckIn);
  app.post('/api/attendance/check-in', requireAuth, handleCheckIn);

  // POST /api/attendance/check-out
  app.post('/api/attendance/check-out', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const { id, volunteerId, checkOutAt, latitude, longitude } = req.body;

      if (!id && !volunteerId) {
        return res.status(400).json({ success: false, error: 'id or volunteerId required for check-out.' });
      }

      let checkTargetSql = 'SELECT * FROM attendance WHERE ';
      let checkParams = [];
      if (id) {
        checkTargetSql += 'id = $1';
        checkParams.push(id);
      } else {
        checkTargetSql += 'volunteer_id = $1 AND check_out_at IS NULL ORDER BY check_in_at DESC LIMIT 1';
        checkParams.push(volunteerId);
      }

      const existing = await safeQuery(checkTargetSql, checkParams);
      if (!existing.rows || existing.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Active check-in session not found.' });
      }

      const record = existing.rows[0];
      if (!isSuper && user.role === 'volunteer') {
        const myVolId = user.volunteerId || user.userId || user.id;
        if (record.volunteer_id !== myVolId) {
          return res.status(403).json({ success: false, error: 'Forbidden: Cannot check out another volunteer.' });
        }
      }

      const updateSql = `
        UPDATE attendance SET
          check_out_at = COALESCE($1, CURRENT_TIMESTAMP),
          duration_minutes = GREATEST(1, ROUND(EXTRACT(EPOCH FROM (COALESCE($1, CURRENT_TIMESTAMP) - check_in_at)) / 60)),
          status = 'completed',
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING *;
      `;

      const result = await safeQuery(updateSql, [checkOutAt ? new Date(checkOutAt) : null, record.id]);
      const savedCheckout = result.rows[0] || { id: record.id, volunteer_id: record.volunteer_id, status: 'completed' };

      // Phase 4A: Broadcast real-time check-out event to authorized candidate channel
      if (record.candidate_id) {
        realtimeHub.publishToCandidate(record.candidate_id, EVENT_TYPES.CHECK_OUT, savedCheckout);
      }

      res.json({
        success: true,
        message: 'Checked out successfully. Duration calculated.',
        data: savedCheckout
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // PHASE 3G: LIVE GPS & FIELD TELEMETRY REST API
  // ==========================================================================

  // POST /api/telemetry/record & /api/gps/ping
  const handleRecordTelemetry = async (req, res) => {
    try {
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const user = req.user || {};
      const isSuper = isSuperAdmin(user);
      const roleLower = String(user.role || '').toLowerCase();
      const b = req.body || {};

      let volunteerId = b.volunteerId || b.volunteer_id || null;
      let candidateId = b.candidateId || b.candidate_id || null;
      let campaignId = b.campaignId || b.campaign_id || null;

      let callerVolIds = [];
      if (!isSuper && isVolunteerGpsRole(roleLower)) {
        callerVolIds = [user.volunteerId, user.userId, user.dbId, user.id]
          .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
          .map((v) => String(v).trim());
        const callerIdentity = await resolveVolunteerGpsIdentity(pool, callerVolIds[0] || null, callerVolIds);
        const allowedSelfKeys = new Set([...callerVolIds, ...callerIdentity.allKeys]);
        if (volunteerId && !allowedSelfKeys.has(String(volunteerId).trim())) {
          return res.status(403).json({
            success: false,
            code: 'FORBIDDEN_VOLUNTEER_TELEMETRY',
            error: 'Forbidden: Volunteers can only submit telemetry for their own account.'
          });
        }
        volunteerId = callerIdentity.primaryId || callerVolIds[0] || null;
        candidateId = user.candidateId || user.assignedCandidateId || callerIdentity.candidateId || candidateId || null;
      } else if (!isSuper && roleLower === 'candidate') {
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({ success: false, error: 'Forbidden: Cross-candidate telemetry blocked.' });
        }
        candidateId = user.candidateId || user.userId;
      } else if (!isSuper && roleLower === 'campaign_manager') {
        const mgrCtx = await resolveStrictManagerContext(pool, user);
        if (mgrCtx.managerAccountDisabled || mgrCtx.ownedCandidateIds.length === 0) {
          return res.status(403).json({ success: false, error: 'Forbidden: No active Campaign Manager assignment.' });
        }
        if (candidateId) {
          const matchesOwn = await Promise.all(
            mgrCtx.ownedCandidateIds.map((cId) => candidatesEquivalent(pool, cId, candidateId))
          );
          if (!matchesOwn.some(Boolean)) {
            return res.status(403).json({ success: false, error: 'Forbidden: Cross-candidate telemetry blocked.' });
          }
        } else {
          candidateId = mgrCtx.ownedCandidateIds[0];
        }
      } else if (!isSuper) {
        return res.status(403).json({ success: false, error: 'Forbidden: Role cannot submit GPS telemetry.' });
      }

      if (!volunteerId) {
        return res.status(400).json({ success: false, error: 'volunteerId is required.' });
      }

      // Enforce target volunteer tenant ownership for Candidate / Campaign Manager writes
      if (!isSuper && (roleLower === 'candidate' || roleLower === 'campaign_manager')) {
        const targetIdentity = await resolveVolunteerGpsIdentity(pool, volunteerId);
        if (targetIdentity.candidateId) {
          if (roleLower === 'candidate' && !isOwnCandidate(user, targetIdentity.candidateId)) {
            return res.status(403).json({ success: false, error: 'Forbidden: Cross-candidate volunteer telemetry blocked.' });
          }
          if (roleLower === 'campaign_manager') {
            const mgrCtx = await resolveStrictManagerContext(pool, user);
            const allowed = await Promise.all(
              mgrCtx.ownedCandidateIds.map((cId) => candidatesEquivalent(pool, cId, targetIdentity.candidateId))
            );
            if (!allowed.some(Boolean)) {
              return res.status(403).json({ success: false, error: 'Forbidden: Cross-candidate volunteer telemetry blocked.' });
            }
          }
        }
      }

      const gpsCheck = validateGpsCoordinates(
        b.latitude !== undefined ? b.latitude : b.lat,
        b.longitude !== undefined ? b.longitude : b.lng,
        b.accuracy !== undefined ? b.accuracy : b.gps_accuracy
      );
      if (!gpsCheck.provided || !gpsCheck.valid) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_GPS_COORDINATES',
          error: gpsCheck.error || 'Valid latitude and longitude numbers are required.'
        });
      }

      // Fail-closed consent verification BEFORE writing to telemetry or volunteer_telemetries
      const caps = await getSchemaCapabilities(pool);
      const guard = await verifyVolunteerActiveConsentForWrite(pool, volunteerId, caps, callerVolIds);
      if (!guard.allowed) {
        return res.status(guard.httpStatus).json({
          success: false,
          code: guard.code,
          error: guard.error,
          schemaMigrationRequired: Boolean(guard.schemaMigrationRequired)
        });
      }

      const canonicalVolId = guard.identity.primaryId || String(volunteerId);
      candidateId = candidateId || guard.identity.candidateId || null;

      const id = b.id || `tel-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const latitude = gpsCheck.lat;
      const longitude = gpsCheck.lng;
      const accuracy = gpsCheck.accuracy;
      const speed = b.speed !== undefined && b.speed !== null && !Number.isNaN(Number(b.speed)) ? Number(b.speed) : null;
      const heading = b.heading !== undefined && b.heading !== null && !Number.isNaN(Number(b.heading)) ? Number(b.heading) : null;
      const rawBattery = b.batteryLevel !== undefined ? b.batteryLevel : b.battery_level;
      const batteryLevel = rawBattery !== undefined && rawBattery !== null && !Number.isNaN(Number(rawBattery))
        ? Math.max(0, Math.min(100, Math.round(Number(rawBattery))))
        : null;
      const boothId = b.boothId || b.booth_id || null;
      const wardId = b.wardId || b.ward_id || null;
      const activityType = b.activityType || b.activity_type || 'field_activity';
      const deviceId = b.deviceId || b.device_id || 'mobile-gps';

      const insertSql = `
        INSERT INTO telemetry (
          id, candidate_id, campaign_id, volunteer_id, latitude, longitude,
          accuracy, speed, heading, battery_level, booth_id, ward_id, activity_type,
          device_id, recorded_at, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING *;
      `;

      const result = await pool.query(insertSql, [
        id, candidateId, campaignId, canonicalVolId, latitude, longitude,
        accuracy, speed, heading, batteryLevel, boothId, wardId, activityType, deviceId
      ]);

      // Update authoritative volunteer_telemetries row directly (no swallowed error)
      await pool.query(`
        UPDATE volunteer_telemetries SET
          latitude = $1,
          longitude = $2,
          gps_accuracy = COALESCE($3, gps_accuracy),
          battery_level = COALESCE($4, battery_level),
          is_online = true,
          last_ping_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $5;
      `, [latitude, longitude, accuracy, batteryLevel, guard.row.id]);

      const telemetryRow = result.rows[0] || { id, volunteer_id: canonicalVolId, latitude, longitude, battery_level: batteryLevel, accuracy };

      if (candidateId || campaignId) {
        realtimeHub.publishTelemetry(candidateId, {
          ...telemetryRow,
          tracking_state: 'active',
          consent_granted: true
        }, campaignId);
      }

      res.status(201).json({
        success: true,
        message: 'Telemetry coordinate recorded successfully',
        id,
        data: telemetryRow
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  };

  app.post('/api/telemetry/record', requireAuth, handleRecordTelemetry);
  app.post('/api/gps/ping', requireAuth, handleRecordTelemetry);

  // GET /api/telemetry/live
  app.get('/api/telemetry/live', requireAuth, async (req, res) => {
    try {
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const user = req.user || {};
      const isSuper = isSuperAdmin(user);
      const roleLower = String(user.role || '').toLowerCase();
      const { candidateId, volunteerId, limit = 50 } = req.query;

      const caps = await getSchemaCapabilities(pool);
      const consentMap = await fetchConsentedTelemetryMapStrict(pool, caps);
      if (consentMap.schemaCheckFailed) {
        return res.status(500).json({ success: false, code: 'SCHEMA_CHECK_FAILED', error: 'Unable to verify telemetry consent state.' });
      }
      if (!consentMap.schemaReady) {
        return res.json({ success: true, schemaMigrationRequired: true, count: 0, data: [] });
      }

      let sql = 'SELECT * FROM telemetry WHERE 1=1';
      const params = [];

      if (!isSuper && isVolunteerGpsRole(roleLower)) {
        const callerVolIds = [user.volunteerId, user.userId, user.dbId, user.id]
          .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
          .map((v) => String(v).trim());
        const callerIdentity = await resolveVolunteerGpsIdentity(pool, callerVolIds[0] || null, callerVolIds);
        const allowedKeys = Array.from(new Set([...callerVolIds, ...callerIdentity.allKeys]));
        if (volunteerId && !allowedKeys.includes(String(volunteerId).trim())) {
          return res.status(403).json({ success: false, error: 'Forbidden: Volunteers can only read their own telemetry.' });
        }
        params.push(allowedKeys);
        sql += ` AND volunteer_id = ANY($${params.length}::text[])`;
      } else if (!isSuper && roleLower === 'candidate') {
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({ success: false, error: 'Forbidden: Access denied to other candidate telemetry.' });
        }
        params.push(String(user.candidateId || user.userId));
        sql += ` AND candidate_id = $${params.length}`;
      } else if (!isSuper && roleLower === 'campaign_manager') {
        const mgrCtx = await resolveStrictManagerContext(pool, user);
        if (mgrCtx.managerAccountDisabled || mgrCtx.ownedCandidateIds.length === 0) {
          return res.status(403).json({ success: false, error: 'Forbidden: No active Campaign Manager assignment.' });
        }
        if (candidateId) {
          const matchesOwn = await Promise.all(
            mgrCtx.ownedCandidateIds.map((cId) => candidatesEquivalent(pool, cId, candidateId))
          );
          if (!matchesOwn.some(Boolean)) {
            return res.status(403).json({ success: false, error: 'Forbidden: Access denied to other candidate telemetry.' });
          }
          params.push(String(candidateId));
          sql += ` AND candidate_id = $${params.length}`;
        } else {
          params.push(mgrCtx.ownedCandidateIds);
          sql += ` AND candidate_id = ANY($${params.length}::text[])`;
        }
      } else if (!isSuper) {
        return res.status(403).json({ success: false, error: 'Forbidden: Role cannot access telemetry.' });
      } else if (candidateId) {
        params.push(String(candidateId));
        sql += ` AND candidate_id = $${params.length}`;
      }

      if (volunteerId) {
        params.push(String(volunteerId));
        sql += ` AND volunteer_id = $${params.length}`;
      }

      const safeLimit = Math.max(1, Math.min(200, parseInt(limit, 10) || 50));
      params.push(safeLimit);
      sql += ` ORDER BY recorded_at DESC LIMIT $${params.length};`;

      const result = await pool.query(sql, params);
      const rows = [];
      for (const row of result.rows || []) {
        const vtRow = consentMap.rowsByVolunteer.get(String(row.volunteer_id || ''));
        if (!vtRow) continue;
        const evalState = evaluateConsentAndTrackingState(vtRow, caps);
        if (!evalState.consentGranted) continue;
        rows.push({
          ...row,
          consentGranted: true,
          trackingState: evalState.trackingState,
          freshness: classifyTrackingFreshness({
            lastPingAt: row.recorded_at || row.created_at,
            trackingState: evalState.trackingState,
            isOnline: evalState.trackingState === 'active'
          })
        });
      }

      res.json({ success: true, count: rows.length, data: rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // PHASE 3H: DASHBOARD KPIS & CAMPAIGN INTELLIGENCE SQL AGGREGATION
  // ==========================================================================

  async function resolveDashboardScope(req, res) {
    const user = req.user;
    const isSuper = isSuperAdmin(user);
    const roleLower = String(user?.role || '').toLowerCase().replace(/[\s-]+/g, '_');
    const { candidateId, campaignId } = req.query;

    if (!isSuper && !['admin', 'candidate', 'campaign_manager'].includes(roleLower)) {
      res.status(403).json({
        success: false,
        error: 'Forbidden: Role not authorized for campaign operational dashboard.',
        code: 'FORBIDDEN_DASHBOARD_ROLE'
      });
      return null;
    }

    let mgrCtx = null;
    let scopedIds = [];

    if (!isSuper && roleLower === 'candidate') {
      if (candidateId && !isOwnCandidate(user, candidateId)) {
        res.status(403).json({ success: false, error: `Forbidden: Access denied to other candidate dashboard (${candidateId}).`, code: 'FORBIDDEN_CANDIDATE_ACCESS' });
        return null;
      }
      if (campaignId && !isOwnCampaign(user, campaignId)) {
        res.status(403).json({ success: false, error: `Forbidden: Access denied to other campaign dashboard (${campaignId}).`, code: 'FORBIDDEN_CAMPAIGN_ACCESS' });
        return null;
      }
      scopedIds = [String(user.candidateId || user.userCode || user.userId || user.id)];
    } else if (!isSuper && roleLower === 'admin') {
      const adminCand = user.assignedCandidateId || user.candidateId;
      if (!adminCand) {
        res.status(403).json({ success: false, error: 'Forbidden: Admin lacks an assigned candidate scope.', code: 'FORBIDDEN_CANDIDATE_CONTEXT' });
        return null;
      }
      if (candidateId && !isOwnCandidate(user, candidateId)) {
        res.status(403).json({ success: false, error: 'Forbidden: Cross-candidate access denied.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
        return null;
      }
      scopedIds = [String(adminCand)];
    } else if (!isSuper && roleLower === 'campaign_manager') {
      mgrCtx = await resolveStrictManagerContext(pool, user);
      if (mgrCtx.managerAccountDisabled || mgrCtx.ownedCandidateIds.length === 0) {
        res.status(403).json({ success: false, error: 'Forbidden: Active campaign manager assignment required.', code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT' });
        return null;
      }
      if (candidateId) {
        const ok = await Promise.all(mgrCtx.ownedCandidateIds.map(c => candidatesEquivalent(pool, c, candidateId)));
        if (!ok.some(Boolean)) {
          res.status(403).json({ success: false, error: 'Forbidden: Cross-candidate access denied.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
          return null;
        }
      }
      scopedIds = mgrCtx.ownedCandidateIds.map(String);
    } else if (candidateId) {
      scopedIds = [String(candidateId)];
    }

    const targetCandidateId = scopedIds[0] || null;
    const isSubAcCm = Boolean(mgrCtx && !(mgrCtx.activeAssignments || []).some(a => ['PC', 'AC'].includes(classifyAssignmentScope(a))));
    return { isSuper, mgrCtx, isSubAcCm, scopedIds, targetCandidateId };
  }

  // GET /api/dashboard/summary
  app.get('/api/dashboard/summary', requireAuth, async (req, res) => {
    try {
      const scope = await resolveDashboardScope(req, res);
      if (!scope) return;
      const { isSuper, mgrCtx, isSubAcCm, scopedIds, targetCandidateId } = scope;
      const { period = 'today' } = req.query;
      const usePlatformWide = isSuper && scopedIds.length === 0;

      // 1. Volunteer & Attendance Counts (with Sub-AC CM filtering when applicable)
      let totalVolunteers = 0, activeVolunteers = 0, onlineVolunteers = 0;
      let totalTasks = 0, completedTasks = 0, pendingTasks = 0, overdueTasks = 0;
      let totalCheckins = 0, todayCheckins = 0;

      if (isSubAcCm) {
        const [vRows, tRows, attRows, teleRows] = await Promise.all([
          safeQuery(`SELECT id, status, is_active, manager_id, reporting_manager_id, ward, assigned_booth, region, constituency_name FROM volunteers WHERE candidate_id = ANY($1::text[]) AND (is_deleted IS NULL OR is_deleted = false);`, [scopedIds]),
          safeQuery(`SELECT id, status, is_overdue, manager_id, ward, zone, assigned_booth, booth_code, ac_name FROM tasks WHERE candidate_id = ANY($1::text[]) AND COALESCE(task_route, 'direct_volunteer') != 'scoped_mirror';`, [scopedIds]),
          safeQuery(`SELECT a.id, a.check_in_at, v.manager_id, v.reporting_manager_id, v.ward, v.assigned_booth, v.region, v.constituency_name FROM attendance a LEFT JOIN volunteers v ON CAST(v.id AS TEXT) = CAST(a.volunteer_id AS TEXT) WHERE a.candidate_id = ANY($1::text[]);`, [scopedIds]),
          safeQuery(`SELECT vt.id, vt.is_online, v.manager_id, v.reporting_manager_id, v.ward, v.assigned_booth, v.region, v.constituency_name FROM volunteer_telemetries vt LEFT JOIN volunteers v ON CAST(v.id AS TEXT) = CAST(vt.volunteer_id AS TEXT) WHERE vt.candidate_id = ANY($1::text[]) OR v.candidate_id = ANY($1::text[]);`, [scopedIds])
        ]);

        const matchCm = (r, scopeObj) => {
          const m = r.manager_id || r.reporting_manager_id;
          if (m && !mgrCtx.possibleManagerIds.includes(String(m))) return false;
          return mgrCtx.activeAssignments.some(asg => operationalScopeCoversTask(asg, scopeObj));
        };

        const scopedVols = (vRows.rows || []).filter(v => matchCm(v, { ward: v.ward || '', assigned_booth: v.assigned_booth || '', zone: v.region || '', ac_name: v.constituency_name || '' }));
        const scopedTasks = (tRows.rows || []).filter(t => matchCm(t, { ward: t.ward || '', zone: t.zone || '', assigned_booth: t.assigned_booth || '', booth_code: t.booth_code || '', ac_name: t.ac_name || '' }));
        const scopedAtt = (attRows.rows || []).filter(a => matchCm(a, { ward: a.ward || '', assigned_booth: a.assigned_booth || '', zone: a.region || '', ac_name: a.constituency_name || '' }));
        const scopedTele = (teleRows.rows || []).filter(vt => matchCm(vt, { ward: vt.ward || '', assigned_booth: vt.assigned_booth || '', zone: vt.region || '', ac_name: vt.constituency_name || '' }));

        totalVolunteers = scopedVols.length;
        activeVolunteers = scopedVols.filter(v => v.is_active === true || v.status === null || /active/i.test(String(v.status || ''))).length;
        onlineVolunteers = scopedTele.filter(vt => vt.is_online === true).length;
        totalTasks = scopedTasks.length;
        completedTasks = scopedTasks.filter(t => /(complete|approved)/i.test(String(t.status || ''))).length;
        pendingTasks = scopedTasks.filter(t => /(in progress|pending|accepted)/i.test(String(t.status || ''))).length;
        overdueTasks = scopedTasks.filter(t => t.is_overdue === true).length;
        totalCheckins = scopedAtt.length;
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        todayCheckins = scopedAtt.filter(a => a.check_in_at && new Date(a.check_in_at) >= todayStart).length;
      } else {
        const volSql = usePlatformWide
          ? `SELECT COUNT(*) AS total_volunteers, COUNT(CASE WHEN status ILIKE '%active%' OR is_active = true OR status IS NULL THEN 1 END) AS active_volunteers, (SELECT COUNT(*) FROM volunteer_telemetries WHERE is_online = true) AS online_volunteers FROM volunteers WHERE (is_deleted IS NULL OR is_deleted = false);`
          : `SELECT COUNT(*) AS total_volunteers, COUNT(CASE WHEN status ILIKE '%active%' OR is_active = true OR status IS NULL THEN 1 END) AS active_volunteers, (SELECT COUNT(*) FROM volunteer_telemetries WHERE is_online = true AND (candidate_id = ANY($1::text[]) OR user_id = ANY($1::text[]))) AS online_volunteers FROM volunteers WHERE (is_deleted IS NULL OR is_deleted = false) AND (candidate_id = ANY($1::text[]) OR user_id = ANY($1::text[]));`;
        const volRes = await safeQuery(volSql, usePlatformWide ? [] : [scopedIds]);
        totalVolunteers = parseInt(volRes.rows[0]?.total_volunteers || '0', 10);
        activeVolunteers = parseInt(volRes.rows[0]?.active_volunteers || '0', 10);
        onlineVolunteers = parseInt(volRes.rows[0]?.online_volunteers || '0', 10);

        const taskSql = usePlatformWide
          ? `SELECT COUNT(*) AS total_tasks, COUNT(CASE WHEN status ILIKE '%complete%' OR status ILIKE '%approved%' THEN 1 END) AS completed_tasks, COUNT(CASE WHEN status ILIKE '%in progress%' OR status ILIKE '%pending%' OR status ILIKE '%accepted%' THEN 1 END) AS pending_tasks, COUNT(CASE WHEN is_overdue = true THEN 1 END) AS overdue_tasks FROM tasks WHERE COALESCE(task_route, 'direct_volunteer') != 'scoped_mirror';`
          : `SELECT COUNT(*) AS total_tasks, COUNT(CASE WHEN status ILIKE '%complete%' OR status ILIKE '%approved%' THEN 1 END) AS completed_tasks, COUNT(CASE WHEN status ILIKE '%in progress%' OR status ILIKE '%pending%' OR status ILIKE '%accepted%' THEN 1 END) AS pending_tasks, COUNT(CASE WHEN is_overdue = true THEN 1 END) AS overdue_tasks FROM tasks WHERE COALESCE(task_route, 'direct_volunteer') != 'scoped_mirror' AND candidate_id = ANY($1::text[]);`;
        const taskRes = await safeQuery(taskSql, usePlatformWide ? [] : [scopedIds]);
        totalTasks = parseInt(taskRes.rows[0]?.total_tasks || '0', 10);
        completedTasks = parseInt(taskRes.rows[0]?.completed_tasks || '0', 10);
        pendingTasks = parseInt(taskRes.rows[0]?.pending_tasks || '0', 10);
        overdueTasks = parseInt(taskRes.rows[0]?.overdue_tasks || '0', 10);

        const attSql = usePlatformWide
          ? `SELECT COUNT(*) AS total_checkins, COUNT(CASE WHEN check_in_at >= CURRENT_DATE THEN 1 END) AS today_checkins FROM attendance;`
          : `SELECT COUNT(*) AS total_checkins, COUNT(CASE WHEN check_in_at >= CURRENT_DATE THEN 1 END) AS today_checkins FROM attendance WHERE candidate_id = ANY($1::text[]);`;
        const attRes = await safeQuery(attSql, usePlatformWide ? [] : [scopedIds]);
        totalCheckins = parseInt(attRes.rows[0]?.total_checkins || '0', 10);
        todayCheckins = parseInt(attRes.rows[0]?.today_checkins || '0', 10);
      }
      const taskCompletionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      // 2. Team & Campaign Managers Counts
      const teamSql = usePlatformWide
        ? `SELECT COUNT(*) AS total_teams FROM teams WHERE status IS NULL OR status != 'deleted';`
        : `SELECT COUNT(*) AS total_teams FROM teams WHERE (status IS NULL OR status != 'deleted') AND candidate_id = ANY($1::text[]);`;
      const teamRes = await safeQuery(teamSql, usePlatformWide ? [] : [scopedIds]);
      const totalTeams = parseInt(teamRes.rows[0]?.total_teams || '0', 10);

      const cmSql = usePlatformWide
        ? `SELECT COUNT(*) AS total_managers FROM campaign_managers WHERE is_active IS NULL OR is_active = true;`
        : `SELECT COUNT(DISTINCT manager_id) AS total_managers FROM campaign_manager_assignments WHERE (is_active = true OR status = 'active') AND candidate_id = ANY($1::text[]);`;
      const cmRes = await safeQuery(cmSql, usePlatformWide ? [] : [scopedIds]);
      const totalManagers = isSubAcCm ? 1 : parseInt(cmRes.rows[0]?.total_managers || '0', 10);

      // 3. Booth Coverage strictly from Universal Electoral Data Hub (null if unmapped or sub-AC)
      let totalBooths = null;
      let coveredBooths = 0;
      if (usePlatformWide) {
        const bRes = await safeQuery(`SELECT (SELECT SUM(total_booths) FROM electoral_acs) AS total_booths, (SELECT COUNT(DISTINCT assigned_booth_id) FROM volunteers WHERE assigned_booth_id IS NOT NULL AND (is_deleted IS NULL OR is_deleted = false)) AS covered_booths;`);
        totalBooths = bRes.rows[0]?.total_booths != null ? parseInt(bRes.rows[0].total_booths, 10) : null;
        coveredBooths = parseInt(bRes.rows[0]?.covered_booths || '0', 10);
      } else {
        const authScope = await electoralAnalyticsService.resolveAuthorizedDistrictsForUser(pool, req.user);
        if (!authScope.requiresVerification && !authScope.hasScopeConflict && ['PC', 'AC'].includes(authScope.scopeLevel) && authScope.acIds?.length > 0) {
          const bRes = await safeQuery(
            `SELECT (SELECT SUM(total_booths) FROM electoral_acs WHERE id = ANY($1::int[])) AS total_booths,
                    (SELECT COUNT(DISTINCT assigned_booth_id) FROM volunteers WHERE (candidate_id = ANY($2::text[]) OR user_id = ANY($2::text[])) AND assigned_booth_id IS NOT NULL AND (is_deleted IS NULL OR is_deleted = false)) AS covered_booths;`,
            [authScope.acIds, scopedIds]
          );
          totalBooths = bRes.rows[0]?.total_booths != null ? parseInt(bRes.rows[0].total_booths, 10) : null;
          coveredBooths = parseInt(bRes.rows[0]?.covered_booths || '0', 10);
        }
      }
      const boothCoveragePct = totalBooths && totalBooths > 0 ? Math.round((coveredBooths / totalBooths) * 1000) / 10 : null;

      // 4. Financial budget & expenses
      const campBudgetSql = usePlatformWide
        ? `SELECT COALESCE(SUM(CAST(budget_allocated AS NUMERIC)), 0) as total_budget, COALESCE(SUM(CAST(budget AS NUMERIC)), 0) as budget FROM campaigns WHERE (campaign_status IS NULL OR campaign_status != 'deleted');`
        : `SELECT COALESCE(SUM(CAST(budget_allocated AS NUMERIC)), 0) as total_budget, COALESCE(SUM(CAST(budget AS NUMERIC)), 0) as budget FROM campaigns WHERE (campaign_status IS NULL OR campaign_status != 'deleted') AND candidate_id = ANY($1::text[]);`;
      const campBudgetRes = await safeQuery(campBudgetSql, usePlatformWide ? [] : [scopedIds]);
      const totalBudget = Number(campBudgetRes.rows[0]?.total_budget || campBudgetRes.rows[0]?.budget || 0);
      const expSql = usePlatformWide
        ? `SELECT COALESCE(SUM(amount), 0) AS spent FROM expenses;`
        : `SELECT COALESCE(SUM(amount), 0) AS spent FROM expenses WHERE candidate_id = ANY($1::text[]);`;
      const expRes = await safeQuery(expSql, usePlatformWide ? [] : [scopedIds]).catch(() => ({ rows: [{ spent: 0 }] }));
      const spentBudget = Number(expRes.rows[0]?.spent || 0);

      // 5. Recent Activity Trail
      const auditSql = usePlatformWide
        ? `SELECT * FROM permissions_audit_logs ORDER BY id DESC LIMIT 5;`
        : `SELECT * FROM permissions_audit_logs WHERE target_user = $1 OR details::text ILIKE '%' || $1 || '%' ORDER BY id DESC LIMIT 5;`;
      const auditRes = await safeQuery(auditSql, usePlatformWide ? [] : [String(targetCandidateId || '')]);

      res.json({
        success: true,
        candidateId: targetCandidateId || (usePlatformWide ? 'SUPER_ADMIN_PLATFORM' : null),
        period,
        data: {
          volunteers: { total: totalVolunteers, active: activeVolunteers, online: onlineVolunteers },
          teams: { total: totalTeams },
          campaignManagers: { total: totalManagers },
          tasks: { total: totalTasks, completed: completedTasks, pending: pendingTasks, overdue: overdueTasks, completionPercentage: taskCompletionPct },
          booths: { coveragePercentage: boothCoveragePct, totalBooths, coveredBooths },
          financial: { totalBudget, spentBudget },
          attendance: { todayCheckins, totalCheckins },
          recentActivity: auditRes.rows || []
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/dashboard/kpis
  app.get('/api/dashboard/kpis', requireAuth, async (req, res) => {
    try {
      const scope = await resolveDashboardScope(req, res);
      if (!scope) return;
      const { isSuper, mgrCtx, isSubAcCm, scopedIds, targetCandidateId } = scope;
      const usePlatformWide = isSuper && scopedIds.length === 0;

      let totalVol = 0, totalTasks = 0, compTasks = 0;
      if (isSubAcCm) {
        const [vRows, tRows] = await Promise.all([
          safeQuery(`SELECT id, manager_id, reporting_manager_id, ward, assigned_booth, region, constituency_name FROM volunteers WHERE (is_deleted = false OR is_deleted IS NULL) AND candidate_id = ANY($1::text[]);`, [scopedIds]),
          safeQuery(`SELECT id, status, manager_id, ward, zone, assigned_booth, booth_code, ac_name FROM tasks WHERE COALESCE(task_route, 'direct_volunteer') != 'scoped_mirror' AND candidate_id = ANY($1::text[]);`, [scopedIds])
        ]);
        totalVol = (vRows.rows || []).filter(v => (!v.manager_id || mgrCtx.possibleManagerIds.includes(String(v.manager_id))) && mgrCtx.activeAssignments.some(asg => operationalScopeCoversTask(asg, { ward: v.ward || '', assigned_booth: v.assigned_booth || '', zone: v.region || '', ac_name: v.constituency_name || '' }))).length;
        const scopedTasks = (tRows.rows || []).filter(t => (!t.manager_id || mgrCtx.possibleManagerIds.includes(String(t.manager_id))) && mgrCtx.activeAssignments.some(asg => operationalScopeCoversTask(asg, { ward: t.ward || '', zone: t.zone || '', assigned_booth: t.assigned_booth || '', booth_code: t.booth_code || '', ac_name: t.ac_name || '' })));
        totalTasks = scopedTasks.length;
        compTasks = scopedTasks.filter(t => /(complete|approved)/i.test(String(t.status || ''))).length;
      } else {
        const volSql = usePlatformWide
          ? `SELECT COUNT(*) AS count FROM volunteers WHERE is_deleted = false OR is_deleted IS NULL;`
          : `SELECT COUNT(*) AS count FROM volunteers WHERE (is_deleted = false OR is_deleted IS NULL) AND candidate_id = ANY($1::text[]);`;
        const volRes = await safeQuery(volSql, usePlatformWide ? [] : [scopedIds]);
        totalVol = parseInt(volRes.rows[0]?.count || '0', 10);

        const taskSql = usePlatformWide
          ? `SELECT COUNT(*) AS total, COUNT(CASE WHEN status ILIKE '%complete%' OR status ILIKE '%approved%' THEN 1 END) AS comp FROM tasks WHERE COALESCE(task_route, 'direct_volunteer') != 'scoped_mirror';`
          : `SELECT COUNT(*) AS total, COUNT(CASE WHEN status ILIKE '%complete%' OR status ILIKE '%approved%' THEN 1 END) AS comp FROM tasks WHERE COALESCE(task_route, 'direct_volunteer') != 'scoped_mirror' AND candidate_id = ANY($1::text[]);`;
        const taskRes = await safeQuery(taskSql, usePlatformWide ? [] : [scopedIds]);
        totalTasks = parseInt(taskRes.rows[0]?.total || '0', 10);
        compTasks = parseInt(taskRes.rows[0]?.comp || '0', 10);
      }

      const taskPct = totalTasks > 0 ? Math.round((compTasks / totalTasks) * 100) : 0;

      let bTotal = null;
      let bCovered = 0;
      if (usePlatformWide) {
        const bRes = await safeQuery(`SELECT (SELECT SUM(total_booths) FROM electoral_acs) AS total, (SELECT COUNT(DISTINCT assigned_booth_id) FROM volunteers WHERE assigned_booth_id IS NOT NULL AND (is_deleted IS NULL OR is_deleted = false)) AS covered;`);
        bTotal = bRes.rows[0]?.total != null ? parseInt(bRes.rows[0].total, 10) : null;
        bCovered = parseInt(bRes.rows[0]?.covered || '0', 10);
      } else {
        const authScope = await electoralAnalyticsService.resolveAuthorizedDistrictsForUser(pool, req.user);
        if (!authScope.requiresVerification && !authScope.hasScopeConflict && ['PC', 'AC'].includes(authScope.scopeLevel) && authScope.acIds?.length > 0) {
          const bRes = await safeQuery(
            `SELECT (SELECT SUM(total_booths) FROM electoral_acs WHERE id = ANY($1::int[])) AS total, (SELECT COUNT(DISTINCT assigned_booth_id) FROM volunteers WHERE candidate_id = ANY($2::text[]) AND assigned_booth_id IS NOT NULL) AS covered;`,
            [authScope.acIds, scopedIds]
          );
          bTotal = bRes.rows[0]?.total != null ? parseInt(bRes.rows[0].total, 10) : null;
          bCovered = parseInt(bRes.rows[0]?.covered || '0', 10);
        }
      }
      const bPct = bTotal && bTotal > 0 ? Math.round((bCovered / bTotal) * 1000) / 10 : null;

      const kpis = [
        {
          id: 'kpi-volunteers',
          title: 'Active Volunteer Cadre',
          value: totalVol,
          change: totalVol > 0 ? '+100%' : '0%',
          trend: 'up',
          subtext: usePlatformWide ? 'Total platform registered volunteers' : 'Across authorized campaign scope'
        },
        {
          id: 'kpi-booths',
          title: 'Booth Coverage Ratio',
          value: bPct !== null ? `${bPct}%` : 'Unavailable',
          change: bTotal !== null ? `${bCovered}/${bTotal}` : 'Unavailable',
          trend: bPct !== null && bPct >= 50 ? 'up' : 'down',
          subtext: bTotal !== null ? `${bCovered} of ${bTotal} Polling Stations Assigned` : 'Constituency booth quota unavailable for current scope'
        },
        {
          id: 'kpi-tasks',
          title: 'Task Completion Rate',
          value: `${taskPct}%`,
          change: `${compTasks}/${totalTasks}`,
          trend: taskPct >= 50 ? 'up' : 'down',
          subtext: `${compTasks} of ${totalTasks} Field Tasks Completed`
        }
      ];

      res.json({
        success: true,
        candidateId: targetCandidateId || (usePlatformWide ? 'SUPER_ADMIN_PLATFORM' : null),
        data: kpis
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/dashboard/activity
  app.get('/api/dashboard/activity', requireAuth, async (req, res) => {
    try {
      const scope = await resolveDashboardScope(req, res);
      if (!scope) return;
      const { isSuper, scopedIds, targetCandidateId } = scope;
      const { limit = 20 } = req.query;

      const logsSql = isSuper && scopedIds.length === 0
        ? `SELECT * FROM permissions_audit_logs ORDER BY id DESC LIMIT $1;`
        : `SELECT * FROM permissions_audit_logs WHERE target_user = $1 OR details::text ILIKE '%' || $1 || '%' ORDER BY id DESC LIMIT $2;`;
      const logsRes = await safeQuery(
        logsSql,
        isSuper && scopedIds.length === 0 ? [parseInt(limit, 10) || 20] : [String(targetCandidateId || ''), parseInt(limit, 10) || 20]
      );

      res.json({
        success: true,
        count: logsRes.rows.length,
        data: logsRes.rows
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/dashboard/field-telemetry
  app.get('/api/dashboard/field-telemetry', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const roleLower = String(user.role || '').toLowerCase().replace(/[\s-]+/g, '_');
      const { candidateId } = req.query;

      if (!isSuper && !['admin', 'candidate', 'campaign_manager'].includes(roleLower)) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Role not authorized for campaign field telemetry summary.',
          code: 'FORBIDDEN_TELEMETRY_ROLE'
        });
      }

      let scopedIds = [];

      if (!isSuper && roleLower === 'candidate') {
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Access denied to other candidate telemetry.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        scopedIds = [String(user.candidateId || user.userCode || user.userId || user.id)];
      } else if (!isSuper && roleLower === 'admin') {
        const adminCand = user.assignedCandidateId || user.candidateId;
        if (!adminCand) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Admin lacks an assigned candidate scope.',
            code: 'FORBIDDEN_CANDIDATE_CONTEXT'
          });
        }
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cross-candidate telemetry access denied.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        scopedIds = [String(adminCand)];
      } else if (!isSuper && roleLower === 'campaign_manager') {
        const mgrCtx = await resolveStrictManagerContext(pool, user);
        if (mgrCtx.managerAccountDisabled || mgrCtx.ownedCandidateIds.length === 0) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Active campaign manager assignment required.',
            code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT'
          });
        }
        if (candidateId) {
          const ok = await Promise.all(mgrCtx.ownedCandidateIds.map(c => candidatesEquivalent(pool, c, candidateId)));
          if (!ok.some(Boolean)) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Cross-candidate telemetry access denied.',
              code: 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }
        }
        scopedIds = mgrCtx.ownedCandidateIds.map(String);
      } else if (candidateId) {
        scopedIds = [String(candidateId)];
      }

      const teleSql = isSuper && scopedIds.length === 0
        ? `SELECT 
             COUNT(*) AS total_volunteers,
             COUNT(CASE WHEN is_online = true THEN 1 END) AS online_volunteers,
             COALESCE(SUM(doors_knocked), 0) AS doors_knocked,
             COALESCE(SUM(voters_surveyed), 0) AS voters_surveyed,
             COALESCE(SUM(today_distance_km), 0) AS distance_covered_km
           FROM volunteer_telemetries;`
        : `SELECT 
             COUNT(*) AS total_volunteers,
             COUNT(CASE WHEN vt.is_online = true THEN 1 END) AS online_volunteers,
             COALESCE(SUM(vt.doors_knocked), 0) AS doors_knocked,
             COALESCE(SUM(vt.voters_surveyed), 0) AS voters_surveyed,
             COALESCE(SUM(vt.today_distance_km), 0) AS distance_covered_km
           FROM volunteer_telemetries vt
           LEFT JOIN volunteers v ON (CAST(vt.volunteer_id AS TEXT) = CAST(v.id AS TEXT) OR CAST(vt.volunteer_id AS TEXT) = CAST(v.user_id AS TEXT))
           WHERE CAST(vt.candidate_id AS TEXT) = ANY($1::text[]) OR CAST(v.candidate_id AS TEXT) = ANY($1::text[]);`;
      const teleRes = await safeQuery(teleSql, isSuper && scopedIds.length === 0 ? [] : [scopedIds]);

      res.json({
        success: true,
        data: teleRes.rows[0] || {}
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Note: /api/volunteer/dashboard-data is authoritatively mounted in
  // src/server/volunteerDashboardRoutes.js with strict volunteer task ownership.
  return router;
}
