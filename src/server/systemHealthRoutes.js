// src/server/systemHealthRoutes.js
/**
 * System Health & Security Observability
 * Exposes system diagnostic metrics and security audit event tracking
 * Never leaks database credentials, secrets, or passwords
 */

import { realtimeHub } from './realtimeHub.js';
import { requireAuth, isSuperAdmin, isOwnCandidate } from './authMiddleware.js';

export function setupSystemHealthRoutes(app, pool, backgroundJobManager) {
  const startTime = Date.now();
  let requestCounter = 0;
  let authFailureCounter = 0;

  const safeQuery = async (text, params) => {
    try {
      if (pool) return await pool.query(text, params);
    } catch (err) {
      console.warn('[SystemHealth DB] Query error:', err.message);
    }
    return { rows: [] };
  };

  // Ensure security audit logs table exists
  (async () => {
    try {
      if (pool) {
        await pool.query(`
          CREATE TABLE IF NOT EXISTS system_security_events (
            id SERIAL PRIMARY KEY,
            event_type VARCHAR(100) NOT NULL,
            user_id VARCHAR(100),
            role VARCHAR(50),
            candidate_id VARCHAR(100),
            ip VARCHAR(100),
            path VARCHAR(255),
            method VARCHAR(20),
            status_code INTEGER,
            details JSONB DEFAULT '{}'::jsonb,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );

          CREATE INDEX IF NOT EXISTS idx_sec_events_cand ON system_security_events (candidate_id, created_at);
        `);
      }
    } catch (err) {
      console.warn('[SystemHealth DB] Table init warning:', err.message);
    }
  })();

  // Middleware to track general request counts and security violations
  app.use((req, res, next) => {
    requestCounter++;
    const originalJson = res.json;
    res.json = function (body) {
      if (res.statusCode === 401 || res.statusCode === 403) {
        authFailureCounter++;
        // Asynchronously log security event without slowing down request
        const eventType = res.statusCode === 401 ? 'AUTHENTICATION_FAILURE' : 'FORBIDDEN_ACCESS_ATTEMPT';
        const user = req.user;
        const candId = req.headers?.['x-candidate-id'] || user?.candidateId || null;
        
        safeQuery(`
          INSERT INTO system_security_events (
            event_type, user_id, role, candidate_id, ip, path, method, status_code, details, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP);
        `, [
          eventType,
          user?.id || req.headers?.['x-user-id'] || 'anonymous',
          user?.role || req.headers?.['x-user-role'] || 'unknown',
          candId,
          req.ip || '127.0.0.1',
          req.originalUrl || req.url,
          req.method,
          res.statusCode,
          JSON.stringify({ code: body?.code, error: body?.error })
        ]).catch(() => {});
      }
      return originalJson.apply(this, arguments);
    };
    next();
  });

  /**
   * GET /api/system/health
   * Public / internal operational health check
   */
  app.get('/api/system/health', async (req, res) => {
    let dbStatus = 'disconnected';
    let dbLatencyMs = null;

    if (pool) {
      const dbStart = Date.now();
      try {
        await pool.query('SELECT 1;');
        dbStatus = 'connected';
        dbLatencyMs = Date.now() - dbStart;
      } catch (e) {
        dbStatus = 'error';
      }
    }

    const realtimeStats = realtimeHub.getStats();
    const jobStatus = backgroundJobManager?.getJobStatus() || { isRunning: false };

    return res.json({
      status: dbStatus === 'connected' ? 'healthy' : 'degraded',
      service: 'AI Election Campaign OS API',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor((Date.now() - startTime) / 1000),
      database: {
        engine: 'PostgreSQL',
        status: dbStatus,
        latencyMs: dbLatencyMs
      },
      realtime: {
        status: 'active',
        ...realtimeStats
      },
      backgroundWorkers: jobStatus,
      metrics: {
        totalRequestsServed: requestCounter,
        authRejections: authFailureCounter,
        memoryUsageMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024)
      }
    });
  });

  /**
   * GET /api/audit/security-events
   * Access to security audit logs (SuperAdmin or tenant-scoped Candidate)
   */
  app.get('/api/audit/security-events', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const { candidateId, limit = 50 } = req.query;

      if (!isSuper && user.role !== 'candidate') {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Security event logs require SuperAdmin or Candidate authorization.',
          code: 'FORBIDDEN_CAPABILITY_ACCESS'
        });
      }

      let sql = 'SELECT * FROM system_security_events WHERE 1=1';
      const params = [];

      if (!isSuper) {
        const myCand = user.candidateId || user.id;
        params.push(myCand);
        sql += ` AND (candidate_id = $1 OR candidate_id IS NULL)`;
      } else if (candidateId) {
        params.push(candidateId);
        sql += ` AND candidate_id = $1`;
      }

      sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1}`;
      params.push(parseInt(limit, 10));

      const dbRes = await safeQuery(sql, params);

      return res.json({
        success: true,
        count: dbRes.rows.length,
        events: dbRes.rows
      });
    } catch (err) {
      console.error('[Security Events GET] Error:', err);
      return res.status(500).json({ success: false, error: 'Failed to retrieve security events' });
    }
  });
}

export default setupSystemHealthRoutes;
