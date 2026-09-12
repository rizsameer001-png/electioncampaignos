/**
 * Neon PostgreSQL Database Connection Diagnostic Utility
 * Executes a 'SELECT 1' test query via backend proxy endpoint to verify DB connectivity.
 */

export async function checkConnection() {
  return checkDatabaseConnection();
}

export async function checkDatabaseConnection() {
  const startTime = Date.now();
  try {
    const response = await fetch('/api/db/test', {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    return {
      success: !!data.connected,
      query: data.query || 'SELECT 1',
      pingResult: data.pingResult ?? 1,
      latencyMs: data.latencyMs || (Date.now() - startTime),
      totalTimeMs: data.totalTimeMs || (Date.now() - startTime),
      host: data.host || 'Neon PostgreSQL Cluster',
      database: data.database || 'neondb',
      orm: data.orm || 'Drizzle ORM',
      provider: data.provider || 'Neon PostgreSQL',
      timestamp: data.timestamp || new Date().toISOString(),
      version: data.version || 'PostgreSQL',
      message: data.message || (data.connected ? 'SELECT 1 diagnostic passed' : 'Connection failed'),
      error: data.error || null
    };
  } catch (err) {
    return {
      success: false,
      query: 'SELECT 1',
      pingResult: null,
      latencyMs: Date.now() - startTime,
      host: 'Neon PostgreSQL Cluster',
      database: 'neondb',
      orm: 'Drizzle ORM',
      provider: 'Neon PostgreSQL',
      timestamp: new Date().toISOString(),
      message: err.message || 'Network connection error',
      error: err.message || 'Unable to communicate with API server'
    };
  }
}

export async function initializeDatabaseSchema() {
  try {
    const response = await fetch('/api/db/init', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    const data = await response.json();
    return data;
  } catch (err) {
    return {
      success: false,
      message: err.message || 'Failed to initialize database tables'
    };
  }
}
