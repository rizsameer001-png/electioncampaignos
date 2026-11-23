import crypto from 'crypto';

const DEV_FALLBACK_JWT_SECRET = 'election-campaign-os-jwt-secret-key-prod-2026-v1';

function resolveJwtSecret() {
  const configuredSecret = typeof process.env.JWT_SECRET === 'string' ? process.env.JWT_SECRET.trim() : '';
  if (configuredSecret) {
    return configuredSecret;
  }
  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  return DEV_FALLBACK_JWT_SECRET;
}

function base64UrlEncode(str) {
  return Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str) {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  return Buffer.from(base64, 'base64').toString('utf-8');
}

/**
 * Sign a standard HS256 JSON Web Token with HMAC-SHA256 signature
 */
export function signToken(payload, expiresInSeconds = 7 * 24 * 3600) {
  const secret = resolveJwtSecret();
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required in production mode');
  }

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
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${data}.${signature}`;
}

/**
 * Verify a standard HS256 JSON Web Token
 * Validates HMAC-SHA256 cryptographic signature, algorithm header, and expiration
 * Fails closed in production if JWT_SECRET is not configured.
 */
export function verifyToken(token) {
  const secret = resolveJwtSecret();
  if (!secret) return null;
  if (!token || typeof token !== 'string') return null;

  let cleanToken = token.trim();
  if (cleanToken.toLowerCase().startsWith('bearer ')) {
    cleanToken = cleanToken.slice(7).trim();
  }

  const parts = cleanToken.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signature] = parts;
  if (!headerB64 || !payloadB64 || !signature) return null;
  const data = `${headerB64}.${payloadB64}`;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  try {
    const header = JSON.parse(base64UrlDecode(headerB64));
    if (!header || header.alg !== 'HS256' || (header.typ && header.typ !== 'JWT')) {
      return null;
    }

    const expectedBuf = Buffer.from(expectedSig);
    const actualBuf = Buffer.from(signature);
    if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
      return null;
    }

    const payloadJson = base64UrlDecode(payloadB64);
    const payload = JSON.parse(payloadJson);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp !== undefined && (typeof payload.exp !== 'number' || payload.exp < now)) {
      return null; // Expired
    }
    if (payload.nbf !== undefined && (typeof payload.nbf !== 'number' || payload.nbf > now)) {
      return null; // Not yet valid
    }

    return payload;
  } catch (err) {
    return null;
  }
}
