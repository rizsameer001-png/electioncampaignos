import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.js';

const { Pool } = pg;

let pool: pg.Pool | null = null;
let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return null;
  }
  let activeConnStr = connectionString;
  if (activeConnStr.includes('sslmode=require')) {
    activeConnStr = activeConnStr.replace('sslmode=require', 'sslmode=verify-full');
  }
  if (!dbInstance) {
    pool = new Pool({
      connectionString: activeConnStr,
      ssl: activeConnStr.includes('sslmode=disable') ? false : undefined,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });
    pool.on('error', (err) => {
      console.error('Unexpected error on idle pg client in pool:', err?.message || err);
    });
    dbInstance = drizzle(pool, { schema });
  }
  return dbInstance;
}

export { schema };
