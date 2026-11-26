// src/server/realtimeHub.js
/**
 * Real-Time Event Hub & Multi-Tenant Channel Broker
 * Supports WebSocket and Server-Sent Events (SSE)
 * Enforces JWT authentication, role resolution, and multi-tenant channel isolation
 */

import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { verifyToken } from './jwtUtils.js';
import { isOwnCandidate, isOwnCampaign, isSuperAdmin } from './authMiddleware.js';

const JWT_SECRET = process.env.JWT_SECRET || 'election_campaign_os_secure_jwt_secret_key_2026';

// Standardized Event Types
export const EVENT_TYPES = {
  CAMPAIGN_UPDATED: 'CAMPAIGN_UPDATED',
  MANAGER_ASSIGNED: 'MANAGER_ASSIGNED',
  TEAM_UPDATED: 'TEAM_UPDATED',
  VOLUNTEER_ADDED: 'VOLUNTEER_ADDED',
  VOLUNTEER_STATUS_CHANGED: 'VOLUNTEER_STATUS_CHANGED',
  TASK_CREATED: 'TASK_CREATED',
  TASK_ASSIGNED: 'TASK_ASSIGNED',
  TASK_UPDATED: 'TASK_UPDATED',
  TASK_COMPLETED: 'TASK_COMPLETED',
  TASK_APPROVED: 'TASK_APPROVED',
  TASK_REJECTED: 'TASK_REJECTED',
  TASK_OVERDUE: 'TASK_OVERDUE',
  CHECK_IN: 'CHECK_IN',
  CHECK_OUT: 'CHECK_OUT',
  GPS_UPDATED: 'GPS_UPDATED',
  TELEMETRY_UPDATED: 'TELEMETRY_UPDATED',
  FIELD_ACTIVITY_RECORDED: 'FIELD_ACTIVITY_RECORDED',
  CAMPAIGN_ALERT: 'CAMPAIGN_ALERT',
  PERFORMANCE_UPDATED: 'PERFORMANCE_UPDATED',
  NOTIFICATION_CREATED: 'NOTIFICATION_CREATED',
  NOTIFICATION_READ: 'NOTIFICATION_READ',
  NOTIFICATION_DELETED: 'NOTIFICATION_DELETED'
};

// Recognized standard channels
export const CHANNELS = {
  GLOBAL_ALERTS: 'system:superadmin',
  candidate: (id) => `candidate:${id}`,
  campaign: (id) => `campaign:${id}`,
  user: (id) => `user:${id}`
};

// Event DTO Sanitizer (strips sensitive data like passwords, JWTs, secrets)
export function sanitizeEventPayload(payload) {
  if (!payload || typeof payload !== 'object') return payload;

  if (Array.isArray(payload)) {
    return payload.map(sanitizeEventPayload);
  }

  const clean = { ...payload };
  const sensitiveKeys = [
    'password', 'password_hash', 'passwordHash', 'token', 'jwt',
    'secret', 'apiKey', 'database_url', 'db_password', 'auth_token'
  ];

  for (const key of sensitiveKeys) {
    delete clean[key];
  }

  // Sanitize nested objects
  for (const key of Object.keys(clean)) {
    if (clean[key] && typeof clean[key] === 'object') {
      clean[key] = sanitizeEventPayload(clean[key]);
    }
  }

  return clean;
}

class RealtimeHub {
  constructor() {
    this.wss = null;
    // Map of client connection id -> client session
    this.wsClients = new Map();
    // Map of SSE connection id -> sse response stream
    this.sseClients = new Map();
    // Telemetry throttle cache: volunteerId -> lastTimestamp
    this.telemetryThrottle = new Map();
    // Short-lived single-use SSE tickets map: ticket -> { user, expiresAt }
    this.sseTickets = new Map();
  }

  /**
   * Issue a short-lived single-use SSE ticket (30s TTL) for authenticated users
   */
  issueTicket(user) {
    if (!user) return null;
    const ticket = crypto.randomBytes(24).toString('hex');
    const expiresAt = Date.now() + 30000; // 30 seconds
    this.sseTickets.set(ticket, { user, expiresAt });
    if (this.sseTickets.size > 200) {
      const now = Date.now();
      for (const [t, info] of this.sseTickets.entries()) {
        if (info.expiresAt < now) this.sseTickets.delete(t);
      }
    }
    return ticket;
  }

  /**
   * Consume an SSE ticket (single-use)
   */
  consumeTicket(ticket) {
    if (!ticket || typeof ticket !== 'string') return null;
    const entry = this.sseTickets.get(ticket.trim());
    if (!entry) return null;
    this.sseTickets.delete(ticket.trim());
    if (entry.expiresAt < Date.now()) return null;
    return entry.user;
  }

