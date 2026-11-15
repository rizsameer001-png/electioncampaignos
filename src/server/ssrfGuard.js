import dns from 'dns/promises';
import net from 'net';

/**
 * SSRF Guard for External PostgreSQL Connection Targets
 * Blocks loopback, RFC1918 private networks, link-local / cloud metadata IPs,
 * IPv6 ULA / mapped IPv4 addresses, local hostnames, and non-postgres schemes.
 */

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  '0.0.0.0',
  '::',
  '::1',
  'metadata',
  'metadata.google.internal',
  'metadata.goog',
  '169.254.169.254',
  '100.100.100.200',
  'instance-data'
]);

function ipv4ToInt(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some(p => !Number.isInteger(p) || p < 0 || p > 255)) {
    return null;
  }
  return (((parts[0] << 24) >>> 0) + ((parts[1] << 16) >>> 0) + ((parts[2] << 8) >>> 0) + parts[3]) >>> 0;
}

function inCidr4(ipInt, baseStr, maskBits) {
  const baseInt = ipv4ToInt(baseStr);
  if (ipInt === null || baseInt === null) return false;
  const mask = maskBits === 0 ? 0 : (0xffffffff << (32 - maskBits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

export function isPrivateOrReservedIp(rawIp) {
  if (!rawIp || typeof rawIp !== 'string') return true;
  let ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '');
  const zoneIdx = ip.indexOf('%');
  if (zoneIdx !== -1) ip = ip.slice(0, zoneIdx);

  // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice(7);
    if (net.isIPv4(mapped)) {
      return isPrivateOrReservedIp(mapped);
    }
    const hexParts = mapped.split(':');
    if (hexParts.length === 2) {
      const hi = parseInt(hexParts[0], 16);
      const lo = parseInt(hexParts[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
        return isPrivateOrReservedIp(ipv4);
      }
    }
    return true;
  }

  if (net.isIPv4(ip)) {
    const n = ipv4ToInt(ip);
    if (n === null) return true;
    return (
      inCidr4(n, '0.0.0.0', 8) ||        // "this" network
      inCidr4(n, '10.0.0.0', 8) ||       // RFC1918
      inCidr4(n, '100.64.0.0', 10) ||    // CGNAT / shared
      inCidr4(n, '127.0.0.0', 8) ||      // Loopback
      inCidr4(n, '169.254.0.0', 16) ||   // Link-local / Cloud metadata
      inCidr4(n, '172.16.0.0', 12) ||    // RFC1918
      inCidr4(n, '192.0.0.0', 24) ||     // IETF protocol assignments
      inCidr4(n, '192.0.2.0', 24) ||     // TEST-NET-1
      inCidr4(n, '192.168.0.0', 16) ||   // RFC1918
      inCidr4(n, '198.18.0.0', 15) ||    // Benchmarking
      inCidr4(n, '198.51.100.0', 24) ||  // TEST-NET-2
      inCidr4(n, '203.0.113.0', 24) ||   // TEST-NET-3
      inCidr4(n, '224.0.0.0', 4) ||      // Multicast
      inCidr4(n, '240.0.0.0', 4)         // Reserved / Broadcast
    );
  }

  if (net.isIPv6(ip)) {
    if (ip === '::' || ip === '::1') return true;
    const firstHextetStr = ip.split(':')[0] || '0';
    const firstHextet = parseInt(firstHextetStr, 16);
    if (Number.isNaN(firstHextet)) return true;
    // fc00::/7 (Unique Local Addresses)
    if ((firstHextet & 0xfe00) === 0xfc00) return true;
    // fe80::/10 (Link-Local)
    if ((firstHextet & 0xffc0) === 0xfe80) return true;
    // ff00::/8 (Multicast)
    if ((firstHextet & 0xff00) === 0xff00) return true;
    return false;
  }

  return true;
}

export async function validateExternalPostgresTarget({ connectionString, host, port } = {}) {
  let targetHost = (host || '').toString().trim();
  let targetPort = port !== undefined && port !== null && port !== '' ? Number(port) : 5432;

  if (connectionString && typeof connectionString === 'string' && connectionString.trim()) {
    let parsed;
    try {
      parsed = new URL(connectionString.trim());
    } catch (e) {
      return {
        valid: false,
        status: 400,
        code: 'SSRF_INVALID_URL',
        error: 'Invalid PostgreSQL connection string format.'
      };
    }

    if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
      return {
        valid: false,
        status: 400,
        code: 'SSRF_BLOCKED',
        error: 'Blocked target protocol: only postgres:// and postgresql:// connections are permitted.'
      };
    }

    targetHost = parsed.hostname || '';
    if (parsed.port) {
      targetPort = Number(parsed.port);
    }
  }

  targetHost = targetHost.replace(/^\[|\]$/g, '').trim().toLowerCase();
  if (!targetHost) {
    return {
      valid: false,
      status: 400,
      code: 'SSRF_INVALID_HOST',
      error: 'A valid target PostgreSQL hostname is required.'
    };
  }

  if (!Number.isInteger(targetPort) || targetPort < 1 || targetPort > 65535) {
    return {
      valid: false,
      status: 400,
      code: 'SSRF_INVALID_PORT',
      error: 'Target port must be an integer between 1 and 65535.'
    };
  }

  if (
    BLOCKED_HOSTNAMES.has(targetHost) ||
    targetHost.endsWith('.localhost') ||
    targetHost.endsWith('.local') ||
    targetHost.endsWith('.internal') ||
    targetHost.endsWith('.arpa')
  ) {
    return {
      valid: false,
      status: 400,
      code: 'SSRF_BLOCKED',
      error: `Blocked target host "${targetHost}": internal, loopback, and metadata hostnames are prohibited.`
    };
  }

  if (net.isIP(targetHost)) {
    if (isPrivateOrReservedIp(targetHost)) {
      return {
        valid: false,
        status: 400,
        code: 'SSRF_BLOCKED',
        error: `Blocked target IP "${targetHost}": private, loopback, link-local, or reserved IP ranges are prohibited.`
      };
    }
    return { valid: true, host: targetHost, port: targetPort };
  }

  // Resolve DNS records and ensure none resolve to private/loopback/link-local IPs
  try {
    const records = await dns.lookup(targetHost, { all: true, verbatim: true });
    if (!records || records.length === 0) {
      return {
        valid: false,
        status: 400,
        code: 'SSRF_BLOCKED',
        error: `Blocked target host "${targetHost}": DNS resolution returned no addresses.`
      };
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        return {
          valid: false,
          status: 400,
          code: 'SSRF_BLOCKED',
          error: `Blocked target host "${targetHost}": resolves to prohibited internal/private IP address.`
        };
      }
    }
  } catch (dnsErr) {
    return {
      valid: false,
      status: 400,
      code: 'SSRF_UNRESOLVABLE_HOST',
      error: `Unable to resolve target PostgreSQL host "${targetHost}": ${dnsErr.code || dnsErr.message}`
    };
  }

  return { valid: true, host: targetHost, port: targetPort };
}