  /**
   * Attach WebSocket Server to Node.js HTTP Server safely
   */
  attach(server) {
    if (this.wss) return;
    try {
      this.wss = new WebSocketServer({
        noServer: true
      });

      this.wss.on('connection', (ws, req) => {
        this.handleWsConnection(ws, req);
      });

      this.wss.on('error', (err) => {
        console.warn('📡 [RealtimeHub] WebSocket warning:', err.message);
      });

      if (server && typeof server.on === 'function') {
        server.on('upgrade', (request, socket, head) => {
          try {
            const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
            if (url.pathname === '/ws' || url.pathname.startsWith('/ws/')) {
              this.wss.handleUpgrade(request, socket, head, (ws) => {
                this.wss.emit('connection', ws, request);
              });
            }
          } catch (e) {
            socket.destroy();
          }
        });
      }

      console.log('📡 [RealtimeHub] WebSocket Server mounted safely on /ws');
    } catch (wsErr) {
      console.warn('📡 [RealtimeHub] WebSocket attach fallback:', wsErr.message);
    }
  }

  /**
   * Authenticate and authorize a user session from cryptographic JWT or single-use SSE ticket
   */
  authenticateUser(req) {
    let token = null;
    let ticket = null;

    // Check Authorization header
    const authHeader = req.headers?.['authorization'] || req.headers?.['Authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }

    // Check URL query parameters
    if (!token && req.url) {
      try {
        const parsedUrl = new URL(req.url, 'http://localhost:3000');
        token = parsedUrl.searchParams.get('token');
        ticket = parsedUrl.searchParams.get('ticket');
      } catch (e) {}
    }

    if (ticket) {
      return this.consumeTicket(ticket) || null;
    }

    if (token) {
      // Decode or verify JWT cryptographically
      const decoded = verifyToken(token);
      if (decoded) {
        return {
          id: decoded.id || decoded.userId || decoded.sub,
          email: decoded.email,
          role: decoded.role || 'volunteer',
          candidateId: decoded.candidateId || decoded.candidate_id || (decoded.role === 'candidate' ? (decoded.id || decoded.userId) : null),
          campaignId: decoded.campaignId || decoded.campaign_id || null,
          constituency: decoded.constituency || null,
          isSuperAdmin: decoded.role === 'superadmin' || decoded.role === 'super_admin'
        };
      }
    }

    return null;
  }

  /**
   * Verify if a user is authorized to subscribe to a channel
   * Channels:
   * - candidate:{id}
   * - campaign:{id}
   * - team:{id}
   * - user:{id}
   * - system:superadmin
   */
  canSubscribeToChannel(user, channel) {
    if (!user || !channel || typeof channel !== 'string') return false;
    const isSuper = Boolean(user.isSuperAdmin) || isSuperAdmin(user);
    if (isSuper) {
      return (
        channel === 'system:superadmin' ||
        channel.startsWith('system:') ||
        channel.startsWith('candidate:') ||
        channel.startsWith('campaign:') ||
        channel.startsWith('team:') ||
        channel.startsWith('user:')
      );
    }

    const parts = channel.split(':');
    const type = parts[0];
    const targetId = parts.slice(1).join(':');

    if (type === 'system') {
      return false;
    }

    if (type === 'user') {
      return [user.id, user.userId, user.userCode]
        .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
        .some((v) => String(v) === String(targetId));
    }

    const roleLower = String(user.role || '').toLowerCase();
    if (['volunteer', 'survey', 'booth_incharge', 'coordinator'].includes(roleLower)) {
      return false;
    }

    if (type === 'candidate') {
      return isOwnCandidate(user, targetId);
    }

    if (type === 'campaign') {
      return isOwnCampaign(user, targetId);
    }

    if (type === 'team') {
      if (roleLower === 'admin' || roleLower === 'party_admin' || roleLower === 'party') {
        return Boolean(user.candidateId || user.assignedCandidateId);
      }
      return roleLower === 'candidate' || roleLower === 'campaign_manager';
    }

    return false;
  }

  /**
   * Handle incoming WebSocket connection
   */
  handleWsConnection(ws, req) {
    const user = this.authenticateUser(req);
    if (!user) {
      ws.send(JSON.stringify({
        type: 'ERROR',
        error: 'AUTH_REQUIRED',
        message: 'Authentication failed. Valid token required.'
      }));
      ws.close(4401, 'Unauthorized');
      return;
    }

    const clientId = `ws-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const authorizedChannels = new Set();

    // Automatically subscribe to user's authorized scope
    if (Boolean(user.isSuperAdmin) || isSuperAdmin(user)) {
      authorizedChannels.add('system:superadmin');
    }
    if (user.candidateId) {
      authorizedChannels.add(`candidate:${user.candidateId}`);
    }
    if (user.campaignId) {
      authorizedChannels.add(`campaign:${user.campaignId}`);
    }
    if (user.id) {
      authorizedChannels.add(`user:${user.id}`);
    }

    const clientSession = {
      id: clientId,
      ws,
      user,
      channels: authorizedChannels,
      connectedAt: new Date()
    };

    this.wsClients.set(clientId, clientSession);

    // Send connection established confirmation
    ws.send(JSON.stringify({
      type: 'CONNECTED',
      clientId,
      user: {
        id: user.id,
        role: user.role,
        candidateId: user.candidateId,
        campaignId: user.campaignId
      },
      channels: Array.from(authorizedChannels),
      timestamp: new Date().toISOString()
    }));

    // Handle Client Messages
    ws.on('message', (message) => {
      try {
        const parsed = JSON.parse(message.toString());
        this.handleWsMessage(clientSession, parsed);
      } catch (err) {
        ws.send(JSON.stringify({
          type: 'ERROR',
          error: 'BAD_REQUEST',
          message: 'Invalid JSON payload'
        }));
      }
    });

    ws.on('close', () => {
      this.wsClients.delete(clientId);
    });

    ws.on('error', (err) => {
      console.warn(`[RealtimeHub] WebSocket client ${clientId} error:`, err.message);
      this.wsClients.delete(clientId);
    });
  }

  /**
   * Handle incoming WebSocket client actions (e.g. SUBSCRIBE, UNSUBSCRIBE, PING)
   */
  handleWsMessage(session, msg) {
    const { type, channel, event, data } = msg;

    if (type === 'PING') {
      session.ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
      return;
    }

    if (type === 'SUBSCRIBE') {
      if (!channel) {
        session.ws.send(JSON.stringify({ type: 'ERROR', error: 'MISSING_CHANNEL' }));
        return;
      }

      if (!this.canSubscribeToChannel(session.user, channel)) {
        session.ws.send(JSON.stringify({
          type: 'ERROR',
          error: 'FORBIDDEN_CHANNEL_ACCESS',
          channel,
          message: `Access denied to channel ${channel}. Multi-tenant isolation enforced.`
        }));
        return;
      }

      session.channels.add(channel);
      session.ws.send(JSON.stringify({
        type: 'SUBSCRIBED',
        channel,
        success: true
      }));
      return;
    }

    if (type === 'UNSUBSCRIBE') {
      if (channel) {
        session.channels.delete(channel);
        session.ws.send(JSON.stringify({
          type: 'UNSUBSCRIBED',
          channel,
          success: true
        }));
      }
      return;
    }
  }

  /**
   * Express SSE (Server-Sent Events) Handler
   */
  handleSSEConnection(req, res) {
    const user = this.authenticateUser(req);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'AUTH_REQUIRED',
        message: 'Valid JWT or credentials required to establish real-time event stream.'
      });
    }

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const clientId = `sse-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const channels = new Set();

    if (Boolean(user.isSuperAdmin) || isSuperAdmin(user)) channels.add('system:superadmin');
    if (user.candidateId) channels.add(`candidate:${user.candidateId}`);
    if (user.campaignId) channels.add(`campaign:${user.campaignId}`);
    if (user.id) channels.add(`user:${user.id}`);

    // Check optional explicit channel from query param
    const reqChannel = req.query?.channel;
    if (reqChannel) {
      if (!this.canSubscribeToChannel(user, reqChannel)) {
        try {
          res.write(`event: ERROR\ndata: ${JSON.stringify({ error: 'FORBIDDEN_CHANNEL_ACCESS', channel: reqChannel })}\n\n`);
        } catch (_) {}
        return res.end();
      }
      channels.add(reqChannel);
    }

    const sseSession = {
      id: clientId,
      res,
      user,
      channels,
      connectedAt: new Date()
    };

    this.sseClients.set(clientId, sseSession);

    // Initial greeting event
    try {
      res.write(`event: CONNECTED\ndata: ${JSON.stringify({
        clientId,
        user: { id: user.id, role: user.role, candidateId: user.candidateId },
        channels: Array.from(channels),
        timestamp: new Date().toISOString()
      })}\n\n`);
    } catch (_) {}

    // Keep-alive heartbeat every 20 seconds
    const heartbeat = setInterval(() => {
      try {
        res.write(': heartbeat\n\n');
      } catch (_) {
        clearInterval(heartbeat);
        this.sseClients.delete(clientId);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(heartbeat);
      this.sseClients.delete(clientId);
    });
  }

  /**
   * Publish an event to a specific channel
   */
  publish(channel, eventType, payload) {
    const sanitized = sanitizeEventPayload(payload);
    const message = {
      event: eventType,
      channel,
      data: sanitized,
      timestamp: new Date().toISOString()
    };

    const jsonStr = JSON.stringify(message);
    const isAlert = eventType === EVENT_TYPES.CAMPAIGN_ALERT;
    const alertCategory = payload?.alert?.category || payload?.category;

    // Deliver to WebSocket clients
    for (const [clientId, session] of this.wsClients.entries()) {
      const isSuper = Boolean(session.user?.isSuperAdmin) || isSuperAdmin(session.user);
      if (session.channels.has(channel) || (isSuper && channel.startsWith('system:'))) {
        if (isAlert) {
          const roleLower = String(session.user?.role || '').toLowerCase();
          if (['volunteer', 'survey', 'booth_incharge', 'coordinator'].includes(roleLower)) continue;
          if (!isSuper && roleLower === 'campaign_manager' && (alertCategory === 'Budget' || alertCategory === 'Expense')) continue;
        }
        if (session.ws.readyState === WebSocket.OPEN) {
          try {
            session.ws.send(jsonStr);
          } catch (_) {}
        }
      }
    }

    // Deliver to SSE clients
    for (const [clientId, session] of this.sseClients.entries()) {
      const isSuper = Boolean(session.user?.isSuperAdmin) || isSuperAdmin(session.user);
      if (session.channels.has(channel) || (isSuper && channel.startsWith('system:'))) {
        if (isAlert) {
          const roleLower = String(session.user?.role || '').toLowerCase();
          if (['volunteer', 'survey', 'booth_incharge', 'coordinator'].includes(roleLower)) continue;
          if (!isSuper && roleLower === 'campaign_manager' && (alertCategory === 'Budget' || alertCategory === 'Expense')) continue;
        }
        try {
          session.res.write(`event: ${eventType}\ndata: ${jsonStr}\n\n`);
        } catch (_) {
          this.sseClients.delete(clientId);
        }
      }
    }
  }

  /**
   * Publish an event scoped to a specific candidate
   */
  publishToCandidate(candidateId, eventType, payload) {
    if (!candidateId) return;
    this.publish(`candidate:${candidateId}`, eventType, payload);
  }

  /**
   * Publish an event scoped to a campaign
   */
  publishToCampaign(campaignId, eventType, payload) {
    if (!campaignId) return;
    this.publish(`campaign:${campaignId}`, eventType, payload);
  }

  /**
   * Publish an event directly to a single user
   */
  publishToUser(userId, eventType, payload) {
    if (!userId) return;
    this.publish(`user:${userId}`, eventType, payload);
  }

  /**
   * Throttled telemetry publisher (rate control: max 1 event per volunteer every 3 seconds)
   */
  publishTelemetry(candidateId, telemetryData, campaignId = null) {
    const volId = telemetryData.volunteerId || telemetryData.volunteer_id;
    if (volId) {
      const now = Date.now();
      const last = this.telemetryThrottle.get(volId) || 0;
      if (now - last < 3000) {
        // Rate controlled - skip redundant frequent broadcasting
        return;
      }
      this.telemetryThrottle.set(volId, now);
    }

    if (candidateId) {
      this.publishToCandidate(candidateId, EVENT_TYPES.TELEMETRY_UPDATED, telemetryData);
    }
    const resolvedCampaignId = campaignId || telemetryData?.campaignId || telemetryData?.campaign_id || null;
    if (resolvedCampaignId) {
      this.publishToCampaign(resolvedCampaignId, EVENT_TYPES.TELEMETRY_UPDATED, telemetryData);
    }
  }

  /**
   * Publish newly recorded field volunteer activity to authorized candidate & campaign channels
   */
  publishFieldActivity(candidateId, campaignId, activity) {
    if (!activity) return;
    if (candidateId) {
      this.publishToCandidate(candidateId, EVENT_TYPES.FIELD_ACTIVITY_RECORDED, activity);
    }
    if (campaignId) {
      this.publishToCampaign(campaignId, EVENT_TYPES.FIELD_ACTIVITY_RECORDED, activity);
    }
  }

  /**
   * Active connection stats for observability
   */
  getStats() {
    return {
      activeWsClients: this.wsClients.size,
      activeSseClients: this.sseClients.size,
      totalConnections: this.wsClients.size + this.sseClients.size,
      trackedVolunteers: this.telemetryThrottle.size
    };
  }
}

export const realtimeHub = new RealtimeHub();
export default realtimeHub;
